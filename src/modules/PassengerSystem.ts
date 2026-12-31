import * as THREE from 'three';
import type { BusStop } from '../types/simulator';
import type { BakuCardSystem } from './BakuCardSystem';
import type { DoorController } from './DoorController';
import type { BuiltBusRig, SeatSlot } from './VehicleModelSystem';

interface PassengerActor {
  id: string;
  name: string;
  mesh: THREE.Group;
  state: 'waiting' | 'walking_to_door' | 'validating' | 'seated' | 'alighting' | 'departed';
  stopId: string;
  targetStopId: string;
  seatSlot: SeatSlot | null;
  validateTimer: number;
  hasFunds: boolean;
  localTarget: THREE.Vector3;
}

const AZERBAIJANI_NAMES = [
  'Elvin M.', 'Aysel H.', 'Tural Ə.', 'Nigar R.', 'Rəşad Q.',
  'Ləman S.', 'Kamran N.', 'Səbinə K.', 'Orxan B.', 'Günel T.',
  'Fərid C.', 'Zəhra M.', 'Murad İ.', 'Nərmin V.', 'Emil A.',
];

const JACKET_COLORS = [0x1d4ed8, 0xdc2626, 0x059669, 0x7c3aed, 0xd97706, 0x334155, 0x0284c7, 0xbe185d];

export class PassengerSystem {
  public readonly worldGroup = new THREE.Group();
  private passengers: PassengerActor[] = [];
  private onboardGroup = new THREE.Group();
  private currentBusRig: BuiltBusRig | null = null;
  private spawnCooldown = 0;

  constructor(stops: BusStop[]) {
    this.populateStops(stops);
  }

  private buildPassengerMesh(colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.65 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.74, 0.22), pantsMat);
    legs.position.y = 0.37;
    g.add(legs);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.62, 0.24), bodyMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinMat);
    head.position.y = 1.52;
    g.add(head);

    return g;
  }

  populateStops(stops: BusStop[]): void {
    // Clear previous world passengers
    for (const p of this.passengers) {
      this.worldGroup.remove(p.mesh);
      this.onboardGroup.remove(p.mesh);
    }
    this.passengers = [];

    let idx = 0;
    for (const stop of stops) {
      const count = Math.min(5, Math.max(2, stop.waitingCount));
      for (let i = 0; i < count; i++) {
        const mesh = this.buildPassengerMesh(JACKET_COLORS[(idx + i) % JACKET_COLORS.length]);
        // Form neat queue along shelter sidewalk
        const qOffset = (i - (count - 1) / 2) * 0.95;
        const px = stop.x - Math.cos(stop.heading) * 1.4 + Math.sin(stop.heading) * qOffset;
        const pz = stop.z + Math.sin(stop.heading) * 1.4 + Math.cos(stop.heading) * qOffset;
        mesh.position.set(px, 0.16, pz);
        mesh.rotation.y = stop.heading - Math.PI / 2;
        this.worldGroup.add(mesh);

        const targetStop = stops[(stops.indexOf(stop) + 1 + (i % Math.max(1, stops.length - 1))) % stops.length];
        this.passengers.push({
          id: `pax_${idx++}`,
          name: AZERBAIJANI_NAMES[idx % AZERBAIJANI_NAMES.length],
          mesh,
          state: 'waiting',
          stopId: stop.id,
          targetStopId: targetStop?.id ?? stop.id,
          seatSlot: null,
          validateTimer: 0,
          hasFunds: idx % 9 !== 0, // ~11% chance passenger has low BakıKart balance so player sees declined alert!
          localTarget: new THREE.Vector3(),
        });
      }
    }
  }

  attachToBus(rig: BuiltBusRig): void {
    if (this.currentBusRig) {
      this.currentBusRig.frontBody.remove(this.onboardGroup);
    }
    this.currentBusRig = rig;
    rig.frontBody.add(this.onboardGroup);

    // Re-seat any currently seated passengers into the new bus rig slots
    for (const p of this.passengers) {
      if (p.state === 'seated') {
        const slot = rig.seatSlots.find((s) => !s.occupied && s.section === 'front');
        if (slot) {
          slot.occupied = true;
          p.seatSlot = slot;
          p.mesh.position.copy(slot.position);
        } else {
          this.onboardGroup.remove(p.mesh);
          p.state = 'departed';
        }
      }
    }
  }

  getOnboardCount(): number {
    return this.passengers.filter((p) => p.state === 'seated' || p.state === 'validating').length;
  }

  getWaitingCountAtStop(stopId: string): number {
    return this.passengers.filter((p) => p.stopId === stopId && p.state === 'waiting').length;
  }

  update(
    dt: number,
    busRoot: THREE.Group,
    busSpeedKmh: number,
    nearbyStop: BusStop | null,
    routeNumber: string,
    doorController: DoorController,
    bakuCard: BakuCardSystem,
    capacity: number
  ): { boardedNow: number; alightedNow: number; declinedNow: number } {
    let boardedNow = 0;
    let alightedNow = 0;
    let declinedNow = 0;
    this.spawnCooldown = Math.max(0, this.spawnCooldown - dt);

    const busStopped = Math.abs(busSpeedKmh) < 1.5;
    const boardingOpen = doorController.isBoardingDoorOpen();
    const alightingOpen = doorController.isAlightingDoorOpen();
    const rig = this.currentBusRig;

    // Door obstacle check: true while any passenger is walking through the front or rear doorway
    let door1Blocked = false;
    let door2Blocked = false;

    if (busStopped && nearbyStop && rig) {
      const frontDoorWorld = new THREE.Vector3(-1.35, 0.2, 4.0);
      busRoot.localToWorld(frontDoorWorld);

      // 1. Trigger boarding from waiting queue when boarding door is open!
      if (boardingOpen && this.spawnCooldown <= 0 && this.getOnboardCount() < capacity) {
        const nextWaiter = this.passengers.find(
          (p) => p.state === 'waiting' && p.stopId === nearbyStop.id
        );
        if (nextWaiter) {
          nextWaiter.state = 'walking_to_door';
          this.spawnCooldown = 1.05;
        }
      }

      // 2. Trigger alighting for seated passengers whose destination is this stop (or random 35% at any stop)
      if (alightingOpen && this.spawnCooldown <= 0) {
        const alightingPax = this.passengers.find(
          (p) => p.state === 'seated' && (p.targetStopId === nearbyStop.id || Math.random() < 0.015)
        );
        if (alightingPax) {
          if (alightingPax.seatSlot) {
            alightingPax.seatSlot.occupied = false;
            alightingPax.seatSlot = null;
          }
          alightingPax.state = 'alighting';
          alightingPax.localTarget.set(-1.7, 0.2, 0.15);
          this.spawnCooldown = 0.85;
        }
      }
    }

    // Step all active passenger actors
    for (const p of this.passengers) {
      if (p.state === 'walking_to_door' && rig) {
        if (!busStopped || !boardingOpen) {
          p.state = 'waiting';
          continue;
        }
        door1Blocked = true;
        const doorEntryWorld = new THREE.Vector3(-1.3, 0.18, 3.9);
        busRoot.localToWorld(doorEntryWorld);
        const dir = doorEntryWorld.clone().sub(p.mesh.position);
        const dist = dir.length();
        if (dist < 0.45) {
          // Passenger enters bus and taps BakıKart at the 3D validator!
          this.worldGroup.remove(p.mesh);
          this.onboardGroup.add(p.mesh);
          p.mesh.position.set(-0.75, 0.36, 3.9);
          p.mesh.rotation.y = Math.PI;
          p.state = 'validating';
          p.validateTimer = 0.75;
        } else {
          dir.normalize();
          p.mesh.position.addScaledVector(dir, dt * 2.4);
          p.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        }
      } else if (p.state === 'validating' && rig) {
        door1Blocked = true;
        p.validateTimer -= dt;
        if (p.validateTimer <= 0) {
          const accepted = bakuCard.processAIPassengerTap(
            p.name,
            routeNumber,
            nearbyStop?.nameAz ?? 'Bakı',
            p.hasFunds
          );
          if (accepted) {
            const freeSlot = rig.seatSlots.find((s) => !s.occupied && s.section === 'front');
            if (freeSlot) {
              freeSlot.occupied = true;
              p.seatSlot = freeSlot;
              p.mesh.position.copy(freeSlot.position);
              if (!freeSlot.isStanding) {
                // Slightly lower seated height
                p.mesh.position.y -= 0.18;
              }
              p.mesh.rotation.y = 0;
              p.state = 'seated';
              boardedNow++;
            } else {
              p.state = 'alighting';
            }
          } else {
            // Declined BakıKart balance -> passenger steps back out!
            declinedNow++;
            p.hasFunds = true; // will top up next time
            p.state = 'alighting';
            p.localTarget.set(-2.2, 0.2, 3.9);
          }
        }
      } else if (p.state === 'alighting' && rig) {
        door2Blocked = true;
        const dir = p.localTarget.clone().sub(p.mesh.position);
        if (dir.length() < 0.35) {
          // Exit onto sidewalk
          const worldOut = p.mesh.position.clone();
          busRoot.localToWorld(worldOut);
          this.onboardGroup.remove(p.mesh);
          this.worldGroup.add(p.mesh);
          p.mesh.position.set(worldOut.x, 0.16, worldOut.z);
          p.state = 'departed';
          p.mesh.visible = false;
          alightedNow++;
        } else {
          dir.normalize();
          p.mesh.position.addScaledVector(dir, dt * 2.6);
        }
      }
    }

    doorController.setObstacle(1, door1Blocked);
    doorController.setObstacle(2, door2Blocked);

    return { boardedNow, alightedNow, declinedNow };
  }
}
