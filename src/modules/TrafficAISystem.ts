import * as THREE from 'three';
import type { GraphicsQuality } from '../types/simulator';
import type { BakuMapSystem, RoadNode } from './BakuMapSystem';

export interface TrafficAgent {
  id: string;
  kind: 'car' | 'baku_taxi' | 'ai_bus';
  routeLabel?: string;
  mesh: THREE.Group;
  fromNode: RoadNode;
  toNode: RoadNode;
  progress: number; // 0..1 along road segment
  speedMs: number;
  maxSpeedMs: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
}

export class TrafficAISystem {
  public readonly group = new THREE.Group();
  public readonly agents: TrafficAgent[] = [];
  private map: BakuMapSystem;

  constructor(map: BakuMapSystem, quality: GraphicsQuality = 'high') {
    this.map = map;
    const carCount = quality === 'mobile' ? 12 : quality === 'medium' ? 20 : 30;
    const aiBusCount = quality === 'mobile' ? 4 : 8;
    this.spawnTraffic(carCount, aiBusCount);
  }

  private buildCarMesh(kind: 'car' | 'baku_taxi'): THREE.Group {
    const g = new THREE.Group();
    const carColors = [0xf8fafc, 0x1e293b, 0x475569, 0x0369a1, 0xb91c1c, 0xd4d4d8];
    const color = kind === 'baku_taxi' ? 0x6b21a8 : carColors[Math.floor(Math.random() * carColors.length)]; // Baku iconic purple London cab!
    const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.35), bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    g.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.2), glassMat);
    cabin.position.set(0, 1.28, -0.15);
    g.add(cabin);

    if (kind === 'baku_taxi') {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.16, 0.18),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      sign.position.set(0, 1.68, 0.25);
      g.add(sign);
    }

    // Headlights & taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const sx of [-0.65, 0.65]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), hlMat);
      hl.position.set(sx, 0.72, 2.18);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), tlMat);
      tl.position.set(sx, 0.72, -2.18);
      g.add(tl);
    }

    for (const [wx, wz] of [[-0.92, 1.35], [0.92, 1.35], [-0.92, -1.35], [0.92, -1.35]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
    return g;
  }

  private buildAIBusMesh(index: number): { mesh: THREE.Group; routeLabel: string } {
    const g = new THREE.Group();
    const styles = [
      { body: 0xc4122e, roof: 0xe2e8f0, route: '1' },
      { body: 0xf8fafc, roof: 0x10b981, route: 'M5' },
      { body: 0x0284c7, roof: 0xf1f5f9, route: '65' },
      { body: 0xc4122e, roof: 0xe2e8f0, route: '21' },
    ];
    const st = styles[index % styles.length];
    const bodyMat = new THREE.MeshStandardMaterial({ color: st.body, roughness: 0.38, metalness: 0.2 });
    const roofMat = new THREE.MeshStandardMaterial({ color: st.roof, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, 11.4), bodyMat);
    body.position.y = 1.72;
    body.castShadow = true;
    g.add(body);

    const win = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.12, 10.6), glassMat);
    win.position.y = 2.18;
    g.add(win);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 6.8), roofMat);
    pod.position.y = 3.22;
    g.add(pod);

    const led = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xffb703 })
    );
    led.position.set(0, 2.86, 5.72);
    g.add(led);

    for (const [wx, wz] of [[-1.18, 3.6], [1.18, 3.6], [-1.18, -3.2], [1.18, -3.2]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.28, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.49, wz);
      g.add(w);
    }

    return { mesh: g, routeLabel: st.route };
  }

  private spawnTraffic(carCount: number, aiBusCount: number): void {
    const roadList = this.map.roads;
    if (roadList.length === 0) return;

    const total = carCount + aiBusCount;
    for (let i = 0; i < total; i++) {
      const seg = roadList[i % roadList.length];
      const reverse = i % 2 === 1;
      const fromNode = this.map.nodes.get(reverse ? seg.to : seg.from);
      const toNode = this.map.nodes.get(reverse ? seg.from : seg.to);
      if (!fromNode || !toNode) continue;

      const isBus = i >= carCount;
      const isTaxi = !isBus && i % 4 === 0;
      let mesh: THREE.Group;
      let routeLabel: string | undefined;

      if (isBus) {
        const built = this.buildAIBusMesh(i - carCount);
        mesh = built.mesh;
        routeLabel = built.routeLabel;
      } else {
        mesh = this.buildCarMesh(isTaxi ? 'baku_taxi' : 'car');
      }

      this.group.add(mesh);
      const maxSpeedMs = isBus ? 11.5 : 14.5 + (i % 4) * 1.4;
      const progress = ((i * 0.37) % 0.85) + 0.08;
      const laneOffset = isBus ? 5.2 : 3.2;

      const agent: TrafficAgent = {
        id: `ai_${i}`,
        kind: isBus ? 'ai_bus' : isTaxi ? 'baku_taxi' : 'car',
        routeLabel,
        mesh,
        fromNode,
        toNode,
        progress,
        speedMs: maxSpeedMs * 0.7,
        maxSpeedMs,
        laneOffset,
        x: fromNode.x,
        z: fromNode.z,
        heading: 0,
      };
      this.positionAgent(agent);
      this.agents.push(agent);
    }
  }

  private positionAgent(agent: TrafficAgent): void {
    const dx = agent.toNode.x - agent.fromNode.x;
    const dz = agent.toNode.z - agent.fromNode.z;
    const heading = Math.atan2(dx, dz);
    // Right-hand Azerbaijan traffic offset (-cos(h), +sin(h))
    const rx = -Math.cos(heading) * agent.laneOffset;
    const rz = Math.sin(heading) * agent.laneOffset;
    agent.x = agent.fromNode.x + dx * agent.progress + rx;
    agent.z = agent.fromNode.z + dz * agent.progress + rz;
    agent.heading = heading;
    agent.mesh.position.set(agent.x, 0.06, agent.z);
    agent.mesh.rotation.y = heading;
  }

  update(dt: number, playerX: number, playerZ: number): void {
    const safeDt = Math.min(0.05, dt);

    for (const agent of this.agents) {
      const dx = agent.toNode.x - agent.fromNode.x;
      const dz = agent.toNode.z - agent.fromNode.z;
      const segLen = Math.max(10, Math.hypot(dx, dz));
      let targetSpeed = agent.maxSpeedMs;

      // 1. Check proximity to player bus ahead to avoid collisions!
      const toPlayerX = playerX - agent.x;
      const toPlayerZ = playerZ - agent.z;
      const distPlayer = Math.hypot(toPlayerX, toPlayerZ);
      if (distPlayer < 22) {
        const fwdDot = (toPlayerX * Math.sin(agent.heading) + toPlayerZ * Math.cos(agent.heading)) / Math.max(0.1, distPlayer);
        if (fwdDot > 0.65) {
          targetSpeed = distPlayer < 13 ? 0 : agent.maxSpeedMs * 0.35;
        }
      }

      // 2. Check traffic light at approaching intersection
      const distToEnd = (1 - agent.progress) * segLen;
      if (distToEnd < 24 && distToEnd > 8) {
        const tl = this.map.trafficLights.find((t) => t.nodeId === agent.toNode.id);
        if (tl) {
          const movingNS = Math.abs(dz) >= Math.abs(dx);
          const hasGreen = movingNS ? tl.nsGreen : !tl.nsGreen;
          if (!hasGreen) targetSpeed = 0;
        }
      }

      // Smooth acceleration / braking
      const accel = targetSpeed < agent.speedMs ? 9.0 : 4.2;
      agent.speedMs += Math.sign(targetSpeed - agent.speedMs) * Math.min(Math.abs(targetSpeed - agent.speedMs), accel * safeDt);
      agent.progress += (agent.speedMs * safeDt) / segLen;

      // Turn onto next connected Baku road at intersection
      if (agent.progress >= 0.96) {
        const neighbors = this.map.getNeighbors(agent.toNode.id).filter((n) => n.id !== agent.fromNode.id);
        const nextNode =
          neighbors.length > 0
            ? neighbors[Math.floor(Math.random() * neighbors.length)]
            : agent.fromNode;
        agent.fromNode = agent.toNode;
        agent.toNode = nextNode;
        agent.progress = 0.04;
      }

      this.positionAgent(agent);
    }
  }
}
