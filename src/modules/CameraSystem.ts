import * as THREE from 'three';
import type { BusModelSpec, CameraMode } from '../types/simulator';

export const CAMERA_MODES_ORDER: CameraMode[] = [
  'exterior',
  'first_person',
  'cabin',
  'side',
  'rear',
  'saloon',
  'inspect',
  'free',
];

export const CAMERA_MODE_LABELS: Record<CameraMode, string> = {
  first_person: 'От первого лица (Водитель)',
  cabin: 'Кабина и приборы',
  exterior: 'Снаружи (Погоня)',
  side: 'Сбоку (Двери и борт)',
  rear: 'Сзади (Заднее табло)',
  saloon: 'Внутри салона (Пассажир)',
  free: 'Свободная камера',
  inspect: 'Осмотр автобуса (360°)',
};

export class CameraSystem {
  public readonly camera: THREE.PerspectiveCamera;
  private mode: CameraMode = 'exterior';
  private orbitYaw = 0.55;
  private orbitPitch = 0.28;
  private orbitDist = 14.5;
  private freePos = new THREE.Vector3(0, 12, -25);
  private freeYaw = 0;
  private freePitch = -0.25;
  private currentLookAt = new THREE.Vector3();
  private initialized = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.12, 2600);
  }

  getMode(): CameraMode {
    return this.mode;
  }

  setMode(mode: CameraMode, busPos?: THREE.Vector3, busHeading = 0): void {
    this.mode = mode;
    if (mode === 'free' && busPos) {
      this.freePos.set(
        busPos.x - Math.sin(busHeading) * 16,
        7.5,
        busPos.z - Math.cos(busHeading) * 16
      );
      this.freeYaw = busHeading;
      this.freePitch = -0.2;
    }
    if (mode === 'inspect') {
      this.orbitDist = 15.5;
      this.orbitPitch = 0.26;
    }
  }

  cycleMode(busPos?: THREE.Vector3, busHeading = 0): CameraMode {
    const idx = CAMERA_MODES_ORDER.indexOf(this.mode);
    const next = CAMERA_MODES_ORDER[(idx + 1) % CAMERA_MODES_ORDER.length];
    this.setMode(next, busPos, busHeading);
    return next;
  }

  handlePointerDrag(dx: number, dy: number): void {
    if (this.mode === 'inspect' || this.mode === 'exterior') {
      this.orbitYaw -= dx * 0.0065;
      this.orbitPitch = Math.max(0.06, Math.min(1.2, this.orbitPitch + dy * 0.005));
    } else if (this.mode === 'free') {
      this.freeYaw -= dx * 0.005;
      this.freePitch = Math.max(-1.2, Math.min(1.2, this.freePitch - dy * 0.005));
    }
  }

  handleZoom(deltaY: number): void {
    if (this.mode === 'inspect' || this.mode === 'exterior') {
      this.orbitDist = Math.max(6.5, Math.min(34, this.orbitDist + deltaY * 0.012));
    }
  }

  resize(width: number, height: number): void {
    this.camera.aspect = Math.max(0.3, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  isInteriorView(): boolean {
    return this.mode === 'first_person' || this.mode === 'cabin' || this.mode === 'saloon';
  }

  update(
    dt: number,
    busRoot: THREE.Group,
    busHeading: number,
    spec: BusModelSpec,
    freeInput?: { forward: number; strafe: number; up: number }
  ): void {
    const g = spec.geometry;
    const frontLen = g.articulated ? (g.frontSectionLengthM ?? 10.5) : g.lengthM;
    const halfW = g.widthM / 2;
    const driverX = halfW - 0.56;
    const driverZ = frontLen / 2 - 1.3;
    const eyeY = g.floorHeightM + 1.56;

    const toWorld = (lx: number, ly: number, lz: number): THREE.Vector3 => {
      const v = new THREE.Vector3(lx, ly, lz);
      busRoot.localToWorld(v);
      return v;
    };

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (this.mode === 'free') {
      const speed = 28 * dt;
      if (freeInput) {
        this.freePos.x += (Math.sin(this.freeYaw) * freeInput.forward + Math.cos(this.freeYaw) * freeInput.strafe) * speed;
        this.freePos.z += (Math.cos(this.freeYaw) * freeInput.forward - Math.sin(this.freeYaw) * freeInput.strafe) * speed;
        this.freePos.y = Math.max(1.2, this.freePos.y + freeInput.up * speed);
      }
      desiredPos.copy(this.freePos);
      desiredLook.set(
        this.freePos.x + Math.sin(this.freeYaw) * Math.cos(this.freePitch) * 15,
        this.freePos.y + Math.sin(this.freePitch) * 15,
        this.freePos.z + Math.cos(this.freeYaw) * Math.cos(this.freePitch) * 15
      );
    } else if (this.mode === 'first_person') {
      desiredPos.copy(toWorld(driverX, eyeY, driverZ - 0.12));
      desiredLook.copy(toWorld(driverX * 0.6, eyeY - 0.12, driverZ + 18));
    } else if (this.mode === 'cabin') {
      desiredPos.copy(toWorld(driverX - 0.12, eyeY - 0.18, driverZ - 0.45));
      desiredLook.copy(toWorld(driverX - 0.05, g.floorHeightM + 0.96, driverZ + 0.95));
    } else if (this.mode === 'saloon') {
      // Inside passenger saloon facing forward towards interior info display & 3D BakuCard validator!
      desiredPos.copy(toWorld(0, g.floorHeightM + 1.55, -frontLen * 0.25));
      desiredLook.copy(toWorld(-0.25, g.floorHeightM + 1.48, frontLen * 0.45));
    } else if (this.mode === 'side') {
      // Right curb side view showing all doors & boarding passengers!
      desiredPos.copy(toWorld(-halfW - 7.8, 2.6, 0.8));
      desiredLook.copy(toWorld(0, 1.85, 0.4));
    } else if (this.mode === 'rear') {
      const rearDist = g.articulated ? -19.5 : -frontLen / 2 - 7.5;
      desiredPos.copy(toWorld(0, 3.6, rearDist));
      desiredLook.copy(toWorld(0, 2.0, 0));
    } else if (this.mode === 'inspect') {
      this.orbitYaw += dt * 0.22;
      const cx = busRoot.position.x;
      const cz = busRoot.position.z;
      const dist = g.articulated ? this.orbitDist + 3.5 : this.orbitDist;
      desiredPos.set(
        cx + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * dist,
        1.8 + Math.sin(this.orbitPitch) * dist,
        cz + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * dist
      );
      desiredLook.set(cx, 1.85, cz);
    } else {
      // Exterior Chase Camera behind bus
      const chaseDist = g.articulated ? 21.5 : Math.max(11.5, frontLen * 1.15);
      const yaw = busHeading + Math.PI;
      desiredPos.set(
        busRoot.position.x + Math.sin(yaw) * chaseDist,
        4.6,
        busRoot.position.z + Math.cos(yaw) * chaseDist
      );
      desiredLook.set(
        busRoot.position.x + Math.sin(busHeading) * 6,
        2.1,
        busRoot.position.z + Math.cos(busHeading) * 6
      );
    }

    const lerpRate = this.isInteriorView() ? 18 : 7.5;
    const t = this.initialized ? Math.min(1, dt * lerpRate) : 1;
    this.camera.position.lerp(desiredPos, t);
    this.currentLookAt.lerp(desiredLook, t);
    this.camera.lookAt(this.currentLookAt);
    this.initialized = true;
  }
}
