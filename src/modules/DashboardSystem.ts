import * as THREE from 'three';
import type { BusModelSpec, DashboardTelemetry, DoorRuntimeState } from '../types/simulator';

export class DashboardSystem {
  private canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private model: BusModelSpec;
  private redrawTimer = 0;

  constructor(initialModel: BusModelSpec) {
    this.model = initialModel;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 768;
    this.canvas.height = 288;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  setModel(model: BusModelSpec): void {
    this.model = model;
  }

  render(telemetry: DashboardTelemetry, doors: DoorRuntimeState[], dt = 0.05): void {
    this.redrawTimer += dt;
    if (this.redrawTimer < 0.06) return;
    this.redrawTimer = 0;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    const isEV = this.model.propulsion === 'electric';
    const isCNG = this.model.propulsion === 'cng';

    // Model-distinct dashboard background
    ctx.fillStyle = isEV ? '#06121f' : isCNG ? '#0c1018' : '#16110c';
    ctx.fillRect(0, 0, w, h);

    // Top brand header bar
    ctx.fillStyle = isEV ? '#059669' : isCNG ? '#c4122e' : '#92400e';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.model.manufacturer.toUpperCase()} ${this.model.model} • ${this.model.propulsion.toUpperCase()}`, 16, 23);

    ctx.textAlign = 'right';
    ctx.fillText(`ODO ${telemetry.odometerKm.toFixed(1)} km`, w - 16, 23);

    // Left Gauge: Speedometer
    this.drawDial(
      ctx,
      145,
      152,
      86,
      telemetry.speedKmh,
      this.model.physics.maxSpeedKmh,
      `${Math.round(telemetry.speedKmh)}`,
      'km/h',
      isEV ? '#38bdf8' : '#f97316'
    );

    // Right Gauge: Power/Regen kW for EV OR RPM for CNG/Diesel
    if (isEV) {
      const kwNorm = Math.max(0, Math.min(1, (telemetry.powerKw + 150) / 450));
      this.drawDial(
        ctx,
        w - 145,
        152,
        86,
        kwNorm * 100,
        100,
        `${telemetry.powerKw >= 0 ? '+' : ''}${Math.round(telemetry.powerKw)}`,
        telemetry.powerKw < -5 ? 'REGEN kW' : 'POWER kW',
        telemetry.powerKw < -5 ? '#10b981' : '#38bdf8'
      );
    } else {
      this.drawDial(
        ctx,
        w - 145,
        152,
        86,
        telemetry.rpm,
        3000,
        `${Math.round(telemetry.rpm)}`,
        'RPM',
        isCNG ? '#0ea5e9' : '#f59e0b'
      );
    }

    // Center telemetry digital screen
    const cx = w / 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(cx - 132, 46, 264, 224);
    ctx.strokeStyle = isEV ? '#10b981' : '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 132, 46, 264, 224);

    // Gear selector & turn signals
    ctx.font = '900 32px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = telemetry.gear === 'R' ? '#ef4444' : telemetry.gear === 'D' ? '#22c55e' : '#facc15';
    const gearText =
      telemetry.gear === 'D' && !isEV ? `D${telemetry.gearNumber}` : telemetry.gear;
    ctx.fillText(gearText, cx, 84);

    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = telemetry.leftBlinker || telemetry.hazardLights ? '#22c55e' : '#334155';
    ctx.fillText('◀', cx - 88, 84);
    ctx.fillStyle = telemetry.rightBlinker || telemetry.hazardLights ? '#22c55e' : '#334155';
    ctx.fillText('▶', cx + 88, 84);

    // Energy / Fuel / CNG Bar + Range
    const energyLabel = isEV ? 'BATAREYA' : isCNG ? 'CNG QAZ' : 'DİZEL';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${energyLabel}: ${Math.round(telemetry.energyPercent)}% (${Math.round(telemetry.rangeKm)} km)`, cx - 118, 114);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 118, 120, 236, 14);
    ctx.fillStyle = telemetry.energyPercent < 20 ? '#ef4444' : isEV ? '#10b981' : '#38bdf8';
    ctx.fillRect(cx - 118, 120, (236 * Math.max(0, Math.min(100, telemetry.energyPercent))) / 100, 14);

    // Air Brake Pressure & Temperature
    ctx.fillStyle = telemetry.airPressureBar < 5.5 ? '#ef4444' : '#e2e8f0';
    ctx.fillText(`AIR: ${telemetry.airPressureBar.toFixed(1)} bar`, cx - 118, 156);
    ctx.fillStyle = telemetry.temperatureC > 95 ? '#ef4444' : '#e2e8f0';
    ctx.textAlign = 'right';
    ctx.fillText(`TEMP: ${Math.round(telemetry.temperatureC)}°C`, cx + 118, 156);

    // Door Status Icons (D1 D2 D3 D4)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('QAPILAR / DOORS:', cx - 118, 184);
    doors.forEach((d, idx) => {
      const dx = cx - 118 + idx * 58;
      ctx.fillStyle = d.obstacleDetected ? '#ef4444' : d.openAmount > 0.05 ? '#f59e0b' : '#10b981';
      ctx.fillRect(dx, 192, 48, 22);
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`D${d.id}`, dx + 24, 208);
    });

    // Passenger load & active warnings
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SƏRNİŞİN: ${telemetry.passengersOnboard}/${telemetry.passengerCapacity}`, cx - 118, 238);

    const warnStr =
      telemetry.warnings.length > 0
        ? telemetry.warnings.slice(0, 2).join(' • ')
        : telemetry.headlights
          ? 'İŞIQLAR AÇIQ • SİSTEM NORMAL'
          : 'SİSTEM NORMAL';
    ctx.fillStyle = telemetry.warnings.length > 0 ? '#f87171' : '#34d399';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(warnStr.slice(0, 32), cx - 118, 260);

    this.texture.needsUpdate = true;
  }

  private drawDial(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    value: number,
    max: number,
    mainLabel: string,
    unit: string,
    accent: string
  ): void {
    const startAng = Math.PI * 0.78;
    const endAng = Math.PI * 2.22;
    const frac = Math.max(0, Math.min(1, value / Math.max(1, max)));

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, endAng);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, startAng + (endAng - startAng) * frac);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(mainLabel, cx, cy + 12);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(unit, cx, cy + 38);
  }

  dispose(): void {
    this.texture.dispose();
  }
}
