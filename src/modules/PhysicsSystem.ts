import type { BusModelSpec } from '../types/simulator';

export interface DrivingInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (right) .. +1 (left)
  handbrake: boolean;
  kneeling: boolean;
}

export interface PhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 = +Z
  speedMs: number;
  speedKmh: number;
  steerAngleRad: number;
  wheelSpinRad: number;
  articulationAngleRad: number; // for 18m articulated buses!
  pitchRad: number; // suspension dive/squat
  rollRad: number; // suspension cornering roll
  kneelOffsetM: number;
  gear: 'D' | 'N' | 'R';
  gearNumber: number;
  rpm: number;
  powerKw: number;
  energyPercent: number; // 0..100
  airPressureBar: number; // 0..10
  temperatureC: number;
  absActive: boolean;
  odometerKm: number;
  brakeLightOn: boolean;
  reverseLightOn: boolean;
}

export class PhysicsSystem {
  private model: BusModelSpec;
  private state: PhysicsState;

  constructor(model: BusModelSpec, x = 0, z = 0, heading = 0) {
    this.model = model;
    this.state = {
      x,
      y: 0,
      z,
      heading,
      speedMs: 0,
      speedKmh: 0,
      steerAngleRad: 0,
      wheelSpinRad: 0,
      articulationAngleRad: 0,
      pitchRad: 0,
      rollRad: 0,
      kneelOffsetM: 0,
      gear: 'D',
      gearNumber: 1,
      rpm: model.propulsion === 'electric' ? 0 : 650,
      powerKw: 0,
      energyPercent: 92,
      airPressureBar: 8.6,
      temperatureC: model.propulsion === 'electric' ? 32 : 76,
      absActive: false,
      odometerKm: 12450 + Math.floor(Math.random() * 8000),
      brakeLightOn: false,
      reverseLightOn: false,
    };
  }

  setModel(model: BusModelSpec, keepTransform = true): void {
    const prev = this.state;
    this.model = model;
    this.state = {
      ...prev,
      x: keepTransform ? prev.x : 0,
      z: keepTransform ? prev.z : 0,
      heading: keepTransform ? prev.heading : 0,
      speedMs: 0,
      speedKmh: 0,
      articulationAngleRad: 0,
      rpm: model.propulsion === 'electric' ? 0 : 650,
      temperatureC: model.propulsion === 'electric' ? 32 : 78,
      gearNumber: 1,
    };
  }

  teleport(x: number, z: number, heading: number): void {
    this.state.x = x;
    this.state.z = z;
    this.state.heading = heading;
    this.state.speedMs = 0;
    this.state.speedKmh = 0;
    this.state.articulationAngleRad = 0;
    this.state.pitchRad = 0;
    this.state.rollRad = 0;
  }

  setGear(gear: 'D' | 'N' | 'R'): void {
    this.state.gear = gear;
  }

  consumeAir(barDrop: number): void {
    this.state.airPressureBar = Math.max(2.5, this.state.airPressureBar - barDrop);
  }

  refillEnergy(amountPercent: number): void {
    this.state.energyPercent = Math.min(100, this.state.energyPercent + amountPercent);
  }

  restoreAirAndTemp(): void {
    this.state.airPressureBar = 9.0;
    this.state.temperatureC = this.model.propulsion === 'electric' ? 30 : 78;
  }

  getState(): PhysicsState {
    return { ...this.state };
  }

  getEstimatedRangeKm(): number {
    return (this.state.energyPercent / 100) * this.model.physics.rangeKm;
  }

  /**
   * Steps real model-differentiated vehicle dynamics (mass, wheelbase, EV/CNG/Diesel torque, air brakes, ABS, 18m articulation!)
   */
  step(
    dt: number,
    input: DrivingInput,
    doorInterlockBlocking: boolean,
    roadGrip = 1.0, // 1.0 dry, 0.72 wet rain
    passengerCount = 0
  ): PhysicsState {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const p = this.model.physics;
    const isEV = this.model.propulsion === 'electric';
    const isCNG = this.model.propulsion === 'cng';

    // Total dynamic mass includes passengers (~72 kg each)
    const totalMassKg = p.massKg + passengerCount * 72;
    const maxSpeedMs = p.maxSpeedKmh / 3.6;

    // Auto switch D/R seamlessly if player presses brake while stopped, or respect explicit gear
    let throttle = Math.max(0, Math.min(1, input.throttle));
    let brake = Math.max(0, Math.min(1, input.brake));

    if (doorInterlockBlocking || input.handbrake) {
      throttle = 0;
      brake = Math.max(brake, 0.9);
    }

    if (this.state.energyPercent <= 0.1) {
      throttle = 0;
    }

    // Air compressor recharges air tanks up to 9.2 bar
    if (this.state.airPressureBar < 9.2) {
      this.state.airPressureBar = Math.min(9.2, this.state.airPressureBar + safeDt * 0.28);
    }

    // Steering response: speed-sensitive + real model maxSteerDeg
    const maxSteerRad = (p.maxSteerDeg * Math.PI) / 180;
    const speedFactor = 1 / (1 + Math.abs(this.state.speedMs) * 0.085);
    const targetSteer = input.steer * maxSteerRad * speedFactor;
    const steerRate = p.articulated ? 2.4 : 3.2;
    this.state.steerAngleRad += (targetSteer - this.state.steerAngleRad) * Math.min(1, safeDt * steerRate * 3);

    // Drivetrain longitudinal force (EV instant torque vs multi-gear CNG/Diesel curve!)
    let driveForceN = 0;
    let powerKw = 0;

    if (this.state.gear !== 'N' && throttle > 0.01) {
      const dirSign = this.state.gear === 'R' ? -1 : 1;
      const vAbs = Math.abs(this.state.speedMs);
      const wheelRadius = this.model.geometry.wheelRadiusM;

      if (isEV) {
        // BYD / MAN EV: huge instant low-end electric torque with smooth power envelope
        const baseForce = Math.min((p.maxTorqueNm * 18) / wheelRadius, (p.maxPowerKw * 1000) / Math.max(3.5, vAbs));
        driveForceN = dirSign * throttle * baseForce;
        powerKw = throttle * p.maxPowerKw * (0.25 + 0.75 * Math.min(1, vAbs / 12));
      } else {
        // CNG / Diesel multi-gear automatic gearbox
        const ratio = Math.min(1, vAbs / Math.max(5, maxSpeedMs));
        const gearNum = Math.max(1, Math.min(p.gears, Math.floor(ratio * p.gears) + 1));
        this.state.gearNumber = gearNum;
        const gearMult = 1 + (p.gears - gearNum) * 0.48;
        const baseForce = ((p.maxTorqueNm * (isCNG ? 4.6 : 4.2) * gearMult) / wheelRadius) * 0.52;
        const powerCap = (p.maxPowerKw * 1000) / Math.max(4.5, vAbs);
        driveForceN = dirSign * throttle * Math.min(baseForce, powerCap);
        powerKw = throttle * p.maxPowerKw * (0.3 + 0.7 * Math.min(1, vAbs / 15));
      }
    }

    // Regenerative braking on EV when coasting/braking
    let regenForceN = 0;
    if (isEV && Math.abs(this.state.speedMs) > 0.6 && (brake > 0.05 || throttle < 0.02)) {
      const regenLevel = brake > 0.05 ? p.regenBrakingStrength : p.regenBrakingStrength * 0.25;
      regenForceN = -Math.sign(this.state.speedMs) * regenLevel * 18000;
      powerKw -= Math.min(140, Math.abs(regenForceN * this.state.speedMs) / 1000);
      // Slight battery recovery!
      this.state.energyPercent = Math.min(100, this.state.energyPercent + safeDt * 0.008 * regenLevel);
    }

    // Pneumatic service brakes + ABS modulation on low grip
    let brakeForceN = 0;
    let absActive = false;
    if (brake > 0.01 && Math.abs(this.state.speedMs) > 0.04) {
      const airEff = Math.max(0.35, Math.min(1, this.state.airPressureBar / 6.2));
      let rawBrake = brake * p.brakeForceN * airEff;
      const maxTractionN = totalMassKg * 9.81 * 0.78 * roadGrip;
      if (rawBrake > maxTractionN && Math.abs(this.state.speedMs) > 3.5) {
        absActive = true;
        // ABS pulses braking around peak traction limit
        rawBrake = maxTractionN * (0.9 + 0.1 * Math.sin(performance.now() * 0.04));
      }
      brakeForceN = -Math.sign(this.state.speedMs) * rawBrake;
      this.state.airPressureBar = Math.max(2.5, this.state.airPressureBar - safeDt * brake * 0.18);
    }

    // Aerodynamic drag + rolling resistance
    const dragN = -0.5 * 1.225 * 0.78 * (this.model.geometry.widthM * this.model.geometry.heightM) * this.state.speedMs * Math.abs(this.state.speedMs);
    const rollingN = Math.abs(this.state.speedMs) > 0.02 ? -Math.sign(this.state.speedMs) * totalMassKg * 9.81 * 0.012 : 0;

    const netForceN = driveForceN + regenForceN + brakeForceN + dragN + rollingN;
    const accelMs2 = netForceN / totalMassKg;

    const prevSpeed = this.state.speedMs;
    this.state.speedMs += accelMs2 * safeDt;

    // Prevent brake overshoot reversing velocity
    if (brake > 0.05 && Math.sign(prevSpeed) !== 0 && Math.sign(this.state.speedMs) !== Math.sign(prevSpeed)) {
      this.state.speedMs = 0;
    }

    // Clamp max forward & reverse speeds
    const maxRevMs = 18 / 3.6;
    if (this.state.gear === 'R') {
      this.state.speedMs = Math.max(-maxRevMs, Math.min(0.2, this.state.speedMs));
    } else if (this.state.gear === 'D') {
      this.state.speedMs = Math.max(-0.2, Math.min(maxSpeedMs, this.state.speedMs));
    } else {
      this.state.speedMs *= 1 - safeDt * 0.4;
    }

    if (Math.abs(this.state.speedMs) < 0.03 && throttle < 0.02) {
      this.state.speedMs = 0;
    }

    // Bicycle kinematics with real wheelbase
    const angularVel = (this.state.speedMs / p.wheelbaseM) * Math.tan(this.state.steerAngleRad);
    this.state.heading += angularVel * safeDt;

    const distStep = this.state.speedMs * safeDt;
    this.state.x += Math.sin(this.state.heading) * distStep;
    this.state.z += Math.cos(this.state.heading) * distStep;

    // Soft world boundary around Greater Baku
    this.state.x = Math.max(-2400, Math.min(2800, this.state.x));
    this.state.z = Math.max(-2200, Math.min(1300, this.state.z));

    this.state.odometerKm += Math.abs(distStep) / 1000;
    this.state.wheelSpinRad += distStep / this.model.geometry.wheelRadiusM;
    this.state.speedKmh = Math.abs(this.state.speedMs) * 3.6;

    // True 18m Articulated Trailer Hitch Kinematics!
    if (p.articulated) {
      const rearL = p.rearSectionLengthM ?? 6.4;
      const dArtic = -angularVel - (this.state.speedMs / rearL) * Math.sin(this.state.articulationAngleRad);
      this.state.articulationAngleRad = Math.max(
        -0.78,
        Math.min(0.78, this.state.articulationAngleRad + dArtic * safeDt)
      );
    } else {
      this.state.articulationAngleRad = 0;
    }

    // Suspension pitch (dive on braking, squat on acceleration) & body roll in corners!
    const targetPitch = Math.max(-0.045, Math.min(0.045, -accelMs2 * 0.008 / p.suspensionStiffness));
    const latAccel = this.state.speedMs * angularVel;
    const targetRoll = Math.max(-0.075, Math.min(0.075, latAccel * p.rollFactor * 0.14));
    this.state.pitchRad += (targetPitch - this.state.pitchRad) * Math.min(1, safeDt * 7 * p.suspensionDamping);
    this.state.rollRad += (targetRoll - this.state.rollRad) * Math.min(1, safeDt * 7 * p.suspensionDamping);

    // Curb kneeling system (drops right side slightly when stationary)
    const targetKneel = input.kneeling && this.state.speedKmh < 3 ? -0.11 : 0;
    this.state.kneelOffsetM += (targetKneel - this.state.kneelOffsetM) * Math.min(1, safeDt * 4);

    // RPM, energy consumption, and thermal behavior
    if (isEV) {
      this.state.rpm = Math.abs(this.state.speedMs) * 180;
    } else {
      const gearRatio = 1 + (p.gears - this.state.gearNumber) * 0.42;
      const targetRpm = 650 + Math.abs(this.state.speedMs) * 48 * gearRatio + throttle * 450;
      this.state.rpm += (Math.min(2650, targetRpm) - this.state.rpm) * Math.min(1, safeDt * 6);
    }

    // Realistic fuel/battery consumption scaled to distance
    const drainPerKm = 100 / Math.max(150, p.rangeKm);
    this.state.energyPercent = Math.max(
      0,
      this.state.energyPercent - (Math.abs(distStep) / 1000) * drainPerKm - (throttle > 0.05 ? safeDt * 0.001 : 0)
    );

    const targetTemp = isEV ? 32 + Math.abs(powerKw) * 0.08 : 78 + (this.state.rpm / 2600) * 16;
    this.state.temperatureC += (targetTemp - this.state.temperatureC) * safeDt * 0.15;

    this.state.powerKw = powerKw;
    this.state.absActive = absActive;
    this.state.brakeLightOn = brake > 0.06 || doorInterlockBlocking || input.handbrake;
    this.state.reverseLightOn = this.state.gear === 'R';

    return this.getState();
  }
}
