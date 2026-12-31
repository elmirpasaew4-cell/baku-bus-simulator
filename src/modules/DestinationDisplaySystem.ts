import * as THREE from 'three';
import type { DestinationDisplayConfig, RouteSpec } from '../types/simulator';

export interface DisplayTextures {
  front: THREE.CanvasTexture;
  rear: THREE.CanvasTexture;
  side: THREE.CanvasTexture;
  interior: THREE.CanvasTexture;
}

export class DestinationDisplaySystem {
  private config: DestinationDisplayConfig;
  private frontCanvas: HTMLCanvasElement;
  private rearCanvas: HTMLCanvasElement;
  private sideCanvas: HTMLCanvasElement;
  private interiorCanvas: HTMLCanvasElement;
  public readonly textures: DisplayTextures;
  private nextStopAz = '28 May m/st';
  private nextStopEn = '28 May Metro';
  private stopIndex = 0;
  private totalStops = 8;
  private scrollOffset = 0;
  private blinkTimer = 0;

  constructor(initialRoute?: RouteSpec) {
    this.config = {
      routeNumber: initialRoute?.number ?? '5',
      originAz: initialRoute?.originAz ?? 'N. Nərimanov m/st',
      destinationAz: initialRoute?.terminusAz ?? '20-ci Sahə',
      originEn: initialRoute?.originEn ?? 'N. Narimanov Metro',
      destinationEn: initialRoute?.terminusEn ?? '20th Area',
      direction: 'outbound',
      language: 'bilingual',
      style: 'amber_classic',
      brightness: 1.0,
      textScale: 1.0,
      ledGlow: 1.0,
      frontEnabled: true,
      rearEnabled: true,
      sideEnabled: true,
      interiorEnabled: true,
      customFrontText: '',
      customRearText: '',
      customSideText: '',
    };

    this.frontCanvas = this.createCanvas(1024, 192);
    this.rearCanvas = this.createCanvas(384, 192);
    this.sideCanvas = this.createCanvas(768, 160);
    this.interiorCanvas = this.createCanvas(1024, 256);

    this.textures = {
      front: this.wrapTexture(this.frontCanvas),
      rear: this.wrapTexture(this.rearCanvas),
      side: this.wrapTexture(this.sideCanvas),
      interior: this.wrapTexture(this.interiorCanvas),
    };

    this.renderAll();
  }

  private createCanvas(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  private wrapTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  getConfig(): DestinationDisplayConfig {
    return { ...this.config };
  }

  setConfig(patch: Partial<DestinationDisplayConfig>): DestinationDisplayConfig {
    this.config = { ...this.config, ...patch };
    this.renderAll();
    return this.getConfig();
  }

  applyRoute(route: RouteSpec, direction: 'outbound' | 'return' = 'outbound'): void {
    this.config.routeNumber = route.number;
    this.config.originAz = route.originAz;
    this.config.destinationAz = route.terminusAz;
    this.config.originEn = route.originEn;
    this.config.destinationEn = route.terminusEn;
    this.config.direction = direction;
    this.config.customFrontText = '';
    this.config.customRearText = '';
    this.config.customSideText = '';
    this.renderAll();
  }

  toggleDirection(): DestinationDisplayConfig {
    this.config.direction = this.config.direction === 'outbound' ? 'return' : 'outbound';
    this.renderAll();
    return this.getConfig();
  }

  setNextStopInfo(stopAz: string, stopEn: string, index: number, total: number): void {
    this.nextStopAz = stopAz;
    this.nextStopEn = stopEn;
    this.stopIndex = index;
    this.totalStops = Math.max(1, total);
    this.renderInterior();
  }

  update(dt: number): void {
    this.scrollOffset = (this.scrollOffset + dt * 42) % 1200;
    this.blinkTimer += dt;
    if (this.blinkTimer > 0.35) {
      this.blinkTimer = 0;
      this.renderInterior();
    }
  }

  getActiveDestinationStrings(): { from: string; to: string; line: string } {
    const isReturn = this.config.direction === 'return';
    const fromAz = isReturn ? this.config.destinationAz : this.config.originAz;
    const toAz = isReturn ? this.config.originAz : this.config.destinationAz;
    const fromEn = isReturn ? this.config.destinationEn : this.config.originEn;
    const toEn = isReturn ? this.config.originEn : this.config.destinationEn;

    if (this.config.language === 'az') {
      return { from: fromAz, to: toAz, line: `${fromAz} — ${toAz}` };
    }
    if (this.config.language === 'en') {
      return { from: fromEn, to: toEn, line: `${fromEn} — ${toEn}` };
    }
    return { from: fromAz, to: toAz, line: `${fromAz} → ${toAz}  |  ${toEn}` };
  }

  private getPalette(): { bg: string; routeBg: string; routeFg: string; fg: string; glow: string } {
    switch (this.config.style) {
      case 'white_modern':
        return { bg: '#05070a', routeBg: '#0c192c', routeFg: '#f8fafc', fg: '#e2f1ff', glow: '#93c5fd' };
      case 'rgb_byd':
        return { bg: '#04080d', routeBg: '#059669', routeFg: '#ffffff', fg: '#38bdf8', glow: '#34d399' };
      case 'flipdot_vintage':
        return { bg: '#0c0d09', routeBg: '#1c1f14', routeFg: '#d9f99d', fg: '#bef264', glow: '#a3e635' };
      case 'amber_classic':
      default:
        return { bg: '#080603', routeBg: '#1a1103', routeFg: '#ffb703', fg: '#ffaa00', glow: '#ff9500' };
    }
  }

  private drawLedMatrixOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 2, h);
    }
  }

  renderAll(): void {
    this.renderFront();
    this.renderRear();
    this.renderSide();
    this.renderInterior();
  }

  private renderFront(): void {
    const ctx = this.frontCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.frontCanvas.width;
    const h = this.frontCanvas.height;
    const pal = this.getPalette();

    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, w, h);

    if (!this.config.frontEnabled) {
      this.textures.front.needsUpdate = true;
      return;
    }

    ctx.fillStyle = pal.bg;
    ctx.fillRect(6, 6, w - 12, h - 12);

    const scale = this.config.textScale;
    const glowPx = Math.round(14 * this.config.ledGlow * this.config.brightness);
    const { from, to } = this.getActiveDestinationStrings();

    // Route number box on left
    ctx.fillStyle = pal.routeBg;
    ctx.fillRect(10, 10, 240, h - 20);
    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = glowPx;
    ctx.fillStyle = pal.routeFg;
    ctx.globalAlpha = Math.min(1, 0.45 + 0.55 * this.config.brightness);
    ctx.font = `900 ${Math.round(112 * scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.config.routeNumber.slice(0, 5), 130, h / 2 + 4);
    ctx.restore();

    // Destination text on right
    const primaryLine = this.config.customFrontText.trim() || to;
    const secondaryLine =
      this.config.language === 'bilingual'
        ? `${from} → ${this.config.direction === 'return' ? this.config.originEn : this.config.destinationEn}`
        : `${from} — ${to}`;

    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = glowPx;
    ctx.fillStyle = pal.fg;
    ctx.globalAlpha = Math.min(1, 0.45 + 0.55 * this.config.brightness);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(58 * scale)}px system-ui, sans-serif`;
    ctx.fillText(primaryLine.slice(0, 28), 630, 68);

    ctx.font = `600 ${Math.round(32 * scale)}px system-ui, sans-serif`;
    ctx.fillStyle = this.config.style === 'rgb_byd' ? '#f8fafc' : pal.fg;
    ctx.fillText(secondaryLine.slice(0, 42), 630, 134);
    ctx.restore();

    this.drawLedMatrixOverlay(ctx, w, h);
    this.textures.front.needsUpdate = true;
  }

  private renderRear(): void {
    const ctx = this.rearCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.rearCanvas.width;
    const h = this.rearCanvas.height;
    const pal = this.getPalette();

    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, w, h);

    if (!this.config.rearEnabled) {
      this.textures.rear.needsUpdate = true;
      return;
    }

    ctx.fillStyle = pal.routeBg;
    ctx.fillRect(8, 8, w - 16, h - 16);

    const text = this.config.customRearText.trim() || this.config.routeNumber;
    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = Math.round(14 * this.config.ledGlow * this.config.brightness);
    ctx.fillStyle = pal.routeFg;
    ctx.globalAlpha = Math.min(1, 0.45 + 0.55 * this.config.brightness);
    ctx.font = `900 ${Math.round(118 * this.config.textScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 6), w / 2, h / 2 + 4);
    ctx.restore();

    this.drawLedMatrixOverlay(ctx, w, h);
    this.textures.rear.needsUpdate = true;
  }

  private renderSide(): void {
    const ctx = this.sideCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.sideCanvas.width;
    const h = this.sideCanvas.height;
    const pal = this.getPalette();

    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, w, h);

    if (!this.config.sideEnabled) {
      this.textures.side.needsUpdate = true;
      return;
    }

    ctx.fillStyle = pal.bg;
    ctx.fillRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = pal.routeBg;
    ctx.fillRect(8, 8, 170, h - 16);

    const glowPx = Math.round(10 * this.config.ledGlow * this.config.brightness);
    const { from, to } = this.getActiveDestinationStrings();
    const sideText = this.config.customSideText.trim() || `${from} ↔ ${to}`;

    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = glowPx;
    ctx.fillStyle = pal.routeFg;
    ctx.globalAlpha = Math.min(1, 0.45 + 0.55 * this.config.brightness);
    ctx.font = `900 ${Math.round(78 * this.config.textScale)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.config.routeNumber.slice(0, 5), 93, h / 2 + 2);

    ctx.fillStyle = pal.fg;
    ctx.font = `700 ${Math.round(38 * this.config.textScale)}px system-ui, sans-serif`;
    ctx.fillText(sideText.slice(0, 34), 475, h / 2);
    ctx.restore();

    this.drawLedMatrixOverlay(ctx, w, h);
    this.textures.side.needsUpdate = true;
  }

  private renderInterior(): void {
    const ctx = this.interiorCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.interiorCanvas.width;
    const h = this.interiorCanvas.height;

    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, w, h);

    if (!this.config.interiorEnabled) {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, w, h);
      this.textures.interior.needsUpdate = true;
      return;
    }

    // Header bar (BakuBus / AYNA modern passenger LCD monitor)
    ctx.fillStyle = '#c4122e';
    ctx.fillRect(0, 0, w, 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`MARŞRUT ${this.config.routeNumber}`, 24, 34);

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    ctx.textAlign = 'right';
    ctx.font = '700 32px monospace';
    ctx.fillText(`BAKI  ${timeStr}`, w - 24, 34);

    // Next stop section
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'left';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(
      this.config.language === 'en' ? 'NEXT STOP:' : 'NÖVBƏTİ DAYANACAQ / NEXT STOP:',
      28,
      106
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, sans-serif';
    const stopLabel =
      this.config.language === 'en'
        ? this.nextStopEn
        : this.config.language === 'az'
          ? this.nextStopAz
          : `${this.nextStopAz} (${this.nextStopEn})`;
    ctx.fillText(stopLabel.slice(0, 36), 28, 160);

    // Progress bar for route stops
    const barX = 28;
    const barY = 212;
    const barW = w - 56;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, 14);
    const pct = Math.min(1, (this.stopIndex + 1) / this.totalStops);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(barX, barY, barW * pct, 14);

    // Terminus indicator
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    const { to } = this.getActiveDestinationStrings();
    ctx.fillText(`Son dayanacaq: ${to}`, w - 28, 106);

    this.textures.interior.needsUpdate = true;
  }

  dispose(): void {
    this.textures.front.dispose();
    this.textures.rear.dispose();
    this.textures.side.dispose();
    this.textures.interior.dispose();
  }
}
