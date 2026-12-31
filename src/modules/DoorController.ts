import type {
  DoorMechanism,
  DoorRuntimeState,
  DoorSide,
  DoorSpec,
  DoorSystemConfig,
} from '../types/simulator';

export interface DoorSoundCallbacks {
  onDoorActuate?: (doorId: number, opening: boolean, mechanism: DoorMechanism) => void;
  onAirConsume?: (barDrop: number) => void;
  onObstacleAlert?: (doorId: number) => void;
}

export class DoorController {
  private config: DoorSystemConfig;
  private doorSpecs: DoorSpec[] = [];
  private states: DoorRuntimeState[] = [];
  private callbacks: DoorSoundCallbacks;

  constructor(specs: DoorSpec[], callbacks: DoorSoundCallbacks = {}) {
    this.callbacks = callbacks;
    this.config = {
      side: 'right',
      mechanism: specs[0]?.defaultMechanism ?? 'inward_gliding',
      openSpeed: 1.0,
      autoCloseDelaySec: 6.0,
      autoMode: false,
      interlockEnabled: true,
      entryLightsEnabled: true,
    };
    this.loadSpecs(specs);
  }

  loadSpecs(specs: DoorSpec[], preserveMechanism = false): void {
    this.doorSpecs = specs.map((s) => ({ ...s }));
    if (!preserveMechanism && specs[0]) {
      this.config.mechanism = specs[0].defaultMechanism;
    }
    this.states = this.doorSpecs.map((spec) => ({
      id: spec.id,
      label: spec.label,
      openAmount: 0,
      targetOpen: false,
      obstacleDetected: false,
      autoCloseTimer: 0,
      allowBoarding: spec.allowBoarding,
      allowAlighting: spec.allowAlighting,
    }));
  }

  getConfig(): DoorSystemConfig {
    return { ...this.config };
  }

  setConfig(patch: Partial<DoorSystemConfig>): DoorSystemConfig {
    this.config = {
      ...this.config,
      ...patch,
      openSpeed: Math.max(0.4, Math.min(2.5, patch.openSpeed ?? this.config.openSpeed)),
      autoCloseDelaySec: Math.max(2, Math.min(20, patch.autoCloseDelaySec ?? this.config.autoCloseDelaySec)),
    };
    return this.getConfig();
  }

  setSide(side: DoorSide): void {
    this.config.side = side;
  }

  setMechanism(mechanism: DoorMechanism): void {
    this.config.mechanism = mechanism;
  }

  getStates(): DoorRuntimeState[] {
    return this.states.map((s) => ({ ...s }));
  }

  getSpecs(): DoorSpec[] {
    return this.doorSpecs;
  }

  openDoor(doorId: number, currentSpeedKmh = 0): boolean {
    if (Math.abs(currentSpeedKmh) > 5) return false;
    const state = this.states.find((s) => s.id === doorId);
    if (!state) return false;
    if (!state.targetOpen) {
      state.targetOpen = true;
      state.autoCloseTimer = this.config.autoCloseDelaySec;
      this.callbacks.onDoorActuate?.(doorId, true, this.config.mechanism);
      this.callbacks.onAirConsume?.(0.22);
    }
    return true;
  }

  closeDoor(doorId: number): boolean {
    const state = this.states.find((s) => s.id === doorId);
    if (!state) return false;
    if (state.obstacleDetected) {
      state.targetOpen = true;
      this.callbacks.onObstacleAlert?.(doorId);
      return false;
    }
    if (state.targetOpen) {
      state.targetOpen = false;
      this.callbacks.onDoorActuate?.(doorId, false, this.config.mechanism);
      this.callbacks.onAirConsume?.(0.18);
    }
    return true;
  }

  toggleDoor(doorId: number, currentSpeedKmh = 0): boolean {
    const state = this.states.find((s) => s.id === doorId);
    if (!state) return false;
    return state.targetOpen ? this.closeDoor(doorId) : this.openDoor(doorId, currentSpeedKmh);
  }

  openAll(currentSpeedKmh = 0): boolean {
    if (Math.abs(currentSpeedKmh) > 5) return false;
    let changed = false;
    for (const s of this.states) {
      if (this.openDoor(s.id, currentSpeedKmh)) changed = true;
    }
    return changed;
  }

  closeAll(): boolean {
    let allClosed = true;
    for (const s of this.states) {
      if (!this.closeDoor(s.id)) allClosed = false;
    }
    return allClosed;
  }

  setObstacle(doorId: number, blocked: boolean): void {
    const state = this.states.find((s) => s.id === doorId);
    if (!state) return;
    state.obstacleDetected = blocked;
    if (blocked && !state.targetOpen && state.openAmount > 0.08) {
      // Safety anti-pinch reopen!
      state.targetOpen = true;
      state.autoCloseTimer = this.config.autoCloseDelaySec;
      this.callbacks.onObstacleAlert?.(doorId);
    }
  }

  /**
   * Called in Auto Mode when bus stops at a bus stop
   */
  handleBusStopArrival(currentSpeedKmh: number): void {
    if (this.config.autoMode && Math.abs(currentSpeedKmh) < 1.2 && !this.isAnyDoorOpen()) {
      this.openAll(currentSpeedKmh);
    }
  }

  isAnyDoorOpen(): boolean {
    return this.states.some((s) => s.openAmount > 0.03 || s.targetOpen);
  }

  isBoardingDoorOpen(): boolean {
    return this.states.some((s) => s.allowBoarding && s.openAmount > 0.65);
  }

  isAlightingDoorOpen(): boolean {
    return this.states.some((s) => (s.allowAlighting || s.allowBoarding) && s.openAmount > 0.65);
  }

  getOpenDoorIds(): number[] {
    return this.states.filter((s) => s.openAmount > 0.65).map((s) => s.id);
  }

  isInterlockBlockingMovement(): boolean {
    return this.config.interlockEnabled && this.isAnyDoorOpen();
  }

  update(dt: number): void {
    const rate = 0.85 * this.config.openSpeed;
    for (const state of this.states) {
      if (state.targetOpen) {
        state.openAmount = Math.min(1, state.openAmount + dt * rate);
        if (this.config.autoMode && state.openAmount >= 0.99) {
          if (state.obstacleDetected) {
            state.autoCloseTimer = Math.max(state.autoCloseTimer, 2.0);
          } else {
            state.autoCloseTimer -= dt;
            if (state.autoCloseTimer <= 0) {
              this.closeDoor(state.id);
            }
          }
        }
      } else {
        if (state.obstacleDetected) {
          state.targetOpen = true;
          this.callbacks.onObstacleAlert?.(state.id);
        } else {
          state.openAmount = Math.max(0, state.openAmount - dt * rate);
        }
      }
    }
  }
}
