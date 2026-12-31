import * as THREE from 'three';
import type { BusStop, RouteSpec } from '../types/simulator';
import type { BakuMapSystem } from './BakuMapSystem';

export const BAKU_REAL_ROUTES: RouteSpec[] = [
  {
    id: 'route_5',
    number: '5',
    nameAz: 'N. Nərimanov m/st — 28 May — Azneft — 20-ci Sahə',
    nameEn: 'N. Narimanov Metro — 28 May — Azneft — 20th Area',
    originAz: 'N. Nərimanov m/st',
    terminusAz: '20-ci Sahə (Bayıl)',
    originEn: 'N. Narimanov Metro',
    terminusEn: '20th Area (Bayil)',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 5,
    operatingHours: '06:00 – 00:00',
    confirmedModels: ['byd_k9ud_b12e01', 'bmc_procity_12_cng', 'iveco_urbanway_12_cng'],
    stopIds: ['narimanov', 'heydar_ave', 'may28', 'sahil', 'bulvar', 'azneft', 'bayil'],
    color: '#ef4444',
  },
  {
    id: 'route_1',
    number: '1',
    nameAz: '28 May m/st — Heydər Əliyev pr. — Koroğlu — Neftçilər',
    nameEn: '28 May Metro — Heydar Aliyev Ave — Koroghlu — Neftchilar',
    originAz: '28 May m/st',
    terminusAz: 'Neftçilər m/st',
    originEn: '28 May Metro',
    terminusEn: 'Neftchilar Metro',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 4,
    operatingHours: '06:00 – 00:00',
    confirmedModels: ['bmc_procity_12_cng', 'bmc_procity_18_cng', 'byd_k9ud_b12e01', 'iveco_urbanway_18_cng'],
    stopIds: ['may28', 'heydar_ave', 'koroglu', 'neftchiler'],
    color: '#f97316',
  },
  {
    id: 'route_2',
    number: '2',
    nameAz: 'Dərnəgül — Gənclik — 28 May — Nizami — Avtovağzal',
    nameEn: 'Darnagul — Ganjlik — 28 May — Nizami — Bus Terminal',
    originAz: 'Dərnəgül',
    terminusAz: 'Beynəlxalq Avtovağzal',
    originEn: 'Darnagul',
    terminusEn: 'Intl Bus Terminal',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 6,
    operatingHours: '06:00 – 23:45',
    confirmedModels: ['bmc_procity_18_cng', 'bmc_procity_12_cng', 'byd_k9ud_b12e01'],
    stopIds: ['darnagul', 'ganclik', 'may28', 'nizami', 'yasamal', 'avtovagzal'],
    color: '#3b82f6',
  },
  {
    id: 'route_6',
    number: '6',
    nameAz: 'Azadlıq m/st — Gənclik — Nizami — İçərişəhər — Azneft',
    nameEn: 'Azadlig Metro — Ganjlik — Nizami — Old City — Azneft',
    originAz: 'Azadlıq m/st',
    terminusAz: 'Azneft / İçərişəhər',
    originEn: 'Azadlig Metro',
    terminusEn: 'Azneft / Old City',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 7,
    operatingHours: '06:15 – 23:30',
    confirmedModels: ['bmc_neocity_9_cng', 'bmc_procity_12_cng', 'iveco_urbanway_12_cng'],
    stopIds: ['darnagul', 'ganclik', 'nizami', 'icherisheher', 'azneft'],
    color: '#10b981',
  },
  {
    id: 'route_7a',
    number: '7A',
    nameAz: 'Həzi Aslanov — Əhmədli — Ağ Şəhər — 28 May — Avtovağzal',
    nameEn: 'Hazi Aslanov — Ahmadli — White City — 28 May — Bus Terminal',
    originAz: 'Həzi Aslanov m/st',
    terminusAz: 'Beynəlxalq Avtovağzal',
    originEn: 'Hazi Aslanov Metro',
    terminusEn: 'Intl Bus Terminal',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 6,
    operatingHours: '06:00 – 23:45',
    confirmedModels: ['bmc_procity_12_cng', 'bmc_procity_18_cng'],
    stopIds: ['hezi_aslanov', 'ahmedli', 'ag_seher', 'may28', 'nizami', 'yasamal', 'avtovagzal'],
    color: '#eab308',
  },
  {
    id: 'route_13',
    number: '13',
    nameAz: 'Koroğlu NMM — Nərimanov — Gənclik — Avtovağzal',
    nameEn: 'Koroghlu Hub — Narimanov — Ganjlik — Bus Terminal',
    originAz: 'Koroğlu NMM',
    terminusAz: 'Beynəlxalq Avtovağzal',
    originEn: 'Koroghlu Hub',
    terminusEn: 'Intl Bus Terminal',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 6,
    operatingHours: '06:00 – 23:45',
    confirmedModels: ['bmc_procity_12_cng', 'iveco_urbanway_12_cng'],
    stopIds: ['koroglu', 'narimanov', 'ganclik', 'avtovagzal'],
    color: '#8b5cf6',
  },
  {
    id: 'route_14',
    number: '14',
    nameAz: '28 May NMM — Nizami — Yasamal — 20 Yanvar',
    nameEn: '28 May Hub — Nizami — Yasamal — 20 January',
    originAz: '28 May NMM',
    terminusAz: '20 Yanvar / Avtovağzal',
    originEn: '28 May Hub',
    terminusEn: '20 January / Terminal',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 5,
    operatingHours: '06:00 – 00:00',
    confirmedModels: ['iveco_urbanway_12_cng', 'isuzu_citibus', 'bmc_procity_12_cng'],
    stopIds: ['may28', 'nizami', 'yasamal', 'avtovagzal'],
    color: '#ec4899',
  },
  {
    id: 'route_21',
    number: '21',
    nameAz: '28 May — Ağ Şəhər — Əhmədli — Həzi Aslanov',
    nameEn: '28 May — White City — Ahmadli — Hazi Aslanov',
    originAz: '28 May m/st',
    terminusAz: 'Həzi Aslanov m/st',
    originEn: '28 May Metro',
    terminusEn: 'Hazi Aslanov Metro',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 6,
    operatingHours: '06:00 – 00:00',
    confirmedModels: ['iveco_crealis_12_cng', 'bmc_procity_12_cng', 'yutong_zk6126'],
    stopIds: ['may28', 'ag_seher', 'ahmedli', 'hezi_aslanov'],
    color: '#06b6d4',
  },
  {
    id: 'route_65',
    number: '65',
    nameAz: 'İçərişəhər — Azneft — Alov Qüllələri — Badamdar — Yasamal',
    nameEn: 'Old City — Azneft — Flame Towers — Badamdar — Yasamal',
    originAz: 'İçərişəhər / Filarmoniya',
    terminusAz: 'Badamdar — Yasamal',
    originEn: 'Old City / Philharmonia',
    terminusEn: 'Badamdar — Yasamal',
    carrier: 'Xaliq Faiqoğlu MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 5,
    operatingHours: '06:00 – 23:30',
    confirmedModels: ['isuzu_citiport_12', 'otokar_kent_c_12_cng', 'daewoo_bs090_new'],
    stopIds: ['icherisheher', 'azneft', 'flametowers', 'badamdar', 'yasamal'],
    color: '#0284c7',
  },
  {
    id: 'route_88',
    number: '88',
    nameAz: 'Dərnəgül — Gənclik — 28 May — Sahil — Bulvar — 20-ci Sahə',
    nameEn: 'Darnagul — Ganjlik — 28 May — Sahil — Boulevard — 20th Area',
    originAz: 'Dərnəgül',
    terminusAz: '20-ci Sahə dairəsi',
    originEn: 'Darnagul',
    terminusEn: '20th Area Circle',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 7,
    operatingHours: '06:00 – 23:45',
    confirmedModels: ['bmc_procity_12_cng', 'daewoo_bc212ma', 'otoyol_m29'],
    stopIds: ['darnagul', 'ganclik', 'may28', 'sahil', 'bulvar', 'azneft', 'bayil'],
    color: '#14b8a6',
  },
  {
    id: 'route_40',
    number: '40',
    nameAz: 'Bakıxanov (Razin) — Neftçilər — Koroğlu NMM',
    nameEn: 'Bakikhanov — Neftchilar Metro — Koroghlu Hub',
    originAz: 'Bakıxanov qəs.',
    terminusAz: 'Koroğlu NMM',
    originEn: 'Bakikhanov',
    terminusEn: 'Koroghlu Hub',
    carrier: 'Çinar Trans MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 6,
    operatingHours: '06:00 – 23:30',
    confirmedModels: ['king_long_xmq6106g', 'daewoo_bs090_royal_busan'],
    stopIds: ['bakikhanov', 'neftchiler', 'koroglu'],
    color: '#e11d48',
  },
  {
    id: 'route_m5',
    number: 'M5',
    nameAz: 'Gənclik m/st — Nizami — Yasamal — 20 Yanvar (EV BYD)',
    nameEn: 'Ganjlik Metro — Nizami — Yasamal — 20 January (EV BYD)',
    originAz: 'Gənclik m/st',
    terminusAz: '20 Yanvar m/st',
    originEn: 'Ganjlik Metro',
    terminusEn: '20 January Metro',
    carrier: 'BakuBus MMC',
    category: 'city',
    fareAzn: 0.6,
    headwayMin: 5,
    operatingHours: '06:00 – 00:00',
    confirmedModels: ['byd_b12', 'byd_k9ud_b12e01', 'man_lions_city_e'],
    stopIds: ['ganclik', 'nizami', 'yasamal', 'avtovagzal'],
    color: '#10b981',
  },
  {
    id: 'route_125',
    number: '125',
    nameAz: '28 May — Sahil — Azneft — Bayıl — Badamdar (Şəhərətrafı)',
    nameEn: '28 May — Sahil — Azneft — Bayil — Badamdar (Suburban)',
    originAz: '28 May m/st',
    terminusAz: 'Bayıl / Badamdar',
    originEn: '28 May Metro',
    terminusEn: 'Bayil / Badamdar',
    carrier: 'BakuBus MMC',
    category: 'suburban',
    fareAzn: 0.7,
    headwayMin: 8,
    operatingHours: '06:00 – 23:00',
    confirmedModels: ['bmc_procity_12_cng', 'irisbus_crossway', 'mercedes_sprinter', 'isuzu_ecobus'],
    stopIds: ['may28', 'sahil', 'azneft', 'bayil', 'flametowers', 'badamdar'],
    color: '#a855f7',
  },
  {
    id: 'route_h1',
    number: 'H1',
    nameAz: '28 May NMM — Koroğlu NMM — Heydər Əliyev Hava Limanı (Aero Express)',
    nameEn: '28 May Hub — Koroghlu Hub — Heydar Aliyev Intl Airport',
    originAz: '28 May NMM',
    terminusAz: 'Hava Limanı T1/T2',
    originEn: '28 May Hub',
    terminusEn: 'Airport Terminal 1/2',
    carrier: 'BakuBus MMC',
    category: 'intercity',
    fareAzn: 1.3,
    headwayMin: 15,
    operatingHours: '24/7 (00:00 – 24:00)',
    confirmedModels: ['neoplan_cityliner', 'yutong_c12', 'mercedes_travego'],
    stopIds: ['may28', 'heydar_ave', 'koroglu', 'airport_h1'],
    color: '#f59e0b',
  },
];

export class RouteSystem {
  private map: BakuMapSystem;
  private activeRoute: RouteSpec;
  private direction: 'outbound' | 'return' = 'outbound';
  private activeStopIndex = 0;
  public readonly guidanceGroup = new THREE.Group();
  private beaconMesh: THREE.Mesh;
  private routeLineMesh: THREE.Line | null = null;
  private pulseTime = 0;

  constructor(map: BakuMapSystem, initialRouteId = 'route_5') {
    this.map = map;
    this.activeRoute = this.getById(initialRouteId);

    // 3D Floating Next-Stop Guidance Ring Beacon
    const beaconGeo = new THREE.CylinderGeometry(3.4, 3.4, 7.5, 24, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    });
    this.beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    this.beaconMesh.position.y = 3.75;
    this.guidanceGroup.add(this.beaconMesh);

    this.rebuildRouteVisuals();
  }

  getAll(): RouteSpec[] {
    return BAKU_REAL_ROUTES;
  }

  getById(id: string): RouteSpec {
    return BAKU_REAL_ROUTES.find((r) => r.id === id) ?? BAKU_REAL_ROUTES[0];
  }

  getActiveRoute(): RouteSpec {
    return this.activeRoute;
  }

  getDirection(): 'outbound' | 'return' {
    return this.direction;
  }

  setRoute(routeId: string, direction: 'outbound' | 'return' = 'outbound'): RouteSpec {
    this.activeRoute = this.getById(routeId);
    this.direction = direction;
    this.activeStopIndex = 0;
    this.rebuildRouteVisuals();
    return this.activeRoute;
  }

  toggleDirection(): 'outbound' | 'return' {
    this.direction = this.direction === 'outbound' ? 'return' : 'outbound';
    this.activeStopIndex = 0;
    this.rebuildRouteVisuals();
    return this.direction;
  }

  getOrderedStops(): BusStop[] {
    const ids =
      this.direction === 'outbound'
        ? this.activeRoute.stopIds
        : [...this.activeRoute.stopIds].reverse();
    return ids
      .map((id) => this.map.getStopById(id))
      .filter((s): s is BusStop => Boolean(s));
  }

  getCurrentStop(): BusStop | null {
    const stops = this.getOrderedStops();
    return stops[this.activeStopIndex] ?? null;
  }

  getNextStop(): BusStop | null {
    const stops = this.getOrderedStops();
    return stops[(this.activeStopIndex + 1) % Math.max(1, stops.length)] ?? null;
  }

  getActiveStopIndex(): number {
    return this.activeStopIndex;
  }

  advanceStop(): { completedRoute: boolean; nextStop: BusStop | null } {
    const stops = this.getOrderedStops();
    if (this.activeStopIndex + 1 >= stops.length) {
      this.toggleDirection();
      return { completedRoute: true, nextStop: this.getCurrentStop() };
    }
    this.activeStopIndex++;
    this.updateBeaconPosition();
    return { completedRoute: false, nextStop: this.getCurrentStop() };
  }

  getDistanceToTargetStop(busX: number, busZ: number): number {
    const stop = this.getCurrentStop();
    if (!stop) return 9999;
    return Math.hypot(stop.x - busX, stop.z - busZ);
  }

  getSpawnTransform(): { x: number; z: number; heading: number } {
    const stops = this.getOrderedStops();
    const first = stops[0];
    const second = stops[1];
    if (!first) return { x: 0, z: 0, heading: 0 };
    const heading = second ? Math.atan2(second.x - first.x, second.z - first.z) : first.heading;
    // Start slightly on road beside first stop
    return {
      x: first.x + Math.cos(heading) * 4.2,
      z: first.z - Math.sin(heading) * 4.2,
      heading,
    };
  }

  private rebuildRouteVisuals(): void {
    if (this.routeLineMesh) {
      this.guidanceGroup.remove(this.routeLineMesh);
      this.routeLineMesh.geometry.dispose();
      (this.routeLineMesh.material as THREE.Material).dispose();
      this.routeLineMesh = null;
    }

    const stops = this.getOrderedStops();
    if (stops.length >= 2) {
      const points = stops.map((s) => {
        const node = this.map.nodes.get(s.id);
        return new THREE.Vector3(node?.x ?? s.x, 0.35, node?.z ?? s.z);
      });
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(this.activeRoute.color) });
      this.routeLineMesh = new THREE.Line(geo, mat);
      this.guidanceGroup.add(this.routeLineMesh);
    }

    this.updateBeaconPosition();
  }

  private updateBeaconPosition(): void {
    const stop = this.getCurrentStop();
    if (stop) {
      this.beaconMesh.position.set(stop.x, 3.75, stop.z);
      this.beaconMesh.visible = true;
    } else {
      this.beaconMesh.visible = false;
    }
  }

  update(dt: number): void {
    this.pulseTime += dt;
    const s = 1 + Math.sin(this.pulseTime * 3.5) * 0.1;
    this.beaconMesh.scale.set(s, 1, s);
  }
}
