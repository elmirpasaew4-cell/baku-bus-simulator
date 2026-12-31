import * as THREE from 'three';
import type { BusStop, GraphicsQuality } from '../types/simulator';

export interface RoadNode {
  id: string;
  name: string;
  district: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
  elevation: number;
  hasTrafficLight?: boolean;
}

export interface RoadSegment {
  id: string;
  from: string;
  to: string;
  name: string;
  lanes: number; // total lanes (half each direction)
  speedLimitKmh: number;
  isOverpass?: boolean;
  widthM: number;
}

export interface TrafficLightNode {
  nodeId: string;
  x: number;
  z: number;
  phaseOffset: number;
  nsGreen: boolean;
  redMeshes: THREE.Mesh[];
  amberMeshes: THREE.Mesh[];
  greenMeshes: THREE.Mesh[];
}

export interface DepotZone {
  id: 'ev_charger' | 'fuel_cng' | 'bus_wash' | 'maintenance' | 'parking';
  label: string;
  x: number;
  z: number;
  radius: number;
}

// Real Baku origin reference (28 May / Central Baku)
const ORIGIN_LAT = 40.382;
const ORIGIN_LON = 49.865;
// Compact city-scale projection so all 18 districts are drivable across a ~3.4km x 2.6km realistic Baku road network
const METERS_PER_DEG_LAT = 111132 * 0.22;
const METERS_PER_DEG_LON = 84900 * 0.22;

export function bakuLatLonToXZ(lat: number, lon: number): { x: number; z: number } {
  // East -> +X, North -> -Z (standard right-handed map coords: +X East, -Z North)
  const x = (lon - ORIGIN_LON) * METERS_PER_DEG_LON;
  const z = -(lat - ORIGIN_LAT) * METERS_PER_DEG_LAT;
  return { x, z };
}

export const RAW_BAKU_NODES: Array<{
  id: string;
  name: string;
  district: string;
  lat: number;
  lon: number;
  elevation?: number;
  hasTrafficLight?: boolean;
}> = [
  { id: 'may28', name: '28 May m/st (NMM)', district: '28 May', lat: 40.3795, lon: 49.8485, hasTrafficLight: true },
  { id: 'sahil', name: 'Sahil m/st / Hökumət Evi', district: 'Sahil', lat: 40.3728, lon: 49.8452, hasTrafficLight: true },
  { id: 'bulvar', name: 'Dənizkənarı Milli Park (Bulvar)', district: 'Primorsky Bulvar', lat: 40.3675, lon: 49.8420 },
  { id: 'icherisheher', name: 'İçərişəhər m/st / Qız Qalası', district: 'İçərişəhər', lat: 40.3661, lon: 49.8355, hasTrafficLight: true },
  { id: 'azneft', name: 'Azneft Dairəsi', district: 'Azneft', lat: 40.3605, lon: 49.8342, hasTrafficLight: true },
  { id: 'bayil', name: '20-ci Sahə / Bayıl', district: 'Bayıl', lat: 40.3450, lon: 49.8305 },
  { id: 'flametowers', name: 'Alov Qüllələri (Flame Towers)', district: 'Flame Towers', lat: 40.3595, lon: 49.8245, elevation: 6 },
  { id: 'badamdar', name: 'Badamdar qəsəbəsi', district: 'Badamdar', lat: 40.3490, lon: 49.8085, elevation: 8 },
  { id: 'nizami', name: 'Nizami m/st', district: 'Nizami', lat: 40.3794, lon: 49.8295, hasTrafficLight: true },
  { id: 'yasamal', name: 'Yeni Yasamal / Elmlər', district: 'Yasamal', lat: 40.3825, lon: 49.8110, hasTrafficLight: true },
  { id: 'avtovagzal', name: '20 Yanvar / Beynəlxalq Avtovağzal', district: 'Avtovağzal', lat: 40.4050, lon: 49.8090, hasTrafficLight: true },
  { id: 'ganclik', name: 'Gənclik m/st', district: 'Gənclik', lat: 40.3999, lon: 49.8505, hasTrafficLight: true },
  { id: 'darnagul', name: 'Azadlıq / Dərnəgül', district: 'Dərnəgül', lat: 40.4220, lon: 49.8475 },
  { id: 'narimanov', name: 'Nəriman Nərimanov m/st', district: 'Nərimanov', lat: 40.4032, lon: 49.8712, hasTrafficLight: true },
  { id: 'heydar_ave', name: 'Heydər Əliyev Mərkəzi / Prospekti', district: 'Heydar Aliyev Ave', lat: 40.3958, lon: 49.8678, hasTrafficLight: true },
  { id: 'ag_seher', name: 'Ağ Şəhər (Baku White City)', district: 'Ağ Şəhər', lat: 40.3812, lon: 49.8835, hasTrafficLight: true },
  { id: 'koroglu', name: 'Koroğlu NMM (Körpü)', district: 'Koroğlu', lat: 40.4207, lon: 49.9182, hasTrafficLight: true },
  { id: 'bakikhanov', name: 'Bakıxanov (Razin)', district: 'Bakıxanov', lat: 40.4245, lon: 49.9510, hasTrafficLight: true },
  { id: 'neftchiler', name: 'Neftçilər m/st', district: 'Neftçilər', lat: 40.4105, lon: 49.9420, hasTrafficLight: true },
  { id: 'ahmedli', name: 'Əhmədli m/st', district: 'Əhmədli', lat: 40.3858, lon: 49.9525, hasTrafficLight: true },
  { id: 'hezi_aslanov', name: 'Həzi Aslanov m/st', district: 'Həzi Aslanov', lat: 40.3730, lon: 49.9520 },
  { id: 'depot_zig', name: 'BakuBus Zığ Depo (EV / CNG)', district: 'Zığ Depo', lat: 40.3690, lon: 49.9190 },
  { id: 'airport_h1', name: 'Heydər Əliyev Hava Limanı (H1)', district: 'Hava Limanı', lat: 40.4360, lon: 49.9720 },
];

export const RAW_BAKU_ROADS: Array<{
  from: string;
  to: string;
  name: string;
  lanes: number;
  speedLimitKmh: number;
  isOverpass?: boolean;
}> = [
  { from: 'may28', to: 'sahil', name: 'Rəşid Behbudov / Puşkin küç.', lanes: 4, speedLimitKmh: 60 },
  { from: 'sahil', to: 'bulvar', name: 'Neftçilər Prospekti (Bulvar)', lanes: 6, speedLimitKmh: 60 },
  { from: 'bulvar', to: 'icherisheher', name: 'İstiqlaliyyət küç.', lanes: 4, speedLimitKmh: 50 },
  { from: 'icherisheher', to: 'azneft', name: 'Niyazi küç. / Azneft', lanes: 4, speedLimitKmh: 50 },
  { from: 'bulvar', to: 'azneft', name: 'Neftçilər Prospekti', lanes: 6, speedLimitKmh: 60 },
  { from: 'azneft', to: 'bayil', name: 'Bibiheybət / Bayıl yolu', lanes: 4, speedLimitKmh: 70 },
  { from: 'azneft', to: 'flametowers', name: 'Parlament Prospekti', lanes: 4, speedLimitKmh: 60 },
  { from: 'flametowers', to: 'badamdar', name: 'Badamdar şossesi', lanes: 4, speedLimitKmh: 60 },
  { from: 'badamdar', to: 'yasamal', name: 'M. Müşfiq / Yasamal yolu', lanes: 4, speedLimitKmh: 60 },
  { from: 'icherisheher', to: 'nizami', name: 'Azərbaycan Prospekti', lanes: 4, speedLimitKmh: 50 },
  { from: 'may28', to: 'nizami', name: 'Füzuli / Şəmsi Bədəlbəyli küç.', lanes: 4, speedLimitKmh: 60 },
  { from: 'nizami', to: 'yasamal', name: 'İnşaatçılar Prospekti', lanes: 4, speedLimitKmh: 60 },
  { from: 'yasamal', to: 'avtovagzal', name: 'Tbilisi Prospekti / 20 Yanvar', lanes: 6, speedLimitKmh: 70 },
  { from: 'nizami', to: 'ganclik', name: 'Azadlıq Prospekti', lanes: 4, speedLimitKmh: 60 },
  { from: 'may28', to: 'ganclik', name: 'Fətəli Xan Xoyski / Azadlıq pr.', lanes: 6, speedLimitKmh: 60 },
  { from: 'ganclik', to: 'darnagul', name: 'Ziya Bünyadov / Azadlıq pr.', lanes: 6, speedLimitKmh: 70 },
  { from: 'ganclik', to: 'avtovagzal', name: 'Ziya Bünyadov Prospekti', lanes: 6, speedLimitKmh: 80 },
  { from: 'ganclik', to: 'narimanov', name: 'Təbriz küç. / F.X. Xoyski', lanes: 4, speedLimitKmh: 60 },
  { from: 'may28', to: 'heydar_ave', name: 'Heydər Əliyev Prospekti', lanes: 6, speedLimitKmh: 80 },
  { from: 'heydar_ave', to: 'narimanov', name: 'Ağa Nemətulla küç.', lanes: 4, speedLimitKmh: 60 },
  { from: 'heydar_ave', to: 'koroglu', name: 'Heydər Əliyev Prospekti (Magistral)', lanes: 6, speedLimitKmh: 90, isOverpass: true },
  { from: 'narimanov', to: 'koroglu', name: 'Ziya Bünyadov Prospekti', lanes: 6, speedLimitKmh: 80 },
  { from: 'darnagul', to: 'koroglu', name: 'Böyükşor / Ziya Bünyadov', lanes: 6, speedLimitKmh: 80 },
  { from: 'may28', to: 'ag_seher', name: '8 Noyabr Prospekti (Nobel)', lanes: 6, speedLimitKmh: 70 },
  { from: 'sahil', to: 'ag_seher', name: 'Neftçilər → Ağ Şəhər Bulvarı', lanes: 6, speedLimitKmh: 70 },
  { from: 'ag_seher', to: 'heydar_ave', name: 'Babək Prospekti bağlantısı', lanes: 4, speedLimitKmh: 70 },
  { from: 'ag_seher', to: 'depot_zig', name: '8 Noyabr Prospekti (Zığ yolu)', lanes: 6, speedLimitKmh: 70 },
  { from: 'ag_seher', to: 'ahmedli', name: 'Babək Prospekti', lanes: 6, speedLimitKmh: 80 },
  { from: 'koroglu', to: 'neftchiler', name: 'Qara Qarayev Prospekti', lanes: 6, speedLimitKmh: 70 },
  { from: 'koroglu', to: 'bakikhanov', name: 'Sabunçu / Bakıxanov yolu', lanes: 4, speedLimitKmh: 70 },
  { from: 'bakikhanov', to: 'neftchiler', name: 'S. Mehmandarov / Qara Qarayev', lanes: 4, speedLimitKmh: 60 },
  { from: 'neftchiler', to: 'ahmedli', name: 'Məhəmməd Hadi küç.', lanes: 4, speedLimitKmh: 60 },
  { from: 'ahmedli', to: 'hezi_aslanov', name: 'Gəncə Prospekti / M. Hadi', lanes: 4, speedLimitKmh: 60 },
  { from: 'hezi_aslanov', to: 'depot_zig', name: 'Zığ Şossesi', lanes: 4, speedLimitKmh: 70 },
  { from: 'koroglu', to: 'airport_h1', name: 'Heydər Əliyev Hava Limanı Magistralı', lanes: 6, speedLimitKmh: 100, isOverpass: true },
];

export class BakuMapSystem {
  public readonly group = new THREE.Group();
  public readonly nodes = new Map<string, RoadNode>();
  public readonly roads: RoadSegment[] = [];
  public readonly stops: BusStop[] = [];
  public readonly trafficLights: TrafficLightNode[] = [];
  public readonly depotZones: DepotZone[] = [];

  private seaMesh: THREE.Mesh | null = null;
  private flameTowerMaterials: THREE.MeshStandardMaterial[] = [];
  private roadMaterials: THREE.MeshStandardMaterial[] = [];
  private streetLampLights: THREE.PointLight[] = [];
  private lampBulbs: THREE.MeshStandardMaterial[] = [];
  private washSprayGroup: THREE.Group | null = null;
  private elapsedTime = 0;

  constructor(quality: GraphicsQuality = 'high') {
    this.initGraph();
    this.buildWorld(quality);
  }

  private initGraph(): void {
    for (const raw of RAW_BAKU_NODES) {
      const { x, z } = bakuLatLonToXZ(raw.lat, raw.lon);
      this.nodes.set(raw.id, {
        id: raw.id,
        name: raw.name,
        district: raw.district,
        lat: raw.lat,
        lon: raw.lon,
        x,
        z,
        elevation: raw.elevation ?? 0,
        hasTrafficLight: raw.hasTrafficLight,
      });
    }

    for (let i = 0; i < RAW_BAKU_ROADS.length; i++) {
      const r = RAW_BAKU_ROADS[i];
      this.roads.push({
        id: `road_${i}`,
        from: r.from,
        to: r.to,
        name: r.name,
        lanes: r.lanes,
        speedLimitKmh: r.speedLimitKmh,
        isOverpass: r.isOverpass,
        widthM: r.lanes * 3.6 + 1.4,
      });
    }

    // Create authentic bus stops at every key Baku hub/district
    for (const node of this.nodes.values()) {
      const neighbor = this.getNeighbors(node.id)[0];
      let heading = 0;
      if (neighbor) {
        heading = Math.atan2(neighbor.x - node.x, neighbor.z - node.z);
      }
      // Place bus stop pull-out slightly to right of road centerline
      const rightX = -Math.cos(heading) * 9.2;
      const rightZ = Math.sin(heading) * 9.2;

      this.stops.push({
        id: node.id,
        nameAz: node.name,
        nameEn: this.englishStopName(node.id, node.name),
        district: node.district,
        lat: node.lat,
        lon: node.lon,
        x: node.x + rightX,
        z: node.z + rightZ,
        heading,
        hasShelter: true,
        waitingCount: 3 + (node.id.length % 6),
      });
    }

    // Depot interactive service zones centered around BakuBus Zığ Depot
    const depotNode = this.nodes.get('depot_zig')!;
    this.depotZones.push(
      { id: 'parking', label: 'Парковка депо (BakuBus Zığ)', x: depotNode.x + 24, z: depotNode.z - 20, radius: 14 },
      { id: 'ev_charger', label: 'Зарядка BYD EV (DC 200 kW / Pantograph)', x: depotNode.x + 50, z: depotNode.z - 24, radius: 13 },
      { id: 'fuel_cng', label: 'Заправка CNG / Дизель (SOCAR)', x: depotNode.x + 50, z: depotNode.z + 18, radius: 13 },
      { id: 'bus_wash', label: 'Автоматическая мойка автобусов', x: depotNode.x + 18, z: depotNode.z + 34, radius: 13 },
      { id: 'maintenance', label: 'Технический бокс / Диагностика', x: depotNode.x - 18, z: depotNode.z + 34, radius: 13 }
    );
  }

  private englishStopName(id: string, fallback: string): string {
    const map: Record<string, string> = {
      may28: '28 May Metro / Central Hub',
      sahil: 'Sahil Metro / Government House',
      bulvar: 'Baku Boulevard (Caspian Park)',
      icherisheher: 'Old City (Icherisheher) / Maiden Tower',
      azneft: 'Azneft Square',
      bayil: 'Bayil / 20th Area',
      flametowers: 'Flame Towers / Highland Park',
      badamdar: 'Badamdar District',
      nizami: 'Nizami Metro',
      yasamal: 'Yasamal / Elmler',
      avtovagzal: '20 January / International Bus Terminal',
      ganclik: 'Ganjlik Metro',
      darnagul: 'Azadlig / Darnagul',
      narimanov: 'Nariman Narimanov Metro',
      heydar_ave: 'Heydar Aliyev Center & Avenue',
      ag_seher: 'Baku White City (Ag Sheher)',
      koroglu: 'Koroghlu Transport Hub',
      bakikhanov: 'Bakikhanov District',
      neftchiler: 'Neftchilar Metro',
      ahmedli: 'Ahmadli Metro',
      hezi_aslanov: 'Hazi Aslanov Metro',
      depot_zig: 'BakuBus Zigh Depot (EV/CNG)',
      airport_h1: 'Heydar Aliyev International Airport T1/T2',
    };
    return map[id] ?? fallback;
  }

  getNeighbors(nodeId: string): RoadNode[] {
    const result: RoadNode[] = [];
    for (const r of this.roads) {
      if (r.from === nodeId) {
        const n = this.nodes.get(r.to);
        if (n) result.push(n);
      } else if (r.to === nodeId) {
        const n = this.nodes.get(r.from);
        if (n) result.push(n);
      }
    }
    return result;
  }

  getStopById(id: string): BusStop | undefined {
    return this.stops.find((s) => s.id === id);
  }

  getNearestDistrict(x: number, z: number): string {
    let best = '28 May';
    let bestD2 = Infinity;
    for (const n of this.nodes.values()) {
      const d2 = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = n.district;
      }
    }
    return best;
  }

  private createAsphaltTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2b303a';
      ctx.fillRect(0, 0, 512, 512);
      // Subtle grain
      for (let i = 0; i < 3200; i++) {
        const v = 35 + ((i * 37) % 24);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        ctx.fillRect((i * 73) % 512, (i * 131) % 512, 2, 2);
      }
      // Edge solid white lines
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(22, 0, 10, 512);
      ctx.fillRect(480, 0, 10, 512);
      // Double yellow center median line
      ctx.fillStyle = '#facc15';
      ctx.fillRect(246, 0, 7, 512);
      ctx.fillRect(259, 0, 7, 512);
      // Dashed lane dividers
      ctx.fillStyle = '#cbd5e1';
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(136, y, 7, 34);
        ctx.fillRect(369, y, 7, 34);
      }
      // Dedicated AYNA / BakuBus red-accent bus lane stripe on right shoulder!
      ctx.fillStyle = 'rgba(220, 38, 38, 0.32)';
      ctx.fillRect(380, 0, 96, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  private createBuildingTexture(facadeColor: string, windowColor: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = facadeColor;
      ctx.fillRect(0, 0, 256, 512);
      // Limestone courses
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      for (let y = 0; y < 512; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      // Windows grid
      for (let r = 0; r < 10; r++) {
        for (let col = 0; col < 4; col++) {
          const lit = (r * 7 + col * 13) % 5 === 0;
          ctx.fillStyle = lit ? '#fde68a' : windowColor;
          ctx.fillRect(16 + col * 60, 24 + r * 48, 36, 30);
          ctx.strokeStyle = 'rgba(15,23,42,0.45)';
          ctx.lineWidth = 2;
          ctx.strokeRect(16 + col * 60, 24 + r * 48, 36, 30);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildWorld(quality: GraphicsQuality): void {
    // ==================== GROUND TERRAIN (ABSHERSHON PENINSULA) ====================
    const terrainGeo = new THREE.PlaneGeometry(7500, 6500);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xc2b296, // Baku warm limestone/sandstone Absheron ground
      roughness: 0.94,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.position.set(200, -0.15, -200);
    terrain.receiveShadow = true;
    this.group.add(terrain);

    // ==================== CASPIAN SEA WATER (BAKU BAY SOUTH-EAST) ====================
    const seaGeo = new THREE.PlaneGeometry(7200, 3200, 48, 24);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0b5e86,
      roughness: 0.16,
      metalness: 0.52,
    });
    this.seaMesh = new THREE.Mesh(seaGeo, seaMat);
    // Positioned south of Bulvar / Azneft / Ağ Şəhər coastline
    this.seaMesh.position.set(450, -0.05, 1980);
    this.group.add(this.seaMesh);

    // Primorsky Bulvar promenade seawall & green park strip along the Baku Bay!
    const bulvarNode = this.nodes.get('bulvar')!;
    const agSeherNode = this.nodes.get('ag_seher')!;
    const promGeo = new THREE.BoxGeometry(2400, 0.55, 42);
    const promMat = new THREE.MeshStandardMaterial({ color: 0xdfd4c0, roughness: 0.85 });
    const prom = new THREE.Mesh(promGeo, promMat);
    prom.position.set((bulvarNode.x + agSeherNode.x) * 0.5 + 180, 0.18, bulvarNode.z + 115);
    prom.receiveShadow = true;
    this.group.add(prom);

    const parkGeo = new THREE.BoxGeometry(2200, 0.35, 36);
    const parkMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.92 });
    const park = new THREE.Mesh(parkGeo, parkMat);
    park.position.set((bulvarNode.x + agSeherNode.x) * 0.5 + 180, 0.1, bulvarNode.z + 78);
    park.receiveShadow = true;
    this.group.add(park);

    // ==================== ROAD NETWORK (REAL BAKU AVENUES) ====================
    const asphaltTex = this.createAsphaltTexture();
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const overpassPillarMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });

    for (const seg of this.roads) {
      const a = this.nodes.get(seg.from);
      const b = this.nodes.get(seg.to);
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);

      const segTex = asphaltTex.clone();
      segTex.needsUpdate = true;
      segTex.repeat.set(1, Math.max(1, Math.round(length / 18)));

      const roadMat = new THREE.MeshStandardMaterial({
        map: segTex,
        roughness: 0.78,
        metalness: 0.08,
      });
      this.roadMaterials.push(roadMat);

      const roadGeo = new THREE.BoxGeometry(seg.widthM, 0.14, length + 4);
      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.position.set((a.x + b.x) / 2, 0.01, (a.z + b.z) / 2);
      roadMesh.rotation.y = angle;
      roadMesh.receiveShadow = true;
      this.group.add(roadMesh);

      // Raised sidewalks on both sides
      for (const sideSign of [-1, 1]) {
        const swGeo = new THREE.BoxGeometry(2.6, 0.28, length - 4);
        const sw = new THREE.Mesh(swGeo, sidewalkMat);
        const offX = sideSign * (seg.widthM / 2 + 1.3);
        sw.position.set(
          (a.x + b.x) / 2 + Math.cos(angle) * offX,
          0.08,
          (a.z + b.z) / 2 - Math.sin(angle) * offX
        );
        sw.rotation.y = angle;
        sw.receiveShadow = true;
        this.group.add(sw);
      }

      // Overpass bridge arches on Heydar Aliyev Avenue / Koroghlu Highway
      if (seg.isOverpass) {
        const archCount = 2;
        for (let i = 1; i <= archCount; i++) {
          const t = i / (archCount + 1);
          const ax = a.x + dx * t;
          const az = a.z + dz * t;
          const archGeo = new THREE.TorusGeometry(seg.widthM * 0.68, 0.55, 8, 24, Math.PI);
          const arch = new THREE.Mesh(archGeo, overpassPillarMat);
          arch.position.set(ax, 0.2, az);
          arch.rotation.y = angle;
          this.group.add(arch);
        }
      }

      // Streetlights along major avenues (spaced cleanly for FPS)
      const lampStep = quality === 'mobile' ? 140 : 90;
      const steps = Math.floor(length / lampStep);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
      for (let s = 1; s < steps; s++) {
        const frac = s / steps;
        const lx = a.x + dx * frac + Math.cos(angle) * (seg.widthM / 2 + 1.8);
        const lz = a.z + dz * frac - Math.sin(angle) * (seg.widthM / 2 + 1.8);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 6), poleMat);
        pole.position.set(lx, 3.75, lz);
        this.group.add(pole);

        const bulbMat = new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xffd166,
          emissiveIntensity: 0.1,
        });
        this.lampBulbs.push(bulbMat);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.35), bulbMat);
        bulb.position.set(lx - Math.cos(angle) * 0.8, 7.45, lz + Math.sin(angle) * 0.8);
        bulb.rotation.y = angle;
        this.group.add(bulb);
      }
    }

    // ==================== INTERSECTION PLAZAS & TRAFFIC LIGHTS ====================
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0x2a2f39, roughness: 0.8 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.5 });

    let lightIndex = 0;
    for (const node of this.nodes.values()) {
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.15, 20), plazaMat);
      plaza.position.set(node.x, 0.02, node.z);
      plaza.receiveShadow = true;
      this.group.add(plaza);

      if (node.hasTrafficLight) {
        const tl: TrafficLightNode = {
          nodeId: node.id,
          x: node.x,
          z: node.z,
          phaseOffset: (lightIndex++ * 5.5) % 24,
          nsGreen: true,
          redMeshes: [],
          amberMeshes: [],
          greenMeshes: [],
        };

        for (const [ox, oz] of [[11, 11], [-11, -11]]) {
          const g = new THREE.Group();
          g.position.set(node.x + ox, 0, node.z + oz);
          this.group.add(g);

          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.4, 8), poleMat);
          post.position.y = 2.7;
          g.add(post);

          const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.35), poleMat);
          head.position.y = 5.1;
          g.add(head);

          const rMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
          const aMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0 });
          const gMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 1.4 });

          const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), rMat);
          rBulb.position.set(0, 5.45, 0.18);
          g.add(rBulb);
          const aBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), aMat);
          aBulb.position.set(0, 5.1, 0.18);
          g.add(aBulb);
          const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), gMat);
          gBulb.position.set(0, 4.75, 0.18);
          g.add(gBulb);

          tl.redMeshes.push(rBulb);
          tl.amberMeshes.push(aBulb);
          tl.greenMeshes.push(gBulb);
        }
        this.trafficLights.push(tl);
      }
    }

    // ==================== AUTHENTIC BAKU BUS STOPS (AYNA / BAKUBUS SHELTERS) ====================
    this.buildBusStops();

    // ==================== ICONIC BAKU LANDMARKS ====================
    this.buildFlameTowers();
    this.buildMaidenTowerAndOldCity();
    this.buildHeydarAliyevCenter();
    this.buildKoroghluHubAndStadium();
    this.buildBakuEyeAndBulvar();
    this.buildBakuBusDepot();
    this.buildCityBuildingsAndTrees(quality);
  }

  private buildBusStops(): void {
    const shelterFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
    const shelterGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35, roughness: 0.1 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xc4122e, roughness: 0.5 });

    for (const stop of this.stops) {
      const grp = new THREE.Group();
      grp.position.set(stop.x, 0.15, stop.z);
      grp.rotation.y = stop.heading;
      this.group.add(grp);

      // Shelter roof
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 5.6), shelterFrameMat);
      roof.position.set(-1.2, 2.75, 0);
      roof.castShadow = true;
      grp.add(roof);

      // Back glass wall
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 5.2), shelterGlassMat);
      back.position.set(-2.1, 1.35, 0);
      grp.add(back);

      // Posts
      for (const pz of [-2.5, 2.5]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), shelterFrameMat);
        post.position.set(-2.1, 1.35, pz);
        grp.add(post);
      }

      // Bench
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 3.2), benchMat);
      bench.position.set(-1.6, 0.35, 0);
      grp.add(bench);

      // Authentic AYNA / BakuBus Totem Sign with stop name!
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 128;
      const ctx = signCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#c4122e';
        ctx.fillRect(0, 0, 256, 38);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('DAYANACAQ • AYNA', 128, 26);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 22px system-ui';
        ctx.fillText(stop.nameAz.slice(0, 19), 128, 76);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '18px system-ui';
        ctx.fillText(stop.district, 128, 108);
      }
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const totem = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.2, 2.2),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      totem.position.set(-1.15, 3.45, 0);
      grp.add(totem);

      // Yellow bus bay road marking box
      const bayMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const bayLine = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 13), bayMat);
      bayLine.rotation.x = -Math.PI / 2;
      bayLine.position.set(1.8, 0.04, 0);
      // Use wireframe outline look via thin border strips
      bayLine.visible = false;
      const strip1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 14), bayMat);
      strip1.position.set(0.5, 0.03, 0);
      grp.add(strip1);
    }
  }

  /**
   * Iconic Baku Flame Towers (Alov Qüllələri) — 3 curved glass skyscrapers with animated LED fire glow!
   */
  private buildFlameTowers(): void {
    const ftNode = this.nodes.get('flametowers')!;
    const grp = new THREE.Group();
    grp.position.set(ftNode.x - 45, 0, ftNode.z + 20);
    this.group.add(grp);

    // Highland Park stone podium
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(58, 72, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0xd6cbb5, roughness: 0.85 })
    );
    podium.position.y = 9;
    grp.add(podium);

    const towerConfigs = [
      { x: 0, z: -18, h: 175, rBot: 17, rTop: 2.5, rotY: 0.2 },
      { x: -26, z: 16, h: 152, rBot: 15, rTop: 2.2, rotY: 2.2 },
      { x: 26, z: 18, h: 140, rBot: 14, rTop: 2.0, rotY: 4.3 },
    ];

    for (const tc of towerConfigs) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x16324f,
        emissive: 0xff5500,
        emissiveIntensity: 0.35,
        metalness: 0.72,
        roughness: 0.16,
      });
      this.flameTowerMaterials.push(mat);

      // Tapered flame silhouette built from stacked curved segments
      const tower = new THREE.Group();
      tower.position.set(tc.x, 18, tc.z);
      tower.rotation.y = tc.rotY;
      grp.add(tower);

      const segs = 6;
      const segH = tc.h / segs;
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs;
        const f1 = (i + 1) / segs;
        const r0 = THREE.MathUtils.lerp(tc.rBot, tc.rTop, f0 ** 1.15);
        const r1 = THREE.MathUtils.lerp(tc.rBot, tc.rTop, f1 ** 1.15);
        const geo = new THREE.CylinderGeometry(r1, r0, segH + 1, 5);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(Math.sin(f0 * Math.PI) * 5.5, i * segH + segH / 2, 0);
        m.scale.set(1.25, 1, 0.7);
        m.castShadow = true;
        tower.add(m);
      }
    }
  }

  /**
   * İçərişəhər (Old City) fortress walls & Qız Qalası (Maiden Tower)
   */
  private buildMaidenTowerAndOldCity(): void {
    const icNode = this.nodes.get('icherisheher')!;
    const limestone = new THREE.MeshStandardMaterial({ color: 0xd8c39e, roughness: 0.9 });
    const grp = new THREE.Group();
    grp.position.set(icNode.x + 28, 0, icNode.z + 25);
    this.group.add(grp);

    // Maiden Tower (cylindrical drum + buttress fin)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 29, 20), limestone);
    drum.position.y = 14.5;
    drum.castShadow = true;
    grp.add(drum);

    const buttress = new THREE.Mesh(new THREE.BoxGeometry(5.5, 27, 11), limestone);
    buttress.position.set(8.5, 13.5, 0);
    grp.add(buttress);

    // Old City crenellated fortress wall segment
    const wall = new THREE.Mesh(new THREE.BoxGeometry(75, 9, 4), limestone);
    wall.position.set(-48, 4.5, -18);
    grp.add(wall);
  }

  /**
   * Heydar Aliyev Center — Zaha Hadid's signature fluid white undulating curves
   */
  private buildHeydarAliyevCenter(): void {
    const haNode = this.nodes.get('heydar_ave')!;
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.12 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.65 });
    const grp = new THREE.Group();
    grp.position.set(haNode.x - 42, 0, haNode.z - 52);
    this.group.add(grp);

    // Green landscaped lawn plaza
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.4, 80),
      new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.95 })
    );
    lawn.position.y = 0.2;
    grp.add(lawn);

    // Flowing wave arches
    const wave1 = new THREE.Mesh(new THREE.SphereGeometry(26, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteMat);
    wave1.scale.set(1.65, 0.85, 1.0);
    wave1.position.set(-14, 0.5, 0);
    grp.add(wave1);

    const wave2 = new THREE.Mesh(new THREE.SphereGeometry(22, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteMat);
    wave2.scale.set(1.4, 1.05, 0.95);
    wave2.position.set(20, 0.5, -4);
    grp.add(wave2);

    const facade = new THREE.Mesh(new THREE.BoxGeometry(58, 12, 2), glassMat);
    facade.position.set(2, 6, 18);
    grp.add(facade);
  }

  /**
   * Koroğlu Transport Interchange Hub & Baku Olympic Stadium silhouette
   */
  private buildKoroghluHubAndStadium(): void {
    const kNode = this.nodes.get('koroglu')!;
    const grp = new THREE.Group();
    grp.position.set(kNode.x, 0, kNode.z - 68);
    this.group.add(grp);

    // Koroğlu iconic glass pyramid metro station canopy
    const pyramid = new THREE.Mesh(
      new THREE.ConeGeometry(16, 18, 4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.2 })
    );
    pyramid.position.set(-22, 9, 25);
    grp.add(pyramid);

    // Baku Olympic Stadium bowl silhouette in background
    const stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(52, 46, 24, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x0284c7, emissiveIntensity: 0.18, side: THREE.DoubleSide })
    );
    stadium.position.set(45, 12, -35);
    grp.add(stadium);
  }

  /**
   * Baku Eye Ferris Wheel on Primorsky Bulvar
   */
  private buildBakuEyeAndBulvar(): void {
    const azNode = this.nodes.get('azneft')!;
    const grp = new THREE.Group();
    grp.position.set(azNode.x + 120, 0, azNode.z + 95);
    this.group.add(grp);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.25 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(28, 0.85, 10, 32), wheelMat);
    ring.position.y = 33;
    grp.add(ring);

    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 35, 8), wheelMat);
      leg.position.set(sx * 10, 17, 0);
      leg.rotation.z = sx * 0.28;
      grp.add(leg);
    }
  }

  /**
   * Full Interactive BakuBus Zığ Bus Depot (Parking, BYD EV Chargers, CNG Station, Bus Wash, Maintenance Bay)
   */
  private buildBakuBusDepot(): void {
    const dNode = this.nodes.get('depot_zig')!;
    const grp = new THREE.Group();
    grp.position.set(dNode.x, 0, dNode.z);
    this.group.add(grp);

    // Concrete depot apron yard
    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(150, 0.2, 115),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })
    );
    yard.position.set(22, 0.05, 8);
    yard.receiveShadow = true;
    grp.add(yard);

    // Main BakuBus Maintenance Hangar Garage
    const hangarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.2 });
    const hangarRed = new THREE.MeshStandardMaterial({ color: 0xc4122e, roughness: 0.4 });
    const hangar = new THREE.Mesh(new THREE.BoxGeometry(36, 11, 24), hangarMat);
    hangar.position.set(-18, 5.5, 42);
    hangar.castShadow = true;
    grp.add(hangar);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(36.4, 2.2, 24.4), hangarRed);
    fascia.position.set(-18, 10.2, 42);
    grp.add(fascia);

    // BYD EV High-Power Charging Canopy + 4 Charging Pillars (Green glowing LED!)
    const evCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 })
    );
    evCanopy.position.set(50, 6.2, -24);
    grp.add(evCanopy);

    for (let i = 0; i < 4; i++) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 2.6, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x10b981, emissiveIntensity: 0.35 })
      );
      pillar.position.set(40 + i * 6.5, 1.3, -24);
      grp.add(pillar);
    }

    // SOCAR CNG / Diesel Refueling Station Canopy
    const cngCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.5, 14),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    cngCanopy.position.set(50, 5.8, 18);
    grp.add(cngCanopy);

    // Automated Bus Wash Arch Tunnel + Animated Spray Group
    const washArch = new THREE.Mesh(
      new THREE.BoxGeometry(10, 6.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.15 })
    );
    washArch.position.set(18, 3.1, 34);
    grp.add(washArch);

    this.washSprayGroup = new THREE.Group();
    this.washSprayGroup.position.set(18, 2.5, 34);
    this.washSprayGroup.visible = false;
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 24; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), dropMat);
      drop.position.set(((i % 6) - 2.5) * 1.1, (i % 4) * 0.7, (Math.floor(i / 6) - 1.5) * 2.5);
      this.washSprayGroup.add(drop);
    }
    grp.add(this.washSprayGroup);

    // Colored ground beacon rings for each interactive depot bay
    const zoneColors: Record<DepotZone['id'], number> = {
      ev_charger: 0x10b981,
      fuel_cng: 0x0ea5e9,
      bus_wash: 0x38bdf8,
      maintenance: 0xf59e0b,
      parking: 0xc4122e,
    };
    for (const z of this.depotZones) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(z.radius - 0.8, z.radius, 28),
        new THREE.MeshBasicMaterial({ color: zoneColors[z.id], side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(z.x, 0.2, z.z);
      this.group.add(ring);
    }
  }

  private buildCityBuildingsAndTrees(quality: GraphicsQuality): void {
    const limestoneTex = this.createBuildingTexture('#e5d5b7', '#334155');
    const whiteCityTex = this.createBuildingTexture('#f1f5f9', '#1e3a5f');
    const modernGlassTex = this.createBuildingTexture('#1e293b', '#38bdf8');
    const sovietBlockTex = this.createBuildingTexture('#cbd5e1', '#475569');

    const mats = [
      new THREE.MeshStandardMaterial({ map: limestoneTex, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ map: whiteCityTex, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ map: modernGlassTex, roughness: 0.25, metalness: 0.5 }),
      new THREE.MeshStandardMaterial({ map: sovietBlockTex, roughness: 0.82 }),
    ];

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.85 });

    const buildingsPerNode = quality === 'mobile' ? 4 : quality === 'medium' ? 6 : 9;
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (const node of this.nodes.values()) {
      if (node.id === 'depot_zig' || node.id === 'bulvar') continue;
      for (let i = 0; i < buildingsPerNode; i++) {
        const ang = (i / buildingsPerNode) * Math.PI * 2 + rand() * 0.4;
        const dist = 36 + rand() * 75;
        const bx = node.x + Math.cos(ang) * dist;
        const bz = node.z + Math.sin(ang) * dist;

        // Avoid putting buildings inside the Caspian Sea or on roads
        if (bz > 380) continue;
        if (this.isPointOnAnyRoad(bx, bz, 19)) continue;

        const w = 14 + rand() * 18;
        const d = 14 + rand() * 18;
        const isWhiteCity = node.id === 'ag_seher';
        const isCenter = node.id === 'may28' || node.id === 'sahil' || node.id === 'nizami' || node.id === 'heydar_ave';
        const h = isCenter
          ? 24 + rand() * 52
          : isWhiteCity
            ? 18 + rand() * 22
            : 14 + rand() * 34;

        const matIdx = isWhiteCity ? 1 : isCenter ? (rand() > 0.45 ? 2 : 0) : Math.floor(rand() * mats.length);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[matIdx]);
        mesh.position.set(bx, h / 2, bz);
        mesh.castShadow = quality !== 'mobile';
        mesh.receiveShadow = true;
        this.group.add(mesh);
      }

      // Baku Mediterranean cypress & olive trees along avenues
      const treeCount = quality === 'mobile' ? 2 : 4;
      for (let t = 0; t < treeCount; t++) {
        const ang = rand() * Math.PI * 2;
        const dist = 22 + rand() * 34;
        const tx = node.x + Math.cos(ang) * dist;
        const tz = node.z + Math.sin(ang) * dist;
        if (this.isPointOnAnyRoad(tx, tz, 14) || tz > 390) continue;

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6), trunkMat);
        trunk.position.set(tx, 1.1, tz);
        this.group.add(trunk);

        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.2, 7), leafMat);
        crown.position.set(tx, 4.4, tz);
        this.group.add(crown);
      }
    }
  }

  private isPointOnAnyRoad(px: number, pz: number, clearance: number): boolean {
    for (const seg of this.roads) {
      const a = this.nodes.get(seg.from);
      const b = this.nodes.get(seg.to);
      if (!a || !b) continue;
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const len2 = vx * vx + vz * vz;
      if (len2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (pz - a.z) * vz) / len2));
      const cx = a.x + t * vx;
      const cz = a.z + t * vz;
      const dist = Math.hypot(px - cx, pz - cz);
      if (dist < seg.widthM / 2 + clearance) return true;
    }
    return false;
  }

  setRoadWetness(wetness: number): void {
    for (const m of this.roadMaterials) {
      m.roughness = THREE.MathUtils.lerp(0.8, 0.14, wetness);
      m.metalness = THREE.MathUtils.lerp(0.06, 0.38, wetness);
    }
  }

  setNightModeFactor(nightFactor: number): void {
    for (const bm of this.lampBulbs) {
      bm.emissiveIntensity = 0.08 + nightFactor * 1.9;
    }
    for (const pl of this.streetLampLights) {
      pl.intensity = nightFactor * 2.2;
    }
  }

  setBusWashActive(active: boolean): void {
    if (this.washSprayGroup) {
      this.washSprayGroup.visible = active;
    }
  }

  getActiveDepotZone(x: number, z: number): DepotZone | null {
    for (const zItem of this.depotZones) {
      if (Math.hypot(x - zItem.x, z - zItem.z) <= zItem.radius) {
        return zItem;
      }
    }
    return null;
  }

  update(dt: number, nightFactor: number): void {
    this.elapsedTime += dt;

    // Subtle Caspian Sea shimmering wave motion
    if (this.seaMesh) {
      this.seaMesh.position.y = -0.05 + Math.sin(this.elapsedTime * 1.4) * 0.06;
    }

    // Iconic Baku Flame Towers animated fire/Azerbaijan-flag LED facade at dusk & night!
    for (let i = 0; i < this.flameTowerMaterials.length; i++) {
      const m = this.flameTowerMaterials[i];
      const wave = 0.5 + 0.5 * Math.sin(this.elapsedTime * 2.1 + i * 1.7);
      const colorShift = (this.elapsedTime * 0.15 + i * 0.33) % 1;
      if (colorShift < 0.65) {
        m.emissive.setHSL(0.04 + wave * 0.05, 1.0, 0.45); // Flame orange-red
      } else if (colorShift < 0.82) {
        m.emissive.setHex(0x00b5e2); // Azerbaijan flag cyan
      } else {
        m.emissive.setHex(0x509e2f); // Azerbaijan flag green
      }
      m.emissiveIntensity = 0.18 + nightFactor * (0.95 + wave * 0.5);
    }

    // Update Traffic Lights (24s cycle: 10s green, 2s amber, 12s red)
    for (const tl of this.trafficLights) {
      const cycle = (this.elapsedTime + tl.phaseOffset) % 24;
      const isGreen = cycle < 10;
      const isAmber = cycle >= 10 && cycle < 12;
      const isRed = cycle >= 12;
      tl.nsGreen = isGreen;

      for (const m of tl.redMeshes) {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = isRed ? 2.0 : 0.05;
      }
      for (const m of tl.amberMeshes) {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = isAmber ? 2.0 : 0.05;
      }
      for (const m of tl.greenMeshes) {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = isGreen ? 2.0 : 0.05;
      }
    }

    // Animate bus wash water droplets
    if (this.washSprayGroup && this.washSprayGroup.visible) {
      this.washSprayGroup.rotation.y += dt * 4.5;
    }
  }
}
