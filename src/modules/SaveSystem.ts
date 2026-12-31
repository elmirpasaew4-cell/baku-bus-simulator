import type {
  BakuCard,
  BakuCardTransaction,
  BusConfigurationPreset,
  CareerState,
  DestinationDisplayConfig,
  DoorSystemConfig,
  GraphicsQuality,
  InteriorConfig,
  VehicleIdentity,
} from '../types/simulator';
import type { RepeatMode } from './MP3PlayerSystem';

export interface SimulatorSavePayload {
  version: number;
  savedAt: string;
  activeModelId: string;
  activeRouteId: string;
  identity: VehicleIdentity;
  display: DestinationDisplayConfig;
  doors: DoorSystemConfig;
  interior: InteriorConfig;
  presets: BusConfigurationPreset[];
  career: CareerState;
  bakuCard: {
    cards: BakuCard[];
    activeCardId: string;
    transactions: BakuCardTransaction[];
    totalRevenueAzn: number;
  };
  mp3: {
    volume: number;
    repeat: RepeatMode;
    shuffle: boolean;
    currentIndex: number;
  };
  settings: {
    graphicsQuality: GraphicsQuality;
    soundEnabled: boolean;
    soundVolume: number;
    touchControlsOverride: 'auto' | 'on' | 'off';
  };
}

const STORAGE_KEY = 'baku_bus_simulator_ultimate_save_v1';

export class SaveSystem {
  private presets: BusConfigurationPreset[] = [];

  saveAll(payload: SimulatorSavePayload): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  loadAll(): SimulatorSavePayload | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SimulatorSavePayload;
      if (Array.isArray(parsed.presets)) {
        this.presets = parsed.presets;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  getPresets(): BusConfigurationPreset[] {
    return this.presets.map((p) => ({ ...p }));
  }

  savePreset(preset: Omit<BusConfigurationPreset, 'id' | 'savedAt'>): BusConfigurationPreset {
    const entry: BusConfigurationPreset = {
      ...preset,
      id: `preset_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      savedAt: new Date().toISOString(),
    };
    this.presets.unshift(entry);
    if (this.presets.length > 30) this.presets.length = 30;
    return entry;
  }

  deletePreset(id: string): void {
    this.presets = this.presets.filter((p) => p.id !== id);
  }

  exportJson(payload: SimulatorSavePayload): string {
    return JSON.stringify(payload, null, 2);
  }

  parseImportJson(raw: string): SimulatorSavePayload | null {
    try {
      const parsed = JSON.parse(raw) as SimulatorSavePayload;
      if (!parsed || typeof parsed.activeModelId !== 'string') return null;
      return parsed;
    } catch {
      return null;
    }
  }
}
