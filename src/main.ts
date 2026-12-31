import * as THREE from 'three';
import './styles/main.css';
import type {
  BusModelSpec,
  CameraMode,
  DashboardTelemetry,
  DoorSystemConfig,
  GameMode,
  GraphicsQuality,
  InteriorConfig,
  TimeOfDayPreset,
  VehicleIdentity,
  WeatherType,
} from './types/simulator';
import { BakuCardSystem } from './modules/BakuCardSystem';
import { BakuMapSystem } from './modules/BakuMapSystem';
import { BusDatabase } from './modules/BusDatabase';
import { CAMERA_MODE_LABELS, CameraSystem } from './modules/CameraSystem';
import { DashboardSystem } from './modules/DashboardSystem';
import { DepotSystem } from './modules/DepotSystem';
import { DestinationDisplaySystem } from './modules/DestinationDisplaySystem';
import { DoorController } from './modules/DoorController';
import { GameModeSystem } from './modules/GameModeSystem';
import { LiverySystem } from './modules/LiverySystem';
import { MP3PlayerSystem } from './modules/MP3PlayerSystem';
import { PassengerSystem } from './modules/PassengerSystem';
import { PhysicsSystem } from './modules/PhysicsSystem';
import { RouteSystem } from './modules/RouteSystem';
import { SaveSystem, type SimulatorSavePayload } from './modules/SaveSystem';
import { SoundSystem } from './modules/SoundSystem';
import { TrafficAISystem } from './modules/TrafficAISystem';
import { VehicleIdentitySystem } from './modules/VehicleIdentitySystem';
import { type BuiltBusRig, VehicleModelSystem } from './modules/VehicleModelSystem';
import { WeatherSystem } from './modules/WeatherSystem';
import { HubModalController } from './ui/HubModalController';
import { MinimapRenderer } from './ui/MinimapRenderer';

class BakuBusSimulatorApp {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;

  private busDb = new BusDatabase();
  private liverySystem = new LiverySystem();
  private vehicleModelSystem = new VehicleModelSystem(this.liverySystem);
  private saveSystem = new SaveSystem();
  private gameModeSystem = new GameModeSystem();

  private currentModel: BusModelSpec;
  private identitySystem: VehicleIdentitySystem;
  private displaySystem: DestinationDisplaySystem;
  private doorController: DoorController;
  private bakuCardSystem: BakuCardSystem;
  private mp3System = new MP3PlayerSystem();
  private dashboardSystem: DashboardSystem;
  private physicsSystem: PhysicsSystem;
  private mapSystem: BakuMapSystem;
  private routeSystem: RouteSystem;
  private passengerSystem: PassengerSystem;
  private trafficSystem: TrafficAISystem;
  private weatherSystem: WeatherSystem;
  private soundSystem: SoundSystem;
  private cameraSystem: CameraSystem;
  private depotSystem: DepotSystem;
  private minimapRenderer: MinimapRenderer;
  private hubController: HubModalController;

  private busRig!: BuiltBusRig;
  private interiorConfig: InteriorConfig = {
    seatColor: '#0369a1',
    handrailColor: '#eab308',
    cabinLightIntensity: 0.85,
    cabinLightColor: '#fff7e6',
    headlightTint: 'cool_led',
    ambientStripEnabled: true,
  };

  private graphicsQuality: GraphicsQuality = this.detectInitialQuality();
  private touchOverride: 'auto' | 'on' | 'off' = 'auto';
  private soundVolume = 0.65;

  // Live driving switch states
  private keys = new Set<string>();
  private touchState = { gas: false, brake: false, left: false, right: false };
  private touchWheelActive = false;
  private touchWheelSteer = 0; // -1 (right) .. +1 (left)
  private touchWheelPointerId: number | null = null;
  private touchWheelCenterX = 0;
  private touchWheelCenterY = 0;
  private touchWheelLastAngle = 0;
  private leftBlinker = false;
  private rightBlinker = false;
  private hazardLights = false;
  private headlights = false;
  private highBeam = false;
  private cabinLights = true;
  private wipersActive = false;
  private handbrake = false;
  private kneeling = false;

  private blinkerPhase = 0;
  private wiperPhase = 0;
  private announcementTimer = 0;
  private lastStopIdAnnounced = '';
  private lastStopCompletedId = '';
  private lastFrameTs = performance.now();
  private hudUpdateAccum = 0;
  private pointerDragging = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor() {
    this.canvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.applyRendererQuality();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();

    // Load saved state if available
    const saved = this.saveSystem.loadAll();
    if (saved?.settings) {
      this.graphicsQuality = saved.settings.graphicsQuality ?? this.graphicsQuality;
      this.touchOverride = saved.settings.touchControlsOverride ?? 'auto';
      this.soundVolume = saved.settings.soundVolume ?? 0.65;
    }

    this.currentModel = this.busDb.getById(saved?.activeModelId ?? 'byd_k9ud_b12e01');
    this.identitySystem = new VehicleIdentitySystem(this.currentModel);
    if (saved?.identity) this.identitySystem.setIdentity(saved.identity);
    if (saved?.interior) this.interiorConfig = { ...this.interiorConfig, ...saved.interior };
    if (saved?.career) this.gameModeSystem.importCareer(saved.career);

    // Build real Baku 3D city & route network
    this.mapSystem = new BakuMapSystem(this.graphicsQuality);
    this.scene.add(this.mapSystem.group);

    this.routeSystem = new RouteSystem(this.mapSystem, saved?.activeRouteId ?? this.currentModel.defaultRouteId);
    this.scene.add(this.routeSystem.guidanceGroup);

    this.depotSystem = new DepotSystem(this.mapSystem);
    this.weatherSystem = new WeatherSystem(this.scene, this.graphicsQuality);
    this.cameraSystem = new CameraSystem(window.innerWidth / Math.max(1, window.innerHeight));

    this.soundSystem = new SoundSystem((textAz) => this.showBanner(textAz, 4.2));
    this.soundSystem.setVolume(this.soundVolume);

    this.displaySystem = new DestinationDisplaySystem(this.routeSystem.getActiveRoute());
    if (saved?.display) this.displaySystem.setConfig(saved.display);

    const spawn = this.routeSystem.getSpawnTransform();
    this.physicsSystem = new PhysicsSystem(this.currentModel, spawn.x, spawn.z, spawn.heading);

    this.doorController = new DoorController(this.currentModel.geometry.doors, {
      onDoorActuate: (_id, opening, mech) => this.soundSystem.playDoorActuation(opening, mech),
      onAirConsume: (barDrop) => this.physicsSystem.consumeAir(barDrop),
      onObstacleAlert: (id) => this.showBanner(`⚠ Препятствие в проёме двери ${id}! Дверь открыта обратно.`, 2.8),
    });
    if (saved?.doors) this.doorController.setConfig(saved.doors);

    this.bakuCardSystem = new BakuCardSystem({
      onBeep: (ok) => this.soundSystem.playBakuCardBeep(ok),
      onFareCollected: (amt) => this.gameModeSystem.recordFareCollected(amt),
    });
    this.bakuCardSystem.setCurrentFare(this.routeSystem.getActiveRoute().fareAzn);
    if (saved?.bakuCard) this.bakuCardSystem.importState(saved.bakuCard);

    if (saved?.mp3) this.mp3System.importSettings(saved.mp3);

    this.dashboardSystem = new DashboardSystem(this.currentModel);

    this.passengerSystem = new PassengerSystem(this.mapSystem.stops);
    this.scene.add(this.passengerSystem.worldGroup);

    this.trafficSystem = new TrafficAISystem(this.mapSystem, this.graphicsQuality);
    this.scene.add(this.trafficSystem.group);

    this.minimapRenderer = new MinimapRenderer(
      document.getElementById('minimap-canvas') as HTMLCanvasElement,
      this.mapSystem
    );

    // Build initial 3D player bus
    this.rebuildBusMesh();

    // Initialize Hub Modal Controller with full simulator bridge
    this.hubController = new HubModalController({
      busDb: this.busDb,
      liverySystem: this.liverySystem,
      identitySystem: this.identitySystem,
      displaySystem: this.displaySystem,
      doorController: this.doorController,
      bakuCardSystem: this.bakuCardSystem,
      mp3System: this.mp3System,
      routeSystem: this.routeSystem,
      physicsSystem: this.physicsSystem,
      weatherSystem: this.weatherSystem,
      depotSystem: this.depotSystem,
      gameModeSystem: this.gameModeSystem,
      saveSystem: this.saveSystem,
      getCurrentModel: () => this.currentModel,
      getInteriorConfig: () => ({ ...this.interiorConfig }),
      getGraphicsQuality: () => this.graphicsQuality,
      getTouchOverride: () => this.touchOverride,
      getSoundVolume: () => this.soundVolume,
      getCameraMode: () => this.cameraSystem.getMode(),
      selectBusModel: (modelId, inspect) => this.selectBusModel(modelId, inspect),
      applyVerifiedPreset: (presetId) => this.applyVerifiedPreset(presetId),
      updateIdentityAndRebuild: (patch) => {
        this.identitySystem.updateIdentity(patch);
        this.rebuildBusMesh();
        this.syncHeaderHud();
      },
      updateInteriorAndRebuild: (patch) => {
        this.interiorConfig = { ...this.interiorConfig, ...patch };
        this.rebuildBusMesh();
      },
      updateDoorConfigAndRebuild: (patch, rebuildNeeded) => {
        this.doorController.setConfig(patch);
        if (rebuildNeeded) this.rebuildBusMesh();
        this.rebuildDoorHudButtons();
      },
      selectRoute: (routeId, teleport) => this.selectRoute(routeId, teleport),
      toggleRouteDirection: () => {
        this.routeSystem.toggleDirection();
        this.displaySystem.toggleDirection();
        this.syncHeaderHud();
      },
      setGameMode: (mode) => this.applyGameMode(mode),
      setCameraMode: (mode) => {
        this.cameraSystem.setMode(mode, this.busRig.root.position, this.physicsSystem.getState().heading);
        this.showBanner(`🎥 Камера: ${CAMERA_MODE_LABELS[mode]}`, 2.2);
      },
      setWeather: (w) => {
        this.weatherSystem.setWeather(w);
        this.mapSystem.setRoadWetness(this.weatherSystem.getRoadWetness());
        if (w === 'rain') this.wipersActive = true;
        this.syncQuickEnvButtons();
      },
      setTimePreset: (t) => {
        this.weatherSystem.setTimePreset(t);
        if (t === 'night' || t === 'sunset') {
          this.headlights = true;
          this.cabinLights = true;
        }
        this.syncQuickEnvButtons();
      },
      setGraphicsQuality: (q) => {
        this.graphicsQuality = q;
        this.applyRendererQuality();
        this.showBanner(`Графика: ${q.toUpperCase()}`, 2.2);
      },
      setTouchOverride: (m) => {
        this.touchOverride = m;
        this.updateTouchVisibility();
      },
      setSoundVolume: (v) => {
        this.soundVolume = v;
        this.soundSystem.setVolume(v);
      },
      teleportToDepotZone: (zId) => {
        const tf = this.depotSystem.getDepotSpawnTransform(zId);
        this.physicsSystem.teleport(tf.x, tf.z, tf.heading);
        this.gameModeSystem.setMode('bus_depot');
        this.syncHeaderHud();
        this.showBanner(`🏭 Телепортация в депо Zığ (${zId})`, 3.0);
      },
      runDepotService: (act) => {
        const msg = this.depotSystem.runQuickService(act, this.physicsSystem, this.gameModeSystem.career);
        if (act === 'wash') this.rebuildBusMesh();
        this.showBanner(`🏭 ${msg}`, 3.2);
      },
      saveCurrentPreset: (name) => {
        this.saveSystem.savePreset({
          name,
          modelId: this.currentModel.id,
          identity: this.identitySystem.getIdentity(),
          display: this.displaySystem.getConfig(),
          doors: this.doorController.getConfig(),
          interior: { ...this.interiorConfig },
        });
        this.saveGameToStorage();
        this.showBanner(`💾 Пресет «${name}» сохранён!`, 2.6);
      },
      loadPreset: (presetId) => {
        const p = this.saveSystem.getPresets().find((x) => x.id === presetId);
        if (!p) return;
        this.currentModel = this.busDb.getById(p.modelId);
        this.identitySystem.setIdentity(p.identity);
        this.displaySystem.setConfig(p.display);
        this.doorController.loadSpecs(this.currentModel.geometry.doors, true);
        this.doorController.setConfig(p.doors);
        this.interiorConfig = { ...p.interior };
        this.physicsSystem.setModel(this.currentModel, true);
        this.dashboardSystem.setModel(this.currentModel);
        this.soundSystem.setProfile(this.currentModel.soundProfile);
        this.rebuildBusMesh();
        this.syncHeaderHud();
        this.showBanner(`✓ Загружен пресет «${p.name}»`, 2.6);
      },
      deletePreset: (id) => {
        this.saveSystem.deletePreset(id);
        this.saveGameToStorage();
      },
      saveGameToStorage: () => this.saveGameToStorage(),
      exportSaveFile: () => this.exportSaveFile(),
      importSaveJson: (raw) => this.importSaveJson(raw),
      notify: (msg) => this.showBanner(msg, 3.0),
    });

    this.bindControls();
    this.syncHeaderHud();
    this.rebuildDoorHudButtons();
    this.syncQuickEnvButtons();
    this.updateTouchVisibility();

    window.addEventListener('resize', () => this.handleResize());
    this.handleResize();

    // Start 60fps simulation loop
    requestAnimationFrame((ts) => this.tick(ts));
  }

  private detectInitialQuality(): GraphicsQuality {
    const isMobile = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || window.innerHeight <= 540);
    return isMobile ? 'mobile' : 'high';
  }

  private applyRendererQuality(): void {
    const maxDpr =
      this.graphicsQuality === 'ultra'
        ? 2
        : this.graphicsQuality === 'high'
          ? 1.75
          : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = this.graphicsQuality !== 'mobile';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  private handleResize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.cameraSystem.resize(window.innerWidth, window.innerHeight);
    this.updateTouchVisibility();
  }

  private updateTouchVisibility(): void {
    const el = document.getElementById('touch-controls');
    if (!el) return;
    const isMobileViewport =
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth <= 980 ||
      window.innerHeight <= 540;
    const show = this.touchOverride === 'on' || (this.touchOverride === 'auto' && isMobileViewport);
    el.classList.toggle('hidden', !show);
  }

  private rebuildBusMesh(): void {
    if (this.busRig) {
      this.scene.remove(this.busRig.root);
      this.busRig.dispose();
    }

    const identity = this.identitySystem.getIdentity();
    const livery = this.liverySystem.getById(identity.liveryId);
    const doorCfg = this.doorController.getConfig();

    this.busRig = this.vehicleModelSystem.buildBus(
      this.currentModel,
      livery,
      identity,
      this.displaySystem.textures,
      doorCfg.side,
      this.interiorConfig,
      this.dashboardSystem.texture,
      this.bakuCardSystem.validatorTexture,
      this.gameModeSystem.career.busDirtiness
    );
    this.scene.add(this.busRig.root);
    this.passengerSystem.attachToBus(this.busRig);
    this.soundSystem.setProfile(this.currentModel.soundProfile);

    const p = this.physicsSystem.getState();
    this.busRig.root.position.set(p.x, p.y, p.z);
    this.busRig.root.rotation.y = p.heading;
  }

  private selectBusModel(modelId: string, inspectCamera = false): void {
    this.currentModel = this.busDb.getById(modelId);
    const newIdentity = this.identitySystem.createFromModel(this.currentModel);
    this.identitySystem.setIdentity(newIdentity);

    const liv = this.liverySystem.getById(newIdentity.liveryId);
    this.interiorConfig.seatColor = liv.interiorSeatColor;
    this.interiorConfig.handrailColor = liv.interiorPoleColor;

    this.doorController.loadSpecs(this.currentModel.geometry.doors, false);
    this.physicsSystem.setModel(this.currentModel, true);
    this.dashboardSystem.setModel(this.currentModel);
    this.rebuildBusMesh();
    this.rebuildDoorHudButtons();
    this.syncHeaderHud();

    if (inspectCamera) {
      this.cameraSystem.setMode('inspect', this.busRig.root.position, this.physicsSystem.getState().heading);
    }
    this.showBanner(`🚌 Выбран автобус: ${this.currentModel.displayName}`, 3.0);
  }

  private applyVerifiedPreset(presetId: string): void {
    const unit = this.identitySystem.getVerifiedPresets().find((u) => u.id === presetId);
    if (!unit) return;
    this.currentModel = this.busDb.getById(unit.modelId);
    this.identitySystem.applyRealUnitPreset(unit, this.currentModel);
    this.doorController.loadSpecs(this.currentModel.geometry.doors, false);
    this.physicsSystem.setModel(this.currentModel, true);
    this.dashboardSystem.setModel(this.currentModel);
    this.selectRoute(unit.routeId, false);
    this.rebuildBusMesh();
    this.rebuildDoorHudButtons();
    this.syncHeaderHud();
    this.showBanner(`✅ Загружен реальный борт Баку #${unit.boardNumber} (${unit.registrationPlate})`, 3.5);
  }

  private selectRoute(routeId: string, teleport = false): void {
    const route = this.routeSystem.setRoute(routeId, 'outbound');
    this.displaySystem.applyRoute(route, 'outbound');
    this.bakuCardSystem.setCurrentFare(route.fareAzn);
    this.identitySystem.updateIdentity({ routeId: route.id });
    this.lastStopIdAnnounced = '';
    this.lastStopCompletedId = '';

    if (teleport) {
      const sp = this.routeSystem.getSpawnTransform();
      this.physicsSystem.teleport(sp.x, sp.z, sp.heading);
      const stop = this.routeSystem.getCurrentStop();
      if (stop) {
        this.soundSystem.announceStopAzerbaijani(stop.nameAz, true);
      }
    }
    this.syncHeaderHud();
    this.showBanner(`🗺 Маршрут №${route.number}: ${route.originAz} → ${route.terminusAz} (${route.fareAzn.toFixed(2)} AZN)`, 3.4);
  }

  private applyGameMode(mode: GameMode): void {
    const info = this.gameModeSystem.setMode(mode);
    if (mode === 'bus_depot') {
      const tf = this.depotSystem.getDepotSpawnTransform('parking');
      this.physicsSystem.teleport(tf.x, tf.z, tf.heading);
      this.cameraSystem.setMode('exterior');
    } else if (mode === 'fleet_explorer') {
      this.cameraSystem.setMode('inspect', this.busRig.root.position, this.physicsSystem.getState().heading);
    } else if (mode === 'historical_fleet') {
      this.selectBusModel('daewoo_bc212ma', false);
      this.selectRoute('route_88', true);
    } else if (mode === 'night_driving') {
      this.weatherSystem.setTimePreset('night');
      this.headlights = true;
      this.cabinLights = true;
      this.selectRoute('route_h1', true);
    } else if (mode === 'passenger_simulation') {
      this.selectRoute('route_5', true);
      this.cameraSystem.setMode('saloon');
    } else if (mode === 'real_route' || mode === 'career') {
      this.selectRoute(this.routeSystem.getActiveRoute().id, true);
    }
    this.syncHeaderHud();
    this.syncQuickEnvButtons();
    this.showBanner(`🎮 Режим: ${info.title}`, 3.2);
  }

  private bindControls(): void {
    const unlockAudio = () => this.soundSystem.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    window.addEventListener('keydown', (e) => {
      if (this.hubController.isOpen()) return;
      const code = e.code;
      this.keys.add(code);

      const speed = this.physicsSystem.getState().speedKmh;
      if (code === 'Digit1') this.doorController.toggleDoor(1, speed);
      else if (code === 'Digit2') this.doorController.toggleDoor(2, speed);
      else if (code === 'Digit3') this.doorController.toggleDoor(3, speed);
      else if (code === 'Digit4') this.doorController.toggleDoor(4, speed);
      else if (code === 'Digit0') {
        if (this.doorController.isAnyDoorOpen()) this.doorController.closeAll();
        else this.doorController.openAll(speed);
      } else if (code === 'KeyC') {
        const next = this.cameraSystem.cycleMode(this.busRig.root.position, this.physicsSystem.getState().heading);
        this.showBanner(`🎥 ${CAMERA_MODE_LABELS[next]}`, 2.0);
      } else if (code === 'KeyQ') {
        this.leftBlinker = !this.leftBlinker;
        if (this.leftBlinker) this.rightBlinker = false;
      } else if (code === 'KeyE') {
        this.rightBlinker = !this.rightBlinker;
        if (this.rightBlinker) this.leftBlinker = false;
      } else if (code === 'KeyH') {
        this.hazardLights = !this.hazardLights;
      } else if (code === 'KeyL') {
        this.headlights = !this.headlights;
      } else if (code === 'KeyK') {
        this.kneeling = !this.kneeling;
      } else if (code === 'KeyB') {
        this.soundSystem.playHorn();
      } else if (code === 'Space') {
        e.preventDefault();
        this.handbrake = !this.handbrake;
        this.soundSystem.playPneumaticBrakeRelease();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Pointer drag orbit & wheel zoom on 3D canvas (isolated by pointerId so multi-touch controls never clash)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.dragPointerId !== null) return;
      this.dragPointerId = e.pointerId;
      this.pointerDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.pointerDragging || e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.cameraSystem.handlePointerDrag(dx, dy);
    });
    const endCanvasDrag = (e: PointerEvent) => {
      if (e.pointerId !== this.dragPointerId) return;
      this.pointerDragging = false;
      this.dragPointerId = null;
    };
    window.addEventListener('pointerup', endCanvasDrag);
    window.addEventListener('pointercancel', endCanvasDrag);
    this.canvas.addEventListener('wheel', (e) => {
      this.cameraSystem.handleZoom(e.deltaY);
    }, { passive: true });

    // Shared Action Helpers (used by Desktop HUD and Mobile Landscape HUD)
    const cycleCamera = () => {
      const next = this.cameraSystem.cycleMode(this.busRig.root.position, this.physicsSystem.getState().heading);
      this.showBanner(`🎥 ${CAMERA_MODE_LABELS[next]}`, 2.0);
    };
    const cycleTime = () => {
      const order: TimeOfDayPreset[] = ['dawn', 'day', 'sunset', 'night'];
      const next = order[(order.indexOf(this.weatherSystem.getTimePreset()) + 1) % order.length];
      this.weatherSystem.setTimePreset(next);
      if (next === 'night' || next === 'sunset') this.headlights = true;
      this.syncQuickEnvButtons();
    };
    const cycleWeather = () => {
      const order: WeatherType[] = ['clear', 'cloudy', 'fog', 'rain'];
      const next = order[(order.indexOf(this.weatherSystem.getWeather()) + 1) % order.length];
      this.weatherSystem.setWeather(next);
      this.mapSystem.setRoadWetness(this.weatherSystem.getRoadWetness());
      this.wipersActive = next === 'rain';
      this.syncQuickEnvButtons();
    };
    const quickTapCard = () => {
      const card = this.bakuCardSystem.getActiveCard();
      const route = this.routeSystem.getActiveRoute();
      const stop = this.routeSystem.getCurrentStop()?.nameAz ?? 'Bakı';
      const res = this.bakuCardSystem.validateCardTap(card.id, route.number, stop);
      this.showBanner(`💳 BakıKart: ${res.accepted ? '✅ ' : '❌ '}${res.reason} (${res.remainingAzn.toFixed(2)} AZN)`, 2.8);
    };
    const toggleMp3Quick = () => {
      const st = this.mp3System.getState();
      if (st.isPlaying) this.mp3System.pause();
      else this.mp3System.play();
    };
    const toggleHandbrake = () => {
      this.handbrake = !this.handbrake;
      this.soundSystem.playPneumaticBrakeRelease();
    };

    // Desktop HUD Quick Buttons
    document.getElementById('btn-cycle-camera')?.addEventListener('click', cycleCamera);
    document.getElementById('btn-quick-time')?.addEventListener('click', cycleTime);
    document.getElementById('btn-quick-weather')?.addEventListener('click', cycleWeather);
    document.getElementById('btn-quick-save')?.addEventListener('click', () => this.saveGameToStorage());

    document.getElementById('btn-blinker-left')?.addEventListener('click', () => {
      this.leftBlinker = !this.leftBlinker;
      if (this.leftBlinker) this.rightBlinker = false;
    });
    document.getElementById('btn-blinker-right')?.addEventListener('click', () => {
      this.rightBlinker = !this.rightBlinker;
      if (this.rightBlinker) this.leftBlinker = false;
    });
    document.getElementById('btn-hazard')?.addEventListener('click', () => {
      this.hazardLights = !this.hazardLights;
    });
    document.getElementById('btn-headlights')?.addEventListener('click', () => {
      this.headlights = !this.headlights;
    });
    document.getElementById('btn-cabin-lights')?.addEventListener('click', () => {
      this.cabinLights = !this.cabinLights;
    });
    document.getElementById('btn-wipers')?.addEventListener('click', () => {
      this.wipersActive = !this.wipersActive;
    });
    document.getElementById('btn-kneel')?.addEventListener('click', () => {
      this.kneeling = !this.kneeling;
    });
    document.getElementById('btn-horn')?.addEventListener('click', () => {
      this.soundSystem.playHorn();
    });

    document.querySelectorAll('.gear-btn, .t-gear-btn[data-gear]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = (b as HTMLElement).dataset.gear as 'D' | 'N' | 'R';
        if (g) this.physicsSystem.setGear(g);
      });
    });

    document.getElementById('btn-handbrake')?.addEventListener('click', toggleHandbrake);
    document.getElementById('touch-handbrake')?.addEventListener('click', toggleHandbrake);
    document.getElementById('btn-quick-tap-card')?.addEventListener('click', quickTapCard);
    document.getElementById('btn-announce-stop')?.addEventListener('click', () => {
      const stop = this.routeSystem.getCurrentStop();
      if (stop) this.soundSystem.announceStopAzerbaijani(stop.nameAz, true);
    });
    document.getElementById('btn-mp3-quick')?.addEventListener('click', toggleMp3Quick);

    // Mobile Top Bar & Collapsible Subbar Controls
    document.getElementById('m-btn-camera')?.addEventListener('click', cycleCamera);
    document.getElementById('m-btn-env')?.addEventListener('click', cycleTime);
    document.getElementById('m-btn-weather-cycle')?.addEventListener('click', cycleWeather);
    document.getElementById('m-btn-card')?.addEventListener('click', quickTapCard);
    document.getElementById('m-btn-mp3')?.addEventListener('click', toggleMp3Quick);

    const mapToggleBtn = document.getElementById('m-btn-map-toggle');
    mapToggleBtn?.addEventListener('click', () => {
      const wrap = document.getElementById('hud-minimap-wrap');
      if (!wrap) return;
      const hidden = wrap.classList.toggle('hidden');
      mapToggleBtn.classList.toggle('active', !hidden);
    });

    const swToggleBtn = document.getElementById('m-btn-switches-toggle');
    swToggleBtn?.addEventListener('click', () => {
      const drawer = document.getElementById('mobile-switch-drawer');
      if (!drawer) return;
      const hidden = drawer.classList.toggle('hidden');
      swToggleBtn.classList.toggle('active', !hidden);
    });

    const steerModeBtn = document.getElementById('m-btn-steer-mode');
    steerModeBtn?.addEventListener('click', () => {
      this.touchWheelActive = !this.touchWheelActive;
      this.touchWheelSteer = 0;
      this.touchWheelPointerId = null;
      this.touchState.left = false;
      this.touchState.right = false;
      document.getElementById('touch-steer-buttons')?.classList.toggle('hidden', this.touchWheelActive);
      document.getElementById('touch-wheel-wrap')?.classList.toggle('hidden', !this.touchWheelActive);
      steerModeBtn.classList.toggle('active', this.touchWheelActive);
      steerModeBtn.textContent = this.touchWheelActive ? '◀▶ Кнопки' : '🎡 Руль';
      const wheelEl = document.getElementById('touch-wheel');
      if (wheelEl) wheelEl.style.transform = 'rotate(0deg)';
      this.showBanner(this.touchWheelActive ? '🎡 Режим руля: крутите сенсорный руль' : '◀▶ Режим кнопок поворота', 2.0);
    });

    document.querySelectorAll('#mobile-switch-drawer [data-proxy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = (btn as HTMLElement).dataset.proxy;
        if (targetId) document.getElementById(targetId)?.click();
      });
    });

    // Multi-touch pointer-captured hold bindings (steering + pedals can be held simultaneously!)
    const bindHold = (id: string, key: keyof typeof this.touchState) => {
      const el = document.getElementById(id);
      if (!el) return;
      let activePtr: number | null = null;
      const onDown = (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        activePtr = e.pointerId;
        try { el.setPointerCapture(e.pointerId); } catch { /* noop */ }
        this.touchState[key] = true;
        el.classList.add('pressed');
      };
      const onUp = (e: PointerEvent) => {
        if (activePtr !== null && e.pointerId !== activePtr) return;
        e.preventDefault();
        activePtr = null;
        this.touchState[key] = false;
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
      el.addEventListener('lostpointercapture', onUp);
    };
    bindHold('touch-gas', 'gas');
    bindHold('touch-brake', 'brake');
    bindHold('touch-left', 'left');
    bindHold('touch-right', 'right');

    // Interactive Multi-Touch Rotary Steering Wheel (#touch-wheel)
    const wheelEl = document.getElementById('touch-wheel');
    if (wheelEl) {
      let lastWheelClientX = 0;
      wheelEl.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const rect = wheelEl.getBoundingClientRect();
        this.touchWheelCenterX = rect.left + rect.width / 2;
        this.touchWheelCenterY = rect.top + rect.height / 2;
        this.touchWheelLastAngle = Math.atan2(e.clientY - this.touchWheelCenterY, e.clientX - this.touchWheelCenterX);
        lastWheelClientX = e.clientX;
        this.touchWheelPointerId = e.pointerId;
        try { wheelEl.setPointerCapture(e.pointerId); } catch { /* noop */ }
      });
      wheelEl.addEventListener('pointermove', (e: PointerEvent) => {
        if (e.pointerId !== this.touchWheelPointerId) return;
        e.preventDefault();
        const dxCenter = e.clientX - this.touchWheelCenterX;
        const dyCenter = e.clientY - this.touchWheelCenterY;
        const dist = Math.hypot(dxCenter, dyCenter);
        if (dist >= 12) {
          const angle = Math.atan2(dyCenter, dxCenter);
          let delta = angle - this.touchWheelLastAngle;
          if (delta > Math.PI) delta -= Math.PI * 2;
          if (delta < -Math.PI) delta += Math.PI * 2;
          this.touchWheelLastAngle = angle;
          this.touchWheelSteer = THREE.MathUtils.clamp(this.touchWheelSteer - delta / 2.2, -1, 1);
        } else {
          const dx = e.clientX - lastWheelClientX;
          this.touchWheelSteer = THREE.MathUtils.clamp(this.touchWheelSteer - dx / 75, -1, 1);
        }
        lastWheelClientX = e.clientX;
        wheelEl.style.transform = `rotate(${(-this.touchWheelSteer * 165).toFixed(1)}deg)`;
      });
      const releaseWheel = (e: PointerEvent) => {
        if (e.pointerId !== this.touchWheelPointerId) return;
        this.touchWheelPointerId = null;
      };
      wheelEl.addEventListener('pointerup', releaseWheel);
      wheelEl.addEventListener('pointercancel', releaseWheel);
      wheelEl.addEventListener('lostpointercapture', releaseWheel);
    }
  }

  private rebuildDoorHudButtons(): void {
    const states = this.doorController.getStates();
    const wireContainer = (container: HTMLElement | null, allLabel: string) => {
      if (!container) return;
      container.innerHTML = `
        ${states.map((d) => `<button type="button" class="door-btn" data-door-id="${d.id}">D${d.id}</button>`).join('')}
        <button type="button" class="door-btn" data-door-all="1">${allLabel}</button>
      `;

      container.querySelectorAll('[data-door-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = parseInt((b as HTMLElement).dataset.doorId!, 10);
          const ok = this.doorController.toggleDoor(id, this.physicsSystem.getState().speedKmh);
          if (!ok) this.showBanner('⚠ Остановите автобус (<5 км/ч), чтобы открыть двери!', 2.2);
        });
      });
      container.querySelector('[data-door-all]')?.addEventListener('click', () => {
        const spd = this.physicsSystem.getState().speedKmh;
        if (this.doorController.isAnyDoorOpen()) this.doorController.closeAll();
        else {
          const ok = this.doorController.openAll(spd);
          if (!ok) this.showBanner('⚠ Остановите автобус (<5 км/ч), чтобы открыть двери!', 2.2);
        }
      });
    };

    wireContainer(document.getElementById('hud-door-buttons'), 'ВСЕ (0)');
    wireContainer(document.getElementById('m-door-buttons'), 'Все');
  }

  private syncHeaderHud(): void {
    const route = this.routeSystem.getActiveRoute();
    const id = this.identitySystem.getIdentity();
    const disp = this.displaySystem.getConfig();
    const { from, to } = this.displaySystem.getActiveDestinationStrings();

    const numEl = document.getElementById('hud-route-num');
    if (numEl) {
      numEl.textContent = disp.routeNumber;
      numEl.style.background = route.color;
    }
    const destEl = document.getElementById('hud-route-dest');
    if (destEl) destEl.textContent = `${from} → ${to}`;
    const subEl = document.getElementById('hud-bus-title');
    if (subEl) subEl.textContent = `${this.currentModel.manufacturer} ${this.currentModel.model} • #${id.boardNumber} • ${id.registrationPlate}`;
    const modeEl = document.getElementById('hud-mode-badge');
    if (modeEl) modeEl.textContent = this.gameModeSystem.getModeInfo().title.split(' ')[0];
  }

  private syncQuickEnvButtons(): void {
    const tBtn = document.getElementById('btn-quick-time');
    const mTimeBtn = document.getElementById('m-btn-env');
    const t = this.weatherSystem.getTimePreset();
    if (tBtn) {
      tBtn.textContent = t === 'dawn' ? '🌅 Рассвет' : t === 'day' ? '☀ День' : t === 'sunset' ? '🌇 Закат' : '🌙 Ночь';
    }
    if (mTimeBtn) {
      mTimeBtn.textContent = t === 'dawn' ? '🌅' : t === 'day' ? '☀' : t === 'sunset' ? '🌇' : '🌙';
    }
    const wBtn = document.getElementById('btn-quick-weather');
    const mWeatherBtn = document.getElementById('m-btn-weather-cycle');
    const w = this.weatherSystem.getWeather();
    if (wBtn) {
      wBtn.textContent = w === 'clear' ? '🌤 Ясно' : w === 'cloudy' ? '☁ Облачно' : w === 'fog' ? '🌫 Туман' : '🌧 Дождь';
    }
    if (mWeatherBtn) {
      mWeatherBtn.textContent = w === 'clear' ? '🌤 Ясно' : w === 'cloudy' ? '☁ Обл.' : w === 'fog' ? '🌫 Туман' : '🌧 Дождь';
    }
  }

  private showBanner(text: string, durationSec = 3.2): void {
    const el = document.getElementById('hud-announcement');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    this.announcementTimer = durationSec;
  }

  private buildSavePayload(): SimulatorSavePayload {
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      activeModelId: this.currentModel.id,
      activeRouteId: this.routeSystem.getActiveRoute().id,
      identity: this.identitySystem.getIdentity(),
      display: this.displaySystem.getConfig(),
      doors: this.doorController.getConfig(),
      interior: { ...this.interiorConfig },
      presets: this.saveSystem.getPresets(),
      career: { ...this.gameModeSystem.career },
      bakuCard: this.bakuCardSystem.exportState(),
      mp3: this.mp3System.exportSettings(),
      settings: {
        graphicsQuality: this.graphicsQuality,
        soundEnabled: true,
        soundVolume: this.soundVolume,
        touchControlsOverride: this.touchOverride,
      },
    };
  }

  private saveGameToStorage(): void {
    const ok = this.saveSystem.saveAll(this.buildSavePayload());
    this.showBanner(ok ? '💾 Игра и конфигурации успешно сохранены!' : '⚠ Не удалось сохранить', 2.6);
  }

  private exportSaveFile(): void {
    const json = this.saveSystem.exportJson(this.buildSavePayload());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baku-bus-simulator-save-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showBanner('⬇ Файл сохранения JSON экспортирован', 2.4);
  }

  private importSaveJson(raw: string): boolean {
    const parsed = this.saveSystem.parseImportJson(raw);
    if (!parsed) return false;
    this.currentModel = this.busDb.getById(parsed.activeModelId);
    this.identitySystem.setIdentity(parsed.identity);
    this.displaySystem.setConfig(parsed.display);
    this.doorController.loadSpecs(this.currentModel.geometry.doors, true);
    this.doorController.setConfig(parsed.doors);
    this.interiorConfig = { ...parsed.interior };
    this.gameModeSystem.importCareer(parsed.career);
    this.bakuCardSystem.importState(parsed.bakuCard);
    this.mp3System.importSettings(parsed.mp3);
    this.physicsSystem.setModel(this.currentModel, true);
    this.dashboardSystem.setModel(this.currentModel);
    this.rebuildBusMesh();
    this.rebuildDoorHudButtons();
    this.syncHeaderHud();
    return true;
  }

  // ==================== MAIN 60FPS SIMULATION LOOP ====================
  private tick(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;

    // 1. Gather driving inputs (PC Keyboard + Android Multi-Touch Buttons / Rotary Wheel)
    const isFreeCam = this.cameraSystem.getMode() === 'free';
    const throttle = !isFreeCam && (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchState.gas) ? 1 : 0;
    const brake = !isFreeCam && (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchState.brake) ? 1 : 0;
    const steerLeft = !isFreeCam && (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchState.left) ? 1 : 0;
    const steerRight = !isFreeCam && (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchState.right) ? 1 : 0;

    if (this.touchWheelActive && this.touchWheelPointerId === null && Math.abs(this.touchWheelSteer) > 0.001) {
      this.touchWheelSteer *= Math.exp(-dt * 7.5);
      if (Math.abs(this.touchWheelSteer) < 0.005) this.touchWheelSteer = 0;
      const wheelEl = document.getElementById('touch-wheel');
      if (wheelEl) wheelEl.style.transform = `rotate(${(-this.touchWheelSteer * 165).toFixed(1)}deg)`;
    }

    const keyOrBtnSteer = steerLeft - steerRight;
    const steer = isFreeCam
      ? 0
      : this.touchWheelActive && Math.abs(this.touchWheelSteer) > 0.01 && keyOrBtnSteer === 0
        ? this.touchWheelSteer
        : keyOrBtnSteer;

    const onboard = this.passengerSystem.getOnboardCount();
    const prevOdo = this.physicsSystem.getState().odometerKm;

    // 2. Step Physics Engine
    const pState = this.physicsSystem.step(
      dt,
      { throttle, brake, steer, handbrake: this.handbrake, kneeling: this.kneeling },
      this.doorController.isInterlockBlockingMovement(),
      this.weatherSystem.getRoadGrip(),
      onboard
    );

    const deltaKm = Math.max(0, pState.odometerKm - prevOdo);
    if (deltaKm > 0) {
      this.gameModeSystem.accumulateDrivingWear(deltaKm, this.weatherSystem.getWeather() === 'rain');
    }

    // 3. Apply 3D Transform, Suspension Pitch/Roll/Kneel, Steering, Wheels & 18m Articulation!
    this.busRig.root.position.set(pState.x, pState.y + pState.kneelOffsetM, pState.z);
    this.busRig.root.rotation.y = pState.heading;
    this.busRig.frontBody.rotation.x = pState.pitchRad;
    this.busRig.frontBody.rotation.z = pState.rollRad + (pState.kneelOffsetM < -0.02 ? 0.032 : 0);

    for (const piv of this.busRig.frontWheelPivots) {
      piv.rotation.y = pState.steerAngleRad;
    }
    for (const wm of this.busRig.allWheelMeshes) {
      wm.rotation.x = pState.wheelSpinRad;
    }
    this.busRig.steeringWheel.rotation.z = -pState.steerAngleRad * 5.2;
    this.vehicleModelSystem.applyArticulation(this.busRig, pState.articulationAngleRad);

    // 4. Door Controller & Physical Door Leaf Animations
    this.doorController.update(dt);
    const doorStates = this.doorController.getStates();
    const doorCfg = this.doorController.getConfig();
    this.vehicleModelSystem.applyDoorAnimations(
      this.busRig,
      doorStates,
      doorCfg.mechanism,
      doorCfg.entryLightsEnabled
    );

    // 5. Route Navigation, Stop Arrival, Passenger Boarding & BakıKart 3D Validators
    this.routeSystem.update(dt);
    const targetStop = this.routeSystem.getCurrentStop();
    const distToStop = this.routeSystem.getDistanceToTargetStop(pState.x, pState.z);

    if (targetStop && distToStop < 90 && this.lastStopIdAnnounced !== targetStop.id) {
      this.lastStopIdAnnounced = targetStop.id;
      this.displaySystem.setNextStopInfo(
        targetStop.nameAz,
        targetStop.nameEn,
        this.routeSystem.getActiveStopIndex(),
        this.routeSystem.getOrderedStops().length
      );
      this.soundSystem.announceStopAzerbaijani(targetStop.nameAz, true);
    }

    const nearbyStop = this.mapSystem.stops.find((s) => Math.hypot(s.x - pState.x, s.z - pState.z) < 22) ?? null;
    if (nearbyStop && Math.abs(pState.speedKmh) < 1.5) {
      this.doorController.handleBusStopArrival(pState.speedKmh);
      if (targetStop && nearbyStop.id === targetStop.id && this.doorController.isAnyDoorOpen() && this.lastStopCompletedId !== targetStop.id) {
        this.lastStopCompletedId = targetStop.id;
        this.gameModeSystem.recordStopCompleted();
        const adv = this.routeSystem.advanceStop();
        if (adv.completedRoute) {
          this.displaySystem.toggleDirection();
          this.syncHeaderHud();
          this.showBanner('🏁 Конечная остановка пройдена! Направление табло переключено обратно.', 4.0);
        } else if (adv.nextStop) {
          this.displaySystem.setNextStopInfo(
            adv.nextStop.nameAz,
            adv.nextStop.nameEn,
            this.routeSystem.getActiveStopIndex(),
            this.routeSystem.getOrderedStops().length
          );
          this.showBanner(`✅ Остановка засчитана (+4.50 AZN). Далее: ${adv.nextStop.nameAz}`, 3.2);
        }
      }
    }

    const capacity = this.currentModel.geometry.seatCount + this.currentModel.geometry.standingCapacity;
    this.passengerSystem.update(
      dt,
      this.busRig.root,
      pState.speedKmh,
      nearbyStop,
      this.routeSystem.getActiveRoute().number,
      this.doorController,
      this.bakuCardSystem,
      capacity
    );
    this.bakuCardSystem.update(dt);
    this.displaySystem.update(dt);

    // 6. Depot interactive service zones (EV charging, CNG fueling, Bus Wash, Repair)
    const depotRes = this.depotSystem.update(
      dt,
      pState.x,
      pState.z,
      pState.speedKmh,
      this.currentModel,
      this.physicsSystem,
      this.gameModeSystem.career
    );
    if (depotRes.dirtyChanged) this.rebuildBusMesh();
    const depotBanner = document.getElementById('hud-depot-banner');
    if (depotBanner) {
      const dst = this.depotSystem.getStatus();
      if (dst.activeZone) {
        depotBanner.textContent = dst.statusMessage;
        depotBanner.classList.remove('hidden');
      } else {
        depotBanner.classList.add('hidden');
      }
    }

    // 7. Traffic AI, Weather, Night Lighting, Lights & Wipers
    this.trafficSystem.update(dt, pState.x, pState.z);
    this.weatherSystem.update(dt, pState.x, pState.z);
    const nightFactor = this.weatherSystem.getNightFactor();
    this.mapSystem.update(dt, nightFactor);
    this.mapSystem.setNightModeFactor(nightFactor);

    // Blinkers & Lights visuals on 3D bus
    const prevBlinkOn = Math.sin(this.blinkerPhase * 7.2) > 0;
    this.blinkerPhase += dt;
    const blinkOn = Math.sin(this.blinkerPhase * 7.2) > 0;
    if (blinkOn !== prevBlinkOn && (this.leftBlinker || this.rightBlinker || this.hazardLights)) {
      this.soundSystem.playBlinkerClick();
    }

    const lOn = blinkOn && (this.leftBlinker || this.hazardLights);
    const rOn = blinkOn && (this.rightBlinker || this.hazardLights);
    for (const m of this.busRig.leftBlinkerMeshes) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = lOn ? 2.4 : 0;
    for (const m of this.busRig.rightBlinkerMeshes) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = rOn ? 2.4 : 0;
    for (const m of this.busRig.brakeLightMeshes) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = pState.brakeLightOn ? 2.4 : this.headlights ? 0.55 : 0.12;
    for (const m of this.busRig.reverseLightMeshes) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = pState.reverseLightOn ? 2.2 : 0;
    for (const m of this.busRig.headlightMeshes) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = this.headlights ? 2.4 : 0.3;
    for (const sp of this.busRig.headlightSpots) sp.intensity = this.headlights ? (this.highBeam ? 55 : 34) : 0;
    for (const cl of this.busRig.cabinLights) cl.intensity = this.cabinLights ? this.interiorConfig.cabinLightIntensity * (0.6 + nightFactor * 1.1) : 0;

    // Animated windshield wipers
    if (this.wipersActive) {
      this.wiperPhase += dt * 4.5;
      const wAng = Math.sin(this.wiperPhase) * 0.72;
      this.busRig.wiperLeft.rotation.z = wAng;
      this.busRig.wiperRight.rotation.z = wAng;
    } else {
      this.busRig.wiperLeft.rotation.z *= 0.85;
      this.busRig.wiperRight.rotation.z *= 0.85;
    }

    // 8. Sound Engine & MP3 Spatial Cabin Acoustics
    this.soundSystem.updateEngine(pState.speedKmh, pState.rpm, throttle, this.cameraSystem.isInteriorView());
    this.mp3System.update(dt);
    this.mp3System.updateSpatialAcoustics(this.cameraSystem.getMode(), this.doorController.isAnyDoorOpen());

    // 9. Build Dashboard Telemetry & Update 3D Instrument Cluster
    const warnings: string[] = [];
    if (this.doorController.isInterlockBlockingMovement()) warnings.push('БЛОК ХОДА (ДВЕРИ)');
    if (this.handbrake) warnings.push('РУЧНИК');
    if (pState.airPressureBar < 5.5) warnings.push('НИЗКОЕ ДАВЛЕНИЕ');
    if (pState.energyPercent < 15) warnings.push(this.currentModel.propulsion === 'electric' ? 'НИЗКИЙ ЗАРЯД' : 'МАЛО ТОПЛИВА');
    if (pState.absActive) warnings.push('ABS');
    if (this.kneeling) warnings.push('KNEELING');

    const telemetry: DashboardTelemetry = {
      speedKmh: pState.speedKmh,
      rpm: pState.rpm,
      gear: pState.gear,
      gearNumber: pState.gearNumber,
      energyPercent: pState.energyPercent,
      powerKw: pState.powerKw,
      temperatureC: pState.temperatureC,
      airPressureBar: pState.airPressureBar,
      rangeKm: this.physicsSystem.getEstimatedRangeKm(),
      passengersOnboard: onboard,
      passengerCapacity: capacity,
      leftBlinker: this.leftBlinker,
      rightBlinker: this.rightBlinker,
      hazardLights: this.hazardLights,
      headlights: this.headlights,
      highBeam: this.highBeam,
      cabinLights: this.cabinLights,
      wipersActive: this.wipersActive,
      handbrake: this.handbrake,
      kneeling: this.kneeling,
      absActive: pState.absActive,
      doorInterlockActive: this.doorController.isInterlockBlockingMovement(),
      anyDoorOpen: this.doorController.isAnyDoorOpen(),
      warnings,
      odometerKm: pState.odometerKm,
    };
    this.dashboardSystem.render(telemetry, doorStates, dt);

    // 10. Camera & 3D Render
    const freeInput = isFreeCam
      ? {
          forward: (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0),
          strafe: (this.keys.has('KeyA') ? 1 : 0) - (this.keys.has('KeyD') ? 1 : 0),
          up: (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0),
        }
      : undefined;
    this.cameraSystem.update(dt, this.busRig.root, pState.heading, this.currentModel, freeInput);
    this.renderer.render(this.scene, this.cameraSystem.camera);

    // 11. Throttled DOM HUD & GPS Minimap updates (~12 Hz for smooth 60fps WebGL!)
    this.hudUpdateAccum += dt;
    if (this.hudUpdateAccum >= 0.08) {
      this.hudUpdateAccum = 0;
      this.updateHudDom(telemetry, doorStates, distToStop, targetStop?.nameAz ?? 'Bakı', pState.x, pState.z, pState.heading);
    }

    if (this.announcementTimer > 0) {
      this.announcementTimer -= dt;
      if (this.announcementTimer <= 0) {
        document.getElementById('hud-announcement')?.classList.add('hidden');
      }
    }

    requestAnimationFrame((nextTs) => this.tick(nextTs));
  }

  private updateHudDom(
    t: DashboardTelemetry,
    doors: ReturnType<DoorController['getStates']>,
    distToStop: number,
    nextStopAz: string,
    x: number,
    z: number,
    heading: number
  ): void {
    const setTxt = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el && el.textContent !== val) el.textContent = val;
    };

    const speedStr = String(Math.round(t.speedKmh));
    const energyIcon = this.currentModel.propulsion === 'electric' ? '⚡' : this.currentModel.propulsion === 'cng' ? '🔵' : '⛽';
    const energyPct = `${Math.round(t.energyPercent)}%`;
    const paxStr = `${t.passengersOnboard}/${t.passengerCapacity}`;
    const aznStr = `${this.gameModeSystem.career.balanceAzn.toFixed(0)} ₼`;

    setTxt('hud-speed', speedStr);
    setTxt('hud-energy-label', this.currentModel.propulsion === 'electric' ? '⚡ BAT' : this.currentModel.propulsion === 'cng' ? '🔵 CNG' : '⛽ DSL');
    setTxt('hud-energy-val', energyPct);
    setTxt('hud-air-val', `${t.airPressureBar.toFixed(1)} bar`);
    setTxt('hud-pax-val', paxStr);
    setTxt('hud-azn-val', aznStr);
    setTxt('hud-next-stop', nextStopAz);
    setTxt('hud-stop-dist', `${Math.round(distToStop)} m`);
    setTxt('hud-district', `📍 ${this.mapSystem.getNearestDistrict(x, z)}`);
    setTxt('hud-door-mode-tag', this.doorController.getConfig().autoMode ? 'Авто' : 'Ручной');

    // Mobile inline telemetry strip (top bar)
    setTxt('m-hud-speed', speedStr);
    setTxt('m-hud-energy', `${energyIcon}${energyPct}`);
    setTxt('m-hud-air', `💨${t.airPressureBar.toFixed(1)}`);
    setTxt('m-hud-pax', `👥${paxStr}`);
    setTxt('m-hud-azn', `💰${this.gameModeSystem.career.balanceAzn.toFixed(0)}₼`);

    const warnEl = document.getElementById('hud-warnings');
    const mobileWarnEl = document.getElementById('mobile-warn-pill');
    if (t.warnings.length > 0) {
      const warnText = `⚠ ${t.warnings.join(' • ')}`;
      if (warnEl) {
        warnEl.textContent = warnText;
        warnEl.classList.add('warn');
      }
      if (mobileWarnEl) {
        mobileWarnEl.textContent = warnText;
        mobileWarnEl.classList.remove('hidden');
      }
    } else {
      if (warnEl) {
        warnEl.textContent = 'W/S ГАЗ/ТОРМОЗ • A/D РУЛЬ • 1-4 ДВЕРИ • C КАМЕРА • SPACE РУЧНИК';
        warnEl.classList.remove('warn');
      }
      if (mobileWarnEl) {
        mobileWarnEl.classList.add('hidden');
      }
    }

    document.querySelectorAll('.gear-btn, .t-gear-btn[data-gear]').forEach((b) => {
      b.classList.toggle('active', (b as HTMLElement).dataset.gear === t.gear);
    });
    document.getElementById('touch-handbrake')?.classList.toggle('handbrake-on', t.handbrake);

    document.querySelectorAll('[data-door-id]').forEach((b) => {
      const id = parseInt((b as HTMLElement).dataset.doorId!, 10);
      const st = doors.find((d) => d.id === id);
      if (st) {
        b.classList.toggle('open', st.openAmount > 0.05);
        b.classList.toggle('blocked', st.obstacleDetected);
      }
    });

    const switchMap: Record<string, boolean> = {
      'btn-blinker-left': t.leftBlinker,
      'btn-blinker-right': t.rightBlinker,
      'btn-hazard': t.hazardLights,
      'btn-headlights': t.headlights,
      'btn-cabin-lights': t.cabinLights,
      'btn-wipers': t.wipersActive,
      'btn-kneel': t.kneeling,
    };
    for (const [id, active] of Object.entries(switchMap)) {
      document.getElementById(id)?.classList.toggle('active', active);
      document.querySelector(`#mobile-switch-drawer [data-proxy="${id}"]`)?.classList.toggle('active', active);
    }
    document.getElementById('btn-handbrake')?.classList.toggle('active', t.handbrake);

    const mp3 = this.mp3System.getState();
    const curTrack = mp3.playlist[mp3.currentTrackIndex];
    setTxt('hud-mp3-mini', `🎵 ${curTrack?.title ?? 'Нет трека'} (${mp3.isPlaying ? 'Играет' : 'Пауза'})`);
    const mp3Label = mp3.isPlaying ? '⏸ MP3' : '▶ MP3';
    const mp3Btn = document.getElementById('btn-mp3-quick');
    if (mp3Btn) mp3Btn.textContent = mp3Label;
    const mMp3Btn = document.getElementById('m-btn-mp3');
    if (mMp3Btn) {
      mMp3Btn.textContent = mp3Label;
      mMp3Btn.classList.toggle('active', mp3.isPlaying);
    }

    this.minimapRenderer.render(x, z, heading, this.routeSystem, this.trafficSystem);
  }
}

// Boot simulator cleanly on DOM ready
new BakuBusSimulatorApp();
