import type {
  BusCategory,
  BusModelSpec,
  CameraMode,
  DestinationDisplayConfig,
  DisplayLanguage,
  DoorMechanism,
  DoorSide,
  DoorSystemConfig,
  GameMode,
  GraphicsQuality,
  InteriorConfig,
  LedStyle,
  PropulsionType,
  TimeOfDayPreset,
  VehicleIdentity,
  WeatherType,
} from '../types/simulator';
import type { BakuCardSystem } from '../modules/BakuCardSystem';
import type { BusDatabase } from '../modules/BusDatabase';
import { CAMERA_MODES_ORDER, CAMERA_MODE_LABELS } from '../modules/CameraSystem';
import type { DepotSystem } from '../modules/DepotSystem';
import type { DestinationDisplaySystem } from '../modules/DestinationDisplaySystem';
import type { DoorController } from '../modules/DoorController';
import { GAME_MODES, type GameModeSystem } from '../modules/GameModeSystem';
import type { LiverySystem } from '../modules/LiverySystem';
import type { MP3PlayerSystem } from '../modules/MP3PlayerSystem';
import type { PhysicsSystem } from '../modules/PhysicsSystem';
import type { RouteSystem } from '../modules/RouteSystem';
import type { SaveSystem } from '../modules/SaveSystem';
import type { VehicleIdentitySystem } from '../modules/VehicleIdentitySystem';
import type { WeatherSystem } from '../modules/WeatherSystem';

export type HubTab = 'config' | 'led' | 'fleet' | 'routes' | 'bakucard' | 'mp3' | 'depot' | 'modes';

export interface SimulatorBridge {
  busDb: BusDatabase;
  liverySystem: LiverySystem;
  identitySystem: VehicleIdentitySystem;
  displaySystem: DestinationDisplaySystem;
  doorController: DoorController;
  bakuCardSystem: BakuCardSystem;
  mp3System: MP3PlayerSystem;
  routeSystem: RouteSystem;
  physicsSystem: PhysicsSystem;
  weatherSystem: WeatherSystem;
  depotSystem: DepotSystem;
  gameModeSystem: GameModeSystem;
  saveSystem: SaveSystem;
  getCurrentModel: () => BusModelSpec;
  getInteriorConfig: () => InteriorConfig;
  getGraphicsQuality: () => GraphicsQuality;
  getTouchOverride: () => 'auto' | 'on' | 'off';
  getSoundVolume: () => number;
  getCameraMode: () => CameraMode;
  selectBusModel: (modelId: string, inspectCamera?: boolean) => void;
  applyVerifiedPreset: (presetId: string) => void;
  updateIdentityAndRebuild: (patch: Partial<VehicleIdentity>) => void;
  updateInteriorAndRebuild: (patch: Partial<InteriorConfig>) => void;
  updateDoorConfigAndRebuild: (patch: Partial<DoorSystemConfig>, rebuildNeeded: boolean) => void;
  selectRoute: (routeId: string, teleport?: boolean) => void;
  toggleRouteDirection: () => void;
  setGameMode: (mode: GameMode) => void;
  setCameraMode: (mode: CameraMode) => void;
  setWeather: (weather: WeatherType) => void;
  setTimePreset: (preset: TimeOfDayPreset) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setTouchOverride: (mode: 'auto' | 'on' | 'off') => void;
  setSoundVolume: (v: number) => void;
  teleportToDepotZone: (zoneId: 'ev_charger' | 'fuel_cng' | 'bus_wash' | 'maintenance' | 'parking') => void;
  runDepotService: (action: 'charge_or_fuel' | 'wash' | 'repair') => void;
  saveCurrentPreset: (name: string) => void;
  loadPreset: (presetId: string) => void;
  deletePreset: (presetId: string) => void;
  saveGameToStorage: () => void;
  exportSaveFile: () => void;
  importSaveJson: (raw: string) => boolean;
  notify: (msg: string) => void;
}

export class HubModalController {
  private dialog: HTMLDialogElement;
  private bodyEl: HTMLElement;
  private tabButtons: NodeListOf<HTMLButtonElement>;
  private activeTab: HubTab = 'config';
  private bridge: SimulatorBridge;

  // Fleet Explorer filter state
  private fleetFilter = {
    manufacturer: 'all',
    category: 'all' as BusCategory | 'all',
    propulsion: 'all' as PropulsionType | 'all',
    era: 'all' as 'modern' | 'classic' | 'historical' | 'all',
    verifiedOnly: false,
    search: '',
  };

  constructor(bridge: SimulatorBridge) {
    this.bridge = bridge;
    this.dialog = document.getElementById('hub-dialog') as HTMLDialogElement;
    this.bodyEl = document.getElementById('hub-dialog-body') as HTMLElement;
    this.tabButtons = document.querySelectorAll('.tab-btn') as NodeListOf<HTMLButtonElement>;

    this.bindDialogChrome();
    this.setupClosedByFallback();
  }

  private bindDialogChrome(): void {
    document.getElementById('btn-close-hub')?.addEventListener('click', () => this.close());
    this.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as HubTab;
        if (tab) this.switchTab(tab);
      });
    });

    document.querySelectorAll('[data-open-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        const tab = (el as HTMLElement).dataset.openTab as HubTab;
        this.open(tab || 'config');
      });
    });
  }

  /**
   * Modern Web Guidance fallback for browsers without native <dialog closedby="any">
   */
  private setupClosedByFallback(): void {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = this.dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      this.dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      this.dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) this.close();
      });
    }
  }

  open(tab: HubTab = 'config'): void {
    this.activeTab = tab;
    this.updateTabButtons();
    this.renderActiveTab();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  close(): void {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  switchTab(tab: HubTab): void {
    this.activeTab = tab;
    this.updateTabButtons();
    this.renderActiveTab();
  }

  private updateTabButtons(): void {
    this.tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === this.activeTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  renderActiveTab(): void {
    switch (this.activeTab) {
      case 'config':
        this.renderConfigTab();
        break;
      case 'led':
        this.renderLedTab();
        break;
      case 'fleet':
        this.renderFleetTab();
        break;
      case 'routes':
        this.renderRoutesTab();
        break;
      case 'bakucard':
        this.renderBakuCardTab();
        break;
      case 'mp3':
        this.renderMp3Tab();
        break;
      case 'depot':
        this.renderDepotTab();
        break;
      case 'modes':
        this.renderModesTab();
        break;
    }
  }

  // ==================== TAB 1: BUS CONFIGURATION EDITOR ====================
  private renderConfigTab(): void {
    const model = this.bridge.getCurrentModel();
    const id = this.bridge.identitySystem.getIdentity();
    const doorCfg = this.bridge.doorController.getConfig();
    const interior = this.bridge.getInteriorConfig();
    const allModels = this.bridge.busDb.getAll();
    const liveries = this.bridge.liverySystem.getAll();
    const verifiedUnits = this.bridge.identitySystem.getVerifiedPresets();
    const presets = this.bridge.saveSystem.getPresets();

    this.bodyEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2>1. Модель, Vehicle Identity и Раскраска</h2>
          <div class="field">
            <label for="cfg-model">Модель автобуса (изменения мгновенно в 3D)</label>
            <select id="cfg-model">
              ${allModels.map((m) => `<option value="${m.id}" ${m.id === model.id ? 'selected' : ''}>${m.displayName}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="cfg-verified-unit">Реальные подтверждённые борта Баку (TransPhoto / BusCloud)</label>
            <select id="cfg-verified-unit">
              <option value="">— Выбрать реальный экземпляр Баку —</option>
              ${verifiedUnits.map((u) => `<option value="${u.id}">#${u.boardNumber} • ${u.registrationPlate} (${u.carrier} — ${u.depot})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="cfg-livery">Раскраска / Схема перевозчика</label>
            <select id="cfg-livery">
              ${liveries.map((l) => `<option value="${l.id}" ${l.id === id.liveryId ? 'selected' : ''}>${l.name}</option>`).join('')}
            </select>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="cfg-board">Бортовой номер</label>
              <input type="text" id="cfg-board" value="${this.esc(id.boardNumber)}" maxlength="8" />
            </div>
            <div class="field">
              <label for="cfg-plate">Госномер ${id.plateVerified ? '<span class="badge confirmed">Реальный</span>' : '<span class="badge historical">Пользовательский</span>'}</label>
              <input type="text" id="cfg-plate" value="${this.esc(id.registrationPlate)}" maxlength="12" />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="cfg-logo">Надпись / Логотип на борту</label>
              <input type="text" id="cfg-logo" value="${this.esc(id.logoText)}" maxlength="24" />
            </div>
            <div class="field">
              <label for="cfg-ad">Рекламный баннер на борту (опционально)</label>
              <input type="text" id="cfg-ad" value="${this.esc(id.adBannerText)}" placeholder="Напр. BAKU FORMULA 1 / VISIT AZERBAIJAN" maxlength="34" />
            </div>
          </div>
          <div class="field-inline">
            <label><input type="checkbox" id="cfg-decals" ${id.decalsEnabled ? 'checked' : ''} /> Наклейки BakıKART / Wi-Fi</label>
            <button type="button" class="btn primary" id="btn-apply-identity">Применить к 3D-модели</button>
          </div>
        </div>

        <div class="card">
          <h2>2. Конструкция и настройки дверей</h2>
          <div class="field">
            <label for="cfg-door-mech">Механизм и направление движения створок (меняет реальную 3D-анимацию!)</label>
            <select id="cfg-door-mech">
              <option value="inward_gliding" ${doorCfg.mechanism === 'inward_gliding' ? 'selected' : ''}>Поворотно-сдвижные внутрь (Inward-Gliding — BakuBus)</option>
              <option value="outward_swing" ${doorCfg.mechanism === 'outward_swing' ? 'selected' : ''}>Распашные наружу (Outward-Swing)</option>
              <option value="plug_sliding" ${doorCfg.mechanism === 'plug_sliding' ? 'selected' : ''}>Прислонно-сдвижные (Plug-Sliding — BYD B12 / Crealis)</option>
              <option value="bifold" ${doorCfg.mechanism === 'bifold' ? 'selected' : ''}>Складные гармошкой (Bi-Fold — Daewoo / Otoyol)</option>
            </select>
          </div>
          <div class="field">
            <label for="cfg-door-side">Сторона открывания дверей</label>
            <select id="cfg-door-side">
              <option value="right" ${doorCfg.side === 'right' ? 'selected' : ''}>Правая сторона (Стандарт Баку)</option>
              <option value="left" ${doorCfg.side === 'left' ? 'selected' : ''}>Левая сторона (BRT / островная платформа)</option>
              <option value="both" ${doorCfg.side === 'both' ? 'selected' : ''}>Обе стороны (Двусторонний тест)</option>
            </select>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="cfg-door-speed">Скорость открывания (${doorCfg.openSpeed.toFixed(1)}x)</label>
              <input type="range" id="cfg-door-speed" min="0.5" max="2.5" step="0.1" value="${doorCfg.openSpeed}" />
            </div>
            <div class="field">
              <label for="cfg-door-delay">Задержка автозакрытия (${doorCfg.autoCloseDelaySec.toFixed(0)} сек)</label>
              <input type="range" id="cfg-door-delay" min="2" max="15" step="1" value="${doorCfg.autoCloseDelaySec}" />
            </div>
          </div>
          <div class="field-inline">
            <label><input type="checkbox" id="cfg-door-auto" ${doorCfg.autoMode ? 'checked' : ''} /> Авторежим на остановках</label>
            <label><input type="checkbox" id="cfg-door-interlock" ${doorCfg.interlockEnabled ? 'checked' : ''} /> Блокировка хода при открытых дверях</label>
            <label><input type="checkbox" id="cfg-door-lights" ${doorCfg.entryLightsEnabled ? 'checked' : ''} /> Подсветка входа</label>
          </div>
          <div class="field-inline">
            <button type="button" class="btn info" id="btn-test-open-all">Открыть все двери</button>
            <button type="button" class="btn" id="btn-test-close-all">Закрыть все двери</button>
          </div>
        </div>

        <div class="card">
          <h2>3. Салон и освещение</h2>
          <div class="grid-2">
            <div class="field">
              <label for="cfg-seat-color">Цвет пассажирских сидений</label>
              <input type="color" id="cfg-seat-color" value="${interior.seatColor}" />
            </div>
            <div class="field">
              <label for="cfg-pole-color">Цвет поручней</label>
              <input type="color" id="cfg-pole-color" value="${interior.handrailColor}" />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="cfg-cabin-bright">Яркость салона (${Math.round(interior.cabinLightIntensity * 100)}%)</label>
              <input type="range" id="cfg-cabin-bright" min="0" max="1.5" step="0.1" value="${interior.cabinLightIntensity}" />
            </div>
            <div class="field">
              <label for="cfg-hl-tint">Оттенок фар</label>
              <select id="cfg-hl-tint">
                <option value="cool_led" ${interior.headlightTint === 'cool_led' ? 'selected' : ''}>Холодный LED (BYD / BMC)</option>
                <option value="warm_halogen" ${interior.headlightTint === 'warm_halogen' ? 'selected' : ''}>Тёплый галоген (Daewoo / Otoyol)</option>
                <option value="xenon_blue" ${interior.headlightTint === 'xenon_blue' ? 'selected' : ''}>Ксенон Blue-White</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn success" id="btn-apply-interior">Обновить 3D-салон</button>
        </div>

        <div class="card">
          <h2>4. Сохранение конфигураций автобуса</h2>
          <div class="field-inline">
            <input type="text" id="cfg-preset-name" placeholder="Название пресета (напр. Мой BYD №5)" style="flex:1" />
            <button type="button" class="btn success" id="btn-save-preset">💾 Сохранить пресет</button>
          </div>
          <div class="playlist-list">
            ${
              presets.length === 0
                ? '<div style="color:var(--text-muted);font-size:0.8rem">Пока нет сохранённых пресетов. Настройте автобус и нажмите «Сохранить пресет».</div>'
                : presets
                    .map(
                      (p) => `
                  <div class="playlist-item">
                    <div><strong>${this.esc(p.name)}</strong><div style="font-size:0.72rem;color:var(--text-muted)">${p.identity.manufacturer} ${p.identity.model} • #${p.identity.boardNumber} • Маршрут ${p.display.routeNumber}</div></div>
                    <div class="field-inline" style="margin:0">
                      <button type="button" class="btn info" data-load-preset="${p.id}">Загрузить</button>
                      <button type="button" class="btn" data-del-preset="${p.id}">✕</button>
                    </div>
                  </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById('cfg-model')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      this.bridge.selectBusModel(val, false);
      this.renderConfigTab();
    });

    document.getElementById('cfg-verified-unit')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      if (val) {
        this.bridge.applyVerifiedPreset(val);
        this.renderConfigTab();
      }
    });

    document.getElementById('btn-apply-identity')?.addEventListener('click', () => {
      const liveryId = (document.getElementById('cfg-livery') as HTMLSelectElement).value;
      const boardNumber = (document.getElementById('cfg-board') as HTMLInputElement).value.trim() || id.boardNumber;
      const registrationPlate = (document.getElementById('cfg-plate') as HTMLInputElement).value.trim() || id.registrationPlate;
      const logoText = (document.getElementById('cfg-logo') as HTMLInputElement).value.trim();
      const adBannerText = (document.getElementById('cfg-ad') as HTMLInputElement).value.trim();
      const decalsEnabled = (document.getElementById('cfg-decals') as HTMLInputElement).checked;
      this.bridge.updateIdentityAndRebuild({
        liveryId,
        boardNumber,
        registrationPlate,
        logoText,
        adBannerText,
        decalsEnabled,
      });
      this.bridge.notify(`Обновлено: #${boardNumber} • ${registrationPlate}`);
      this.renderConfigTab();
    });

    document.getElementById('cfg-livery')?.addEventListener('change', (e) => {
      this.bridge.updateIdentityAndRebuild({ liveryId: (e.target as HTMLSelectElement).value });
    });

    const syncDoor = (rebuild: boolean) => {
      const mechanism = (document.getElementById('cfg-door-mech') as HTMLSelectElement).value as DoorMechanism;
      const side = (document.getElementById('cfg-door-side') as HTMLSelectElement).value as DoorSide;
      const openSpeed = parseFloat((document.getElementById('cfg-door-speed') as HTMLInputElement).value);
      const autoCloseDelaySec = parseFloat((document.getElementById('cfg-door-delay') as HTMLInputElement).value);
      const autoMode = (document.getElementById('cfg-door-auto') as HTMLInputElement).checked;
      const interlockEnabled = (document.getElementById('cfg-door-interlock') as HTMLInputElement).checked;
      const entryLightsEnabled = (document.getElementById('cfg-door-lights') as HTMLInputElement).checked;
      this.bridge.updateDoorConfigAndRebuild(
        { mechanism, side, openSpeed, autoCloseDelaySec, autoMode, interlockEnabled, entryLightsEnabled },
        rebuild
      );
    };

    document.getElementById('cfg-door-mech')?.addEventListener('change', () => syncDoor(false));
    document.getElementById('cfg-door-side')?.addEventListener('change', () => syncDoor(true));
    document.getElementById('cfg-door-speed')?.addEventListener('change', () => { syncDoor(false); this.renderConfigTab(); });
    document.getElementById('cfg-door-delay')?.addEventListener('change', () => { syncDoor(false); this.renderConfigTab(); });
    document.getElementById('cfg-door-auto')?.addEventListener('change', () => syncDoor(false));
    document.getElementById('cfg-door-interlock')?.addEventListener('change', () => syncDoor(false));
    document.getElementById('cfg-door-lights')?.addEventListener('change', () => syncDoor(false));

    document.getElementById('btn-test-open-all')?.addEventListener('click', () => {
      this.bridge.doorController.openAll(0);
      this.bridge.notify('Все двери открываются (проверьте 3D-анимацию)');
    });
    document.getElementById('btn-test-close-all')?.addEventListener('click', () => {
      this.bridge.doorController.closeAll();
      this.bridge.notify('Все двери закрываются');
    });

    document.getElementById('btn-apply-interior')?.addEventListener('click', () => {
      const seatColor = (document.getElementById('cfg-seat-color') as HTMLInputElement).value;
      const handrailColor = (document.getElementById('cfg-pole-color') as HTMLInputElement).value;
      const cabinLightIntensity = parseFloat((document.getElementById('cfg-cabin-bright') as HTMLInputElement).value);
      const headlightTint = (document.getElementById('cfg-hl-tint') as HTMLSelectElement).value as InteriorConfig['headlightTint'];
      this.bridge.updateInteriorAndRebuild({ seatColor, handrailColor, cabinLightIntensity, headlightTint });
      this.bridge.notify('Интерьер и освещение обновлены в 3D!');
    });

    document.getElementById('btn-save-preset')?.addEventListener('click', () => {
      const name = (document.getElementById('cfg-preset-name') as HTMLInputElement).value.trim() || `Пресет ${model.model} #${id.boardNumber}`;
      this.bridge.saveCurrentPreset(name);
      this.renderConfigTab();
    });

    this.bodyEl.querySelectorAll('[data-load-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.bridge.loadPreset((btn as HTMLElement).dataset.loadPreset!);
        this.renderConfigTab();
      });
    });

    this.bodyEl.querySelectorAll('[data-del-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.bridge.deletePreset((btn as HTMLElement).dataset.delPreset!);
        this.renderConfigTab();
      });
    });
  }

  // ==================== TAB 2: ELECTRONIC LED DESTINATION DISPLAYS ====================
  private renderLedTab(): void {
    const cfg = this.bridge.displaySystem.getConfig();
    this.bodyEl.innerHTML = `
      <div class="led-preview-box">
        <div style="font-size:0.74rem;color:var(--text-muted)">ЖИВОЙ ПРЕДПРОСМОТР ПЕРЕДНЕГО LED-ТАБЛО (СИНХРОНИЗИРОВАН С 3D-АВТОБУСОМ)</div>
        <canvas id="led-live-preview" class="led-preview-canvas" width="1024" height="192"></canvas>
      </div>
      <div class="grid-2">
        <div class="card">
          <h2>Номер маршрута и направление</h2>
          <div class="grid-2">
            <div class="field">
              <label for="led-route">Номер маршрута (напр. 5, 1, 7A, M5, H1)</label>
              <input type="text" id="led-route" value="${this.esc(cfg.routeNumber)}" maxlength="6" />
            </div>
            <div class="field">
              <label for="led-lang">Язык табло</label>
              <select id="led-lang">
                <option value="bilingual" ${cfg.language === 'bilingual' ? 'selected' : ''}>Двуязычный (AZ + EN)</option>
                <option value="az" ${cfg.language === 'az' ? 'selected' : ''}>Azərbaycan dili (AZ)</option>
                <option value="en" ${cfg.language === 'en' ? 'selected' : ''}>English (EN)</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="led-orig-az">Начальная (AZ)</label>
              <input type="text" id="led-orig-az" value="${this.esc(cfg.originAz)}" />
            </div>
            <div class="field">
              <label for="led-dest-az">Конечная (AZ)</label>
              <input type="text" id="led-dest-az" value="${this.esc(cfg.destinationAz)}" />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="led-orig-en">Origin (EN)</label>
              <input type="text" id="led-orig-en" value="${this.esc(cfg.originEn)}" />
            </div>
            <div class="field">
              <label for="led-dest-en">Destination (EN)</label>
              <input type="text" id="led-dest-en" value="${this.esc(cfg.destinationEn)}" />
            </div>
          </div>
          <div class="field-inline">
            <button type="button" class="btn info" id="btn-led-flip">⇄ Развернуть направление (${cfg.direction === 'outbound' ? 'Туда' : 'Обратно'})</button>
            <button type="button" class="btn primary" id="btn-led-apply">Обновить все 4 табло</button>
          </div>
        </div>

        <div class="card">
          <h2>Стиль LED, яркость и индивидуальные табло</h2>
          <div class="field">
            <label for="led-style">Оформление матрицы</label>
            <select id="led-style">
              <option value="amber_classic" ${cfg.style === 'amber_classic' ? 'selected' : ''}>Янтарный LED (Классика BakuBus)</option>
              <option value="white_modern" ${cfg.style === 'white_modern' ? 'selected' : ''}>Белый LED (Современный Euro-6)</option>
              <option value="rgb_byd" ${cfg.style === 'rgb_byd' ? 'selected' : ''}>RGB Цветной LED (BYD Electric)</option>
              <option value="flipdot_vintage" ${cfg.style === 'flipdot_vintage' ? 'selected' : ''}>Блинкерное табло (Flip-Dot ретро)</option>
            </select>
          </div>
          <div class="grid-3">
            <div class="field">
              <label for="led-bright">Яркость (${Math.round(cfg.brightness * 100)}%)</label>
              <input type="range" id="led-bright" min="0.3" max="1.5" step="0.1" value="${cfg.brightness}" />
            </div>
            <div class="field">
              <label for="led-scale">Размер текста (${Math.round(cfg.textScale * 100)}%)</label>
              <input type="range" id="led-scale" min="0.7" max="1.25" step="0.05" value="${cfg.textScale}" />
            </div>
            <div class="field">
              <label for="led-glow">LED-свечение (${Math.round(cfg.ledGlow * 100)}%)</label>
              <input type="range" id="led-glow" min="0" max="1.5" step="0.1" value="${cfg.ledGlow}" />
            </div>
          </div>
          <div class="field-inline">
            <label><input type="checkbox" id="led-front-on" ${cfg.frontEnabled ? 'checked' : ''} /> Переднее</label>
            <label><input type="checkbox" id="led-rear-on" ${cfg.rearEnabled ? 'checked' : ''} /> Заднее</label>
            <label><input type="checkbox" id="led-side-on" ${cfg.sideEnabled ? 'checked' : ''} /> Боковое</label>
            <label><input type="checkbox" id="led-int-on" ${cfg.interiorEnabled ? 'checked' : ''} /> Внутреннее</label>
          </div>
          <div class="field">
            <label for="led-custom-front">Собственный текст на переднем табло (оставьте пустым для авто)</label>
            <input type="text" id="led-custom-front" value="${this.esc(cfg.customFrontText)}" placeholder="Напр. 28 MAY — KOROĞLU" />
          </div>
        </div>
      </div>
    `;

    const paintPreview = () => {
      const preview = document.getElementById('led-live-preview') as HTMLCanvasElement | null;
      const src = this.bridge.displaySystem.textures.front.image as HTMLCanvasElement | undefined;
      if (preview && src) {
        const ctx = preview.getContext('2d');
        ctx?.drawImage(src, 0, 0, preview.width, preview.height);
      }
    };
    paintPreview();

    const applyLed = () => {
      const patch: Partial<DestinationDisplayConfig> = {
        routeNumber: (document.getElementById('led-route') as HTMLInputElement).value.trim() || '5',
        language: (document.getElementById('led-lang') as HTMLSelectElement).value as DisplayLanguage,
        originAz: (document.getElementById('led-orig-az') as HTMLInputElement).value.trim(),
        destinationAz: (document.getElementById('led-dest-az') as HTMLInputElement).value.trim(),
        originEn: (document.getElementById('led-orig-en') as HTMLInputElement).value.trim(),
        destinationEn: (document.getElementById('led-dest-en') as HTMLInputElement).value.trim(),
        style: (document.getElementById('led-style') as HTMLSelectElement).value as LedStyle,
        brightness: parseFloat((document.getElementById('led-bright') as HTMLInputElement).value),
        textScale: parseFloat((document.getElementById('led-scale') as HTMLInputElement).value),
        ledGlow: parseFloat((document.getElementById('led-glow') as HTMLInputElement).value),
        frontEnabled: (document.getElementById('led-front-on') as HTMLInputElement).checked,
        rearEnabled: (document.getElementById('led-rear-on') as HTMLInputElement).checked,
        sideEnabled: (document.getElementById('led-side-on') as HTMLInputElement).checked,
        interiorEnabled: (document.getElementById('led-int-on') as HTMLInputElement).checked,
        customFrontText: (document.getElementById('led-custom-front') as HTMLInputElement).value,
      };
      this.bridge.displaySystem.setConfig(patch);
      paintPreview();
    };

    document.getElementById('btn-led-apply')?.addEventListener('click', () => {
      applyLed();
      this.bridge.notify('Все 4 электронных LED-табло обновлены!');
    });

    document.getElementById('btn-led-flip')?.addEventListener('click', () => {
      this.bridge.toggleRouteDirection();
      this.renderLedTab();
    });

    ['led-style', 'led-lang', 'led-bright', 'led-scale', 'led-glow', 'led-front-on', 'led-rear-on', 'led-side-on', 'led-int-on'].forEach(
      (id) => document.getElementById(id)?.addEventListener('change', applyLed)
    );
  }

  // ==================== TAB 3: FLEET EXPLORER (39 MODELS) ====================
  private renderFleetTab(): void {
    const manufacturers = this.bridge.busDb.getManufacturers();
    const list = this.bridge.busDb.filter(this.fleetFilter);
    const activeId = this.bridge.getCurrentModel().id;
    const career = this.bridge.gameModeSystem.career;

    this.bodyEl.innerHTML = `
      <div class="card" style="margin-bottom:0.85rem">
        <div class="field-inline">
          <input type="text" id="fl-search" placeholder="Поиск (BYD, BMC, Isuzu, Daewoo, King Long...)" value="${this.esc(this.fleetFilter.search)}" style="flex:1;min-width:190px" />
          <select id="fl-brand">
            <option value="all">Все марки (${manufacturers.length})</option>
            ${manufacturers.map((b) => `<option value="${b}" ${this.fleetFilter.manufacturer === b ? 'selected' : ''}>${b}</option>`).join('')}
          </select>
          <select id="fl-cat">
            <option value="all" ${this.fleetFilter.category === 'all' ? 'selected' : ''}>Все классы</option>
            <option value="city" ${this.fleetFilter.category === 'city' ? 'selected' : ''}>Городские</option>
            <option value="suburban" ${this.fleetFilter.category === 'suburban' ? 'selected' : ''}>Пригородные</option>
            <option value="intercity" ${this.fleetFilter.category === 'intercity' ? 'selected' : ''}>Междугородние</option>
          </select>
          <select id="fl-prop">
            <option value="all" ${this.fleetFilter.propulsion === 'all' ? 'selected' : ''}>Любой привод</option>
            <option value="electric" ${this.fleetFilter.propulsion === 'electric' ? 'selected' : ''}>⚡ Электро (EV)</option>
            <option value="cng" ${this.fleetFilter.propulsion === 'cng' ? 'selected' : ''}>🔵 Газ (CNG)</option>
            <option value="diesel" ${this.fleetFilter.propulsion === 'diesel' ? 'selected' : ''}>⛽ Дизель</option>
          </select>
          <label><input type="checkbox" id="fl-verified" ${this.fleetFilter.verifiedOnly ? 'checked' : ''} /> Только подтверждённые в Баку</label>
        </div>
        <div style="font-size:0.76rem;color:var(--text-muted)">Показано моделей: <strong>${list.length}</strong> из ${this.bridge.busDb.getAll().length} • Баланс карьеры: <strong>${career.balanceAzn.toFixed(0)} AZN</strong></div>
      </div>

      <div class="grid-3">
        ${list
          .map((m) => {
            const vBadge =
              m.verificationStatus === 'confirmed_active'
                ? '<span class="badge confirmed">Подтверждён в Баку</span>'
                : m.verificationStatus === 'confirmed_historical'
                  ? '<span class="badge historical">Исторический Баку</span>'
                  : m.verificationStatus === 'confirmed_procurement'
                    ? '<span class="badge confirmed">Контракт 2026</span>'
                    : '<span class="badge unconfirmed">Неподтверждён в Баку</span>';
            const pBadge = `<span class="badge ${m.propulsion === 'electric' ? 'ev' : m.propulsion}">${m.propulsion.toUpperCase()}</span>`;
            const owned = career.ownedBusIds.includes(m.id) || m.priceAzn === 0;
            const isActive = m.id === activeId;
            return `
              <div class="card" style="${isActive ? 'border-color:#38bdf8' : ''}">
                <div class="field-inline" style="justify-content:space-between;margin-bottom:0.35rem">
                  ${vBadge}
                  ${pBadge}
                </div>
                <h2 style="margin-bottom:0.25rem;color:#f8fafc">${this.esc(m.displayName)}</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.45rem">
                  ${m.defaultCarrier} • ${m.yearsProduced} • ${m.geometry.lengthM}м ${m.geometry.articulated ? '(Гармошка 3 оси)' : ''} • ${m.geometry.doors.length} дв. • ${m.geometry.seatCount + m.geometry.standingCapacity} мест
                </div>
                <p style="font-size:0.73rem;color:#cbd5e1;margin:0 0 0.55rem">${this.esc(m.verificationNote)}</p>
                <div class="field-inline" style="margin:0">
                  <button type="button" class="btn ${isActive ? 'success' : 'primary'}" data-pick-bus="${m.id}">${isActive ? '✓ Активен' : 'Выбрать в 3D'}</button>
                  <button type="button" class="btn info" data-inspect-bus="${m.id}">360° Осмотр</button>
                  ${!owned ? `<button type="button" class="btn" data-buy-bus="${m.id}">Купить ${m.priceAzn} ₼</button>` : ''}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    document.getElementById('fl-search')?.addEventListener('input', (e) => {
      this.fleetFilter.search = (e.target as HTMLInputElement).value;
      this.renderFleetTab();
    });
    document.getElementById('fl-brand')?.addEventListener('change', (e) => {
      this.fleetFilter.manufacturer = (e.target as HTMLSelectElement).value;
      this.renderFleetTab();
    });
    document.getElementById('fl-cat')?.addEventListener('change', (e) => {
      this.fleetFilter.category = (e.target as HTMLSelectElement).value as BusCategory | 'all';
      this.renderFleetTab();
    });
    document.getElementById('fl-prop')?.addEventListener('change', (e) => {
      this.fleetFilter.propulsion = (e.target as HTMLSelectElement).value as PropulsionType | 'all';
      this.renderFleetTab();
    });
    document.getElementById('fl-verified')?.addEventListener('change', (e) => {
      this.fleetFilter.verifiedOnly = (e.target as HTMLInputElement).checked;
      this.renderFleetTab();
    });

    this.bodyEl.querySelectorAll('[data-pick-bus]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.selectBusModel((b as HTMLElement).dataset.pickBus!, false);
        this.close();
      });
    });
    this.bodyEl.querySelectorAll('[data-inspect-bus]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.selectBusModel((b as HTMLElement).dataset.inspectBus!, true);
        this.close();
      });
    });
    this.bodyEl.querySelectorAll('[data-buy-bus]').forEach((b) => {
      b.addEventListener('click', () => {
        const model = this.bridge.busDb.getById((b as HTMLElement).dataset.buyBus!);
        const res = this.bridge.gameModeSystem.purchaseBus(model.id, model.priceAzn);
        this.bridge.notify(res.message);
        this.renderFleetTab();
      });
    });
  }

  // ==================== TAB 4: REAL BAKU ROUTES ====================
  private renderRoutesTab(): void {
    const routes = this.bridge.routeSystem.getAll();
    const active = this.bridge.routeSystem.getActiveRoute();

    this.bodyEl.innerHTML = `
      <div class="grid-2">
        ${routes
          .map((r) => {
            const isActive = r.id === active.id;
            return `
              <div class="card" style="${isActive ? `border-color:${r.color}` : ''}">
                <div class="field-inline" style="justify-content:space-between">
                  <div>
                    <span class="route-badge" style="background:${r.color};margin-right:0.5rem">${r.number}</span>
                    <strong>${this.esc(r.originAz)} ↔ ${this.esc(r.terminusAz)}</strong>
                  </div>
                  <span class="badge confirmed">${r.fareAzn.toFixed(2)} AZN</span>
                </div>
                <div style="font-size:0.75rem;color:var(--text-muted);margin:0.35rem 0">
                  ${r.carrier} • Интервал: ${r.headwayMin} мин • ${r.operatingHours} • Остановок: ${r.stopIds.length}
                </div>
                <div style="font-size:0.74rem;color:#cbd5e1;margin-bottom:0.55rem">
                  ${this.esc(r.nameAz)}
                </div>
                <div class="field-inline" style="margin:0">
                  <button type="button" class="btn ${isActive ? 'success' : 'primary'}" data-start-route="${r.id}">▶ Выйти на маршрут (Телепорт + LED)</button>
                  <button type="button" class="btn" data-set-route-led="${r.id}">Только обновить табло</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-start-route]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.selectRoute((b as HTMLElement).dataset.startRoute!, true);
        this.close();
      });
    });
    this.bodyEl.querySelectorAll('[data-set-route-led]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.selectRoute((b as HTMLElement).dataset.setRouteLed!, false);
        this.renderRoutesTab();
      });
    });
  }

  // ==================== TAB 5: BAKUCARD VIRTUAL PAYMENT & VALIDATORS ====================
  private renderBakuCardTab(): void {
    const cards = this.bridge.bakuCardSystem.getCards();
    const active = this.bridge.bakuCardSystem.getActiveCard();
    const stats = this.bridge.bakuCardSystem.getStats();
    const txs = this.bridge.bakuCardSystem.getTransactions();
    const fare = this.bridge.bakuCardSystem.getCurrentFare();
    const route = this.bridge.routeSystem.getActiveRoute();

    this.bodyEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2>Виртуальный кошелёк BakıKart (Тариф линии №${route.number}: ${fare.toFixed(2)} AZN)</h2>
          <div class="field">
            <label for="bc-active">Активная карта BakıKart</label>
            <select id="bc-active">
              ${cards.map((c) => `<option value="${c.id}" ${c.id === active.id ? 'selected' : ''}>${c.holderName} • ${c.cardNumber} (${c.balanceAzn.toFixed(2)} ₼) ${c.active ? '' : '[ЗАБЛОКИРОВАНА]'}</option>`).join('')}
            </select>
          </div>
          <div style="background:linear-gradient(135deg,#0c2340,#0284c7);border-radius:0.75rem;padding:0.9rem;margin-bottom:0.7rem;border:1px solid #38bdf8">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:1.1rem">BakıKART</strong>
              <span class="badge ${active.active ? 'confirmed' : 'unconfirmed'}">${active.active ? 'АКТИВНА' : 'БЛОК'}</span>
            </div>
            <div style="font-family:monospace;font-size:1.05rem;margin:0.55rem 0;letter-spacing:0.08em">${active.cardNumber}</div>
            <div style="display:flex;justify-content:space-between;font-size:0.84rem">
              <span>${this.esc(active.holderName)} (${active.type})</span>
              <strong style="font-size:1.15rem;color:#fde047">${active.balanceAzn.toFixed(2)} AZN</strong>
            </div>
          </div>
          <div class="field-inline">
            <button type="button" class="btn success" data-topup="1">+1 ₼</button>
            <button type="button" class="btn success" data-topup="5">+5 ₼</button>
            <button type="button" class="btn success" data-topup="10">+10 ₼</button>
            <button type="button" class="btn success" data-topup="20">+20 ₼</button>
            <button type="button" class="btn" id="btn-bc-toggle-block">${active.active ? '🔒 Заблокировать' : '🔓 Разблокировать'}</button>
          </div>
          <div class="field-inline">
            <button type="button" class="btn primary" id="btn-bc-tap-now">📡 Приложить к 3D-валидатору (-${fare.toFixed(2)} ₼)</button>
          </div>
          <hr style="border-color:var(--border-subtle);margin:0.7rem 0" />
          <h2>Создать новую виртуальную BakıKart</h2>
          <div class="field-inline">
            <input type="text" id="bc-new-name" placeholder="Имя владельца" style="flex:1" />
            <select id="bc-new-type">
              <option value="standard">Обычная</option>
              <option value="student">Студенческая (50%)</option>
              <option value="unlimited_monthly">Безлимит (Месяц)</option>
            </select>
            <button type="button" class="btn info" id="btn-bc-create">+ Создать</button>
          </div>
        </div>

        <div class="card">
          <h2>Контроль оплаты и история транзакций</h2>
          <div class="field-inline" style="justify-content:space-between;margin-bottom:0.6rem">
            <span>Оплачено: <strong style="color:#34d399">${stats.paid}</strong></span>
            <span>Отказов: <strong style="color:#f87171">${stats.declined}</strong></span>
            <span>Выручка: <strong style="color:#fde047">${stats.revenueAzn.toFixed(2)} AZN</strong></span>
          </div>
          <div style="max-height:310px;overflow-y:auto">
            <table class="tx-table">
              <thead><tr><th>Время</th><th>Пассажир / Карта</th><th>Маршрут</th><th>Сумма</th><th>Статус</th></tr></thead>
              <tbody>
                ${
                  txs.length === 0
                    ? '<tr><td colspan="5" style="color:var(--text-muted)">Откройте двери на остановке или нажмите «Приложить к 3D-валидатору».</td></tr>'
                    : txs
                        .slice(0, 25)
                        .map(
                          (t) => `
                        <tr>
                          <td>${t.timestamp}</td>
                          <td>${this.esc(t.passengerName || t.cardNumber)}</td>
                          <td>${t.routeNumber}</td>
                          <td>${t.status === 'topup' || t.status === 'card_issued' ? '+' : '-'}${t.amountAzn.toFixed(2)} ₼</td>
                          <td>${t.status === 'accepted' ? '✅ OK' : t.status === 'topup' ? '💰 Пополнение' : t.status === 'card_issued' ? '🆕 Выпуск' : '❌ Отказ'}</td>
                        </tr>`
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('bc-active')?.addEventListener('change', (e) => {
      this.bridge.bakuCardSystem.setActiveCard((e.target as HTMLSelectElement).value);
      this.renderBakuCardTab();
    });
    this.bodyEl.querySelectorAll('[data-topup]').forEach((b) => {
      b.addEventListener('click', () => {
        const amt = parseFloat((b as HTMLElement).dataset.topup!);
        this.bridge.bakuCardSystem.topUpCard(active.id, amt);
        this.bridge.notify(`BakıKart пополнена на +${amt.toFixed(2)} AZN`);
        this.renderBakuCardTab();
      });
    });
    document.getElementById('btn-bc-toggle-block')?.addEventListener('click', () => {
      this.bridge.bakuCardSystem.toggleCardActive(active.id);
      this.renderBakuCardTab();
    });
    document.getElementById('btn-bc-tap-now')?.addEventListener('click', () => {
      const stopName = this.bridge.routeSystem.getCurrentStop()?.nameAz ?? 'Bakı';
      const res = this.bridge.bakuCardSystem.validateCardTap(active.id, route.number, stopName);
      this.bridge.notify(`${res.accepted ? '✅' : '❌'} ${res.reason} (Остаток: ${res.remainingAzn.toFixed(2)} AZN)`);
      this.renderBakuCardTab();
    });
    document.getElementById('btn-bc-create')?.addEventListener('click', () => {
      const name = (document.getElementById('bc-new-name') as HTMLInputElement).value;
      const type = (document.getElementById('bc-new-type') as HTMLSelectElement).value as 'standard' | 'student' | 'unlimited_monthly';
      this.bridge.bakuCardSystem.createVirtualCard(name, type, 5.0);
      this.bridge.notify('Новая виртуальная карта BakıKart создана (5.00 AZN)!');
      this.renderBakuCardTab();
    });
  }

  // ==================== TAB 6: MP3 PLAYER ====================
  private renderMp3Tab(): void {
    const st = this.bridge.mp3System.getState();
    const cur = st.playlist[st.currentTrackIndex];
    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    this.bodyEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2>Салонная аудиосистема (3D Акустика автобуса)</h2>
          <div style="background:#050b16;border:1px solid #38bdf8;border-radius:0.65rem;padding:0.85rem;margin-bottom:0.75rem">
            <div style="font-size:0.72rem;color:#38bdf8">СЕЙЧАС ИГРАЕТ ${st.isPlaying ? '● ВОСПРОИЗВЕДЕНИЕ' : '❚❚ ПАУЗА'}</div>
            <div style="font-size:1.05rem;font-weight:800;margin:0.25rem 0">${this.esc(cur?.title ?? 'Нет трека')}</div>
            <div style="font-size:0.78rem;color:var(--text-muted)">${this.esc(cur?.artist ?? '')} • ${fmt(st.currentTimeSec)} / ${fmt(st.durationSec)}</div>
            <input type="range" id="mp3-seek" min="0" max="${Math.max(1, st.durationSec)}" value="${Math.floor(st.currentTimeSec)}" style="width:100%;margin-top:0.55rem" />
          </div>
          <div class="field-inline">
            <button type="button" class="btn" id="mp3-prev">⏮ Пред.</button>
            <button type="button" class="btn primary" id="mp3-play-pause">${st.isPlaying ? '⏸ Пауза' : '▶ Играть'}</button>
            <button type="button" class="btn" id="mp3-stop">⏹ Стоп</button>
            <button type="button" class="btn" id="mp3-next">⏭ След.</button>
            <button type="button" class="btn ${st.repeat !== 'off' ? 'info' : ''}" id="mp3-repeat">🔁 ${st.repeat.toUpperCase()}</button>
            <button type="button" class="btn ${st.shuffle ? 'info' : ''}" id="mp3-shuffle">🔀 ${st.shuffle ? 'Вкл' : 'Выкл'}</button>
          </div>
          <div class="field">
            <label for="mp3-vol">Громкость динамиков салона (${Math.round(st.volume * 100)}%)</label>
            <input type="range" id="mp3-vol" min="0" max="1" step="0.05" value="${st.volume}" />
          </div>
          <div class="field">
            <label for="mp3-file-input">Импорт собственных локальных MP3 / WAV / OGG файлов</label>
            <input type="file" id="mp3-file-input" accept="audio/*,.mp3,.wav,.ogg,.m4a" multiple />
          </div>
          <p style="font-size:0.74rem;color:var(--text-muted)">Акустика автоматически меняется: чистый объёмный звук внутри кабины/салона и приглушённое звучание снаружи (при открытии дверей музыка слышна на остановке!).</p>
        </div>

        <div class="card">
          <h2>Плейлист (${st.playlist.length})</h2>
          <div class="playlist-list">
            ${st.playlist
              .map(
                (t, idx) => `
              <div class="playlist-item ${idx === st.currentTrackIndex ? 'active' : ''}">
                <div>
                  <strong>${this.esc(t.title)}</strong>
                  <div style="font-size:0.72rem;color:var(--text-muted)">${this.esc(t.artist)} • ${fmt(t.durationSec)}</div>
                </div>
                <div class="field-inline" style="margin:0">
                  <button type="button" class="btn info" data-play-track="${idx}">▶</button>
                  ${t.source === 'local_file' ? `<button type="button" class="btn" data-del-track="${t.id}">✕</button>` : ''}
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('mp3-play-pause')?.addEventListener('click', () => {
      if (st.isPlaying) this.bridge.mp3System.pause();
      else this.bridge.mp3System.play();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-stop')?.addEventListener('click', () => {
      this.bridge.mp3System.stop();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-prev')?.addEventListener('click', () => {
      this.bridge.mp3System.previous();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-next')?.addEventListener('click', () => {
      this.bridge.mp3System.next();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-repeat')?.addEventListener('click', () => {
      this.bridge.mp3System.cycleRepeat();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-shuffle')?.addEventListener('click', () => {
      this.bridge.mp3System.toggleShuffle();
      this.renderMp3Tab();
    });
    document.getElementById('mp3-vol')?.addEventListener('input', (e) => {
      this.bridge.mp3System.setVolume(parseFloat((e.target as HTMLInputElement).value));
    });
    document.getElementById('mp3-seek')?.addEventListener('change', (e) => {
      this.bridge.mp3System.seek(parseFloat((e.target as HTMLInputElement).value));
      this.renderMp3Tab();
    });
    document.getElementById('mp3-file-input')?.addEventListener('change', (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        const added = this.bridge.mp3System.importLocalFiles(files);
        this.bridge.notify(`Импортировано аудиофайлов: ${added.length}`);
        this.renderMp3Tab();
      }
    });
    this.bodyEl.querySelectorAll('[data-play-track]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.mp3System.selectTrack(parseInt((b as HTMLElement).dataset.playTrack!, 10), true);
        this.renderMp3Tab();
      });
    });
    this.bodyEl.querySelectorAll('[data-del-track]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.mp3System.removeTrack((b as HTMLElement).dataset.delTrack!);
        this.renderMp3Tab();
      });
    });
  }

  // ==================== TAB 7: BAKUBUS ZIG DEPOT ====================
  private renderDepotTab(): void {
    const pState = this.bridge.physicsSystem.getState();
    const career = this.bridge.gameModeSystem.career;
    const model = this.bridge.getCurrentModel();
    const zones = this.bridge.depotSystem.getZones();

    this.bodyEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2>BakuBus Zığ Electric & CNG Bus Depot</h2>
          <p style="font-size:0.8rem;color:#cbd5e1;margin-top:0">Переместитесь к любой сервисной станции депо или проведите обслуживание текущего автобуса <strong>${this.esc(model.displayName)}</strong>:</p>
          <div class="field-inline" style="flex-direction:column;align-items:stretch">
            ${zones
              .map(
                (z) => `<button type="button" class="btn info" data-depot-tp="${z.id}">📍 Подъехать: ${this.esc(z.label)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="card">
          <h2>Состояние автобуса и быстрое обслуживание</h2>
          <div style="font-size:0.84rem;display:grid;gap:0.5rem;margin-bottom:0.85rem">
            <div>${model.propulsion === 'electric' ? '⚡ Заряд батареи (BYD/EV)' : `⛽ Топливо (${model.propulsion.toUpperCase()})`}: <strong>${Math.round(pState.energyPercent)}%</strong></div>
            <div>💨 Давление пневмосистемы: <strong>${pState.airPressureBar.toFixed(1)} bar</strong></div>
            <div>🚿 Чистота кузова: <strong>${Math.round((1 - career.busDirtiness) * 100)}%</strong></div>
            <div>🔧 Техническое состояние: <strong>${Math.round((1 - career.busWear) * 100)}%</strong></div>
          </div>
          <div class="field-inline">
            <button type="button" class="btn success" data-depot-svc="charge_or_fuel">${model.propulsion === 'electric' ? '⚡ Зарядить до 100%' : '⛽ Заправить до 100%'}</button>
            <button type="button" class="btn info" data-depot-svc="wash">🚿 Помыть автобус</button>
            <button type="button" class="btn primary" data-depot-svc="repair">🔧 Провести ТО</button>
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-depot-tp]').forEach((b) => {
      b.addEventListener('click', () => {
        const zId = (b as HTMLElement).dataset.depotTp as 'ev_charger' | 'fuel_cng' | 'bus_wash' | 'maintenance' | 'parking';
        this.bridge.teleportToDepotZone(zId);
        this.close();
      });
    });
    this.bodyEl.querySelectorAll('[data-depot-svc]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = (b as HTMLElement).dataset.depotSvc as 'charge_or_fuel' | 'wash' | 'repair';
        this.bridge.runDepotService(act);
        this.renderDepotTab();
      });
    });
  }

  // ==================== TAB 8: MODES, WEATHER, CAMERAS, GRAPHICS, SAVE ====================
  private renderModesTab(): void {
    const activeMode = this.bridge.gameModeSystem.getMode();
    const curWeather = this.bridge.weatherSystem.getWeather();
    const curTime = this.bridge.weatherSystem.getTimePreset();
    const curCam = this.bridge.getCameraMode();
    const curQuality = this.bridge.getGraphicsQuality();
    const touchOverride = this.bridge.getTouchOverride();
    const vol = this.bridge.getSoundVolume();

    this.bodyEl.innerHTML = `
      <div class="card" style="margin-bottom:0.85rem">
        <h2>Игровые режимы (8 режимов)</h2>
        <div class="grid-3">
          ${GAME_MODES.map(
            (gm) => `
            <div class="card" style="${gm.id === activeMode ? 'border-color:#10b981' : ''}">
              <h2 style="color:#f8fafc;margin-bottom:0.2rem">${gm.title}</h2>
              <div style="font-size:0.72rem;color:#38bdf8;margin-bottom:0.35rem">${gm.subtitle}</div>
              <p style="font-size:0.73rem;color:#cbd5e1;margin:0 0 0.55rem">${gm.description}</p>
              <button type="button" class="btn ${gm.id === activeMode ? 'success' : 'primary'}" data-set-mode="${gm.id}">${gm.id === activeMode ? '✓ Активен' : 'Запустить режим'}</button>
            </div>`
          ).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h2>Погода, время суток и камеры</h2>
          <div class="field-inline">
            ${(['dawn', 'day', 'sunset', 'night'] as TimeOfDayPreset[])
              .map(
                (t) => `<button type="button" class="btn ${curTime === t ? 'info' : ''}" data-set-time="${t}">${t === 'dawn' ? '🌅 Рассвет' : t === 'day' ? '☀ День' : t === 'sunset' ? '🌇 Закат' : '🌙 Ночь'}</button>`
              )
              .join('')}
          </div>
          <div class="field-inline">
            ${(['clear', 'cloudy', 'fog', 'rain'] as WeatherType[])
              .map(
                (w) => `<button type="button" class="btn ${curWeather === w ? 'info' : ''}" data-set-weather="${w}">${w === 'clear' ? '🌤 Ясно' : w === 'cloudy' ? '☁ Облачно' : w === 'fog' ? '🌫 Туман' : '🌧 Дождь'}</button>`
              )
              .join('')}
          </div>
          <div class="field">
            <label for="opt-cam">Активная камера (8 ракурсов)</label>
            <select id="opt-cam">
              ${CAMERA_MODES_ORDER.map((cm) => `<option value="${cm}" ${cm === curCam ? 'selected' : ''}>${CAMERA_MODE_LABELS[cm]}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="card">
          <h2>Графика ПК / Android и Сохранение</h2>
          <div class="grid-2">
            <div class="field">
              <label for="opt-quality">Качество графики</label>
              <select id="opt-quality">
                <option value="ultra" ${curQuality === 'ultra' ? 'selected' : ''}>Ultra (ПК WebGL2)</option>
                <option value="high" ${curQuality === 'high' ? 'selected' : ''}>High (ПК)</option>
                <option value="medium" ${curQuality === 'medium' ? 'selected' : ''}>Medium (Ноутбук / Планшет)</option>
                <option value="mobile" ${curQuality === 'mobile' ? 'selected' : ''}>Mobile (Оптимизация Android)</option>
              </select>
            </div>
            <div class="field">
              <label for="opt-touch">Сенсорные педали Android</label>
              <select id="opt-touch">
                <option value="auto" ${touchOverride === 'auto' ? 'selected' : ''}>Авто (для сенсорных экранов)</option>
                <option value="on" ${touchOverride === 'on' ? 'selected' : ''}>Всегда включены</option>
                <option value="off" ${touchOverride === 'off' ? 'selected' : ''}>Выключены (Клавиатура)</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="opt-sound-vol">Громкость двигателя и эффектов (${Math.round(vol * 100)}%)</label>
            <input type="range" id="opt-sound-vol" min="0" max="1" step="0.05" value="${vol}" />
          </div>
          <div class="field-inline">
            <button type="button" class="btn success" id="btn-save-now">💾 Сохранить игру</button>
            <button type="button" class="btn info" id="btn-export-save">⬇ Экспорт JSON</button>
            <label class="btn" style="display:inline-flex;align-items:center">⬆ Импорт JSON<input type="file" id="inp-import-save" accept=".json" style="display:none" /></label>
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-set-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.setGameMode((b as HTMLElement).dataset.setMode as GameMode);
        this.close();
      });
    });
    this.bodyEl.querySelectorAll('[data-set-time]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.setTimePreset((b as HTMLElement).dataset.setTime as TimeOfDayPreset);
        this.renderModesTab();
      });
    });
    this.bodyEl.querySelectorAll('[data-set-weather]').forEach((b) => {
      b.addEventListener('click', () => {
        this.bridge.setWeather((b as HTMLElement).dataset.setWeather as WeatherType);
        this.renderModesTab();
      });
    });
    document.getElementById('opt-cam')?.addEventListener('change', (e) => {
      this.bridge.setCameraMode((e.target as HTMLSelectElement).value as CameraMode);
    });
    document.getElementById('opt-quality')?.addEventListener('change', (e) => {
      this.bridge.setGraphicsQuality((e.target as HTMLSelectElement).value as GraphicsQuality);
    });
    document.getElementById('opt-touch')?.addEventListener('change', (e) => {
      this.bridge.setTouchOverride((e.target as HTMLSelectElement).value as 'auto' | 'on' | 'off');
    });
    document.getElementById('opt-sound-vol')?.addEventListener('input', (e) => {
      this.bridge.setSoundVolume(parseFloat((e.target as HTMLInputElement).value));
    });
    document.getElementById('btn-save-now')?.addEventListener('click', () => this.bridge.saveGameToStorage());
    document.getElementById('btn-export-save')?.addEventListener('click', () => this.bridge.exportSaveFile());
    document.getElementById('inp-import-save')?.addEventListener('change', (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      f.text().then((txt) => {
        const ok = this.bridge.importSaveJson(txt);
        this.bridge.notify(ok ? 'Сохранение успешно импортировано!' : 'Ошибка формата JSON');
        this.renderModesTab();
      });
    });
  }

  private esc(s: string): string {
    return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch);
  }
}
