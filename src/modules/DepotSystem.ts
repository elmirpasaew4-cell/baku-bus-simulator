import type { BusModelSpec, CareerState } from '../types/simulator';
import type { BakuMapSystem, DepotZone } from './BakuMapSystem';
import type { PhysicsSystem } from './PhysicsSystem';

export interface DepotServiceStatus {
  activeZone: DepotZone | null;
  chargingActive: boolean;
  refuelingActive: boolean;
  washingActive: boolean;
  repairingActive: boolean;
  statusMessage: string;
}

export class DepotSystem {
  private map: BakuMapSystem;
  private status: DepotServiceStatus = {
    activeZone: null,
    chargingActive: false,
    refuelingActive: false,
    washingActive: false,
    repairingActive: false,
    statusMessage: 'Подъедьте к зоне обслуживания в депо Zığ',
  };

  constructor(map: BakuMapSystem) {
    this.map = map;
  }

  getDepotSpawnTransform(zoneId: DepotZone['id'] = 'parking'): { x: number; z: number; heading: number } {
    const z = this.map.depotZones.find((item) => item.id === zoneId) ?? this.map.depotZones[0];
    return { x: z.x, z: z.z, heading: Math.PI };
  }

  getZones(): DepotZone[] {
    return this.map.depotZones;
  }

  getStatus(): DepotServiceStatus {
    return { ...this.status };
  }

  /**
   * Executes real depot operations when bus is parked inside a service bay!
   */
  update(
    dt: number,
    busX: number,
    busZ: number,
    busSpeedKmh: number,
    model: BusModelSpec,
    physics: PhysicsSystem,
    career: CareerState
  ): { dirtyChanged: boolean; message: string | null } {
    const zone = this.map.getActiveDepotZone(busX, busZ);
    this.status.activeZone = zone;
    this.status.chargingActive = false;
    this.status.refuelingActive = false;
    this.status.washingActive = false;
    this.status.repairingActive = false;
    this.map.setBusWashActive(false);

    if (!zone) {
      this.status.statusMessage = 'Вне сервисной зоны депо';
      return { dirtyChanged: false, message: null };
    }

    if (Math.abs(busSpeedKmh) > 2.5) {
      this.status.statusMessage = `${zone.label}: остановите автобус для обслуживания`;
      return { dirtyChanged: false, message: null };
    }

    const pState = physics.getState();

    if (zone.id === 'ev_charger') {
      if (model.propulsion === 'electric') {
        if (pState.energyPercent < 99.8) {
          this.status.chargingActive = true;
          physics.refillEnergy(dt * 14); // Fast 200 kW depot DC charger simulation
          this.status.statusMessage = `⚡ Зарядка BYD/EV: ${Math.round(physics.getState().energyPercent)}% (200 kW DC)`;
        } else {
          this.status.statusMessage = '⚡ Батарея заряжена на 100% — готов к выезду на линию!';
        }
      } else {
        this.status.statusMessage = '⚠ Это станция для электробусов (EV). Используйте зону CNG/Дизель!';
      }
      return { dirtyChanged: false, message: null };
    }

    if (zone.id === 'fuel_cng') {
      if (model.propulsion !== 'electric') {
        if (pState.energyPercent < 99.8) {
          this.status.refuelingActive = true;
          physics.refillEnergy(dt * 18);
          this.status.statusMessage = `⛽ Заправка ${model.propulsion.toUpperCase()}: ${Math.round(physics.getState().energyPercent)}%`;
        } else {
          this.status.statusMessage = '⛽ Бак / баллоны заполнены на 100%!';
        }
      } else {
        this.status.statusMessage = '⚠ Электробусы заряжаются на станции BYD EV!';
      }
      return { dirtyChanged: false, message: null };
    }

    if (zone.id === 'bus_wash') {
      if (career.busDirtiness > 0.02) {
        this.status.washingActive = true;
        this.map.setBusWashActive(true);
        career.busDirtiness = Math.max(0, career.busDirtiness - dt * 0.28);
        this.status.statusMessage = `🚿 Мойка автобуса: чистота ${Math.round((1 - career.busDirtiness) * 100)}%`;
        return { dirtyChanged: career.busDirtiness < 0.03, message: null };
      }
      this.status.statusMessage = '✨ Автобус идеально чистый!';
      return { dirtyChanged: false, message: null };
    }

    if (zone.id === 'maintenance') {
      if (career.busWear > 0.01 || pState.airPressureBar < 8.8) {
        this.status.repairingActive = true;
        career.busWear = Math.max(0, career.busWear - dt * 0.35);
        physics.restoreAirAndTemp();
        this.status.statusMessage = `🔧 Техобслуживание: состояние ${Math.round((1 - career.busWear) * 100)}%`;
      } else {
        this.status.statusMessage = '✅ Техническое состояние 100%, пневматика 9.0 бар';
      }
      return { dirtyChanged: false, message: null };
    }

    this.status.statusMessage = `🅿 Парковка депо Zığ — можно выбрать другой автобус или выехать в город`;
    return { dirtyChanged: false, message: null };
  }

  /**
   * Instant service button for UI convenience when inside Depot mode
   */
  runQuickService(
    action: 'charge_or_fuel' | 'wash' | 'repair',
    physics: PhysicsSystem,
    career: CareerState
  ): string {
    if (action === 'charge_or_fuel') {
      physics.refillEnergy(100);
      return 'Энергия / топливо восстановлены до 100%';
    }
    if (action === 'wash') {
      career.busDirtiness = 0;
      return 'Автобус прошёл автоматическую мойку в депо Zığ';
    }
    career.busWear = 0;
    physics.restoreAirAndTemp();
    return 'Проведено полное ТО: тормоза, пневматика и подвеска в норме';
  }
}
