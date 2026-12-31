import type { BakuMapSystem } from '../modules/BakuMapSystem';
import type { RouteSystem } from '../modules/RouteSystem';
import type { TrafficAISystem } from '../modules/TrafficAISystem';

export class MinimapRenderer {
  private canvas: HTMLCanvasElement;
  private map: BakuMapSystem;

  constructor(canvas: HTMLCanvasElement, map: BakuMapSystem) {
    this.canvas = canvas;
    this.map = map;
  }

  render(
    busX: number,
    busZ: number,
    busHeading: number,
    routeSystem: RouteSystem,
    traffic: TrafficAISystem
  ): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Map Baku world bounds onto minimap
    const minX = -1300;
    const maxX = 2300;
    const minZ = -1550;
    const maxZ = 1050;

    const toMX = (wx: number) => ((wx - minX) / (maxX - minX)) * w;
    const toMY = (wz: number) => ((wz - minZ) / (maxZ - minZ)) * h;

    // Caspian Sea background on bottom-right
    ctx.fillStyle = '#082032';
    ctx.fillRect(0, 0, w, h);

    // Landmass hint (Absheron peninsula)
    ctx.fillStyle = '#141d2e';
    ctx.fillRect(0, 0, w, toMY(440));

    // Caspian Bay highlight
    ctx.fillStyle = '#0a3a5e';
    ctx.fillRect(0, toMY(440), w, h - toMY(440));

    // Draw Baku road network
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (const seg of this.map.roads) {
      const a = this.map.nodes.get(seg.from);
      const b = this.map.nodes.get(seg.to);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toMX(a.x), toMY(a.z));
      ctx.lineTo(toMX(b.x), toMY(b.z));
      ctx.stroke();
    }

    // Active route polyline
    const route = routeSystem.getActiveRoute();
    const stops = routeSystem.getOrderedStops();
    if (stops.length >= 2) {
      ctx.strokeStyle = route.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      stops.forEach((s, idx) => {
        const node = this.map.nodes.get(s.id);
        const sx = toMX(node?.x ?? s.x);
        const sy = toMY(node?.z ?? s.z);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }

    // Route stops & current target pulsing ring
    const targetStop = routeSystem.getCurrentStop();
    for (const s of stops) {
      const mx = toMX(s.x);
      const my = toMY(s.z);
      const isTarget = targetStop?.id === s.id;
      ctx.fillStyle = isTarget ? '#10b981' : '#facc15';
      ctx.beginPath();
      ctx.arc(mx, my, isTarget ? 4.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Depot marker
    const depot = this.map.nodes.get('depot_zig');
    if (depot) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(toMX(depot.x) - 3, toMY(depot.z) - 3, 6, 6);
    }

    // AI traffic vehicles
    for (const a of traffic.agents) {
      ctx.fillStyle = a.kind === 'ai_bus' ? '#f97316' : 'rgba(203,213,225,0.6)';
      ctx.fillRect(toMX(a.x) - 1.5, toMY(a.z) - 1.5, 3, 3);
    }

    // Player bus directional arrow
    const px = toMX(busX);
    const py = toMY(busZ);
    ctx.save();
    ctx.translate(px, py);
    // In minimap +X is right, +Z is down; heading 0 = +Z (down), heading PI/2 = +X (right)
    ctx.rotate(-busHeading);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-4.5, -5);
    ctx.lineTo(4.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Water label
    ctx.fillStyle = 'rgba(125, 211, 252, 0.6)';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText('XƏZƏR DƏNİZİ / CASPIAN SEA', 8, h - 6);
  }
}
