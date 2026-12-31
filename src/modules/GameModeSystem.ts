import type { CareerState, GameMode } from '../types/simulator';

export interface GameModeInfo {
  id: GameMode;
  title: string;
  subtitle: string;
  description: string;
}

export const GAME_MODES: GameModeInfo[] = [
  {
    id: 'real_route',
    title: 'Real Route (Реальный маршрут)',
    subtitle: 'Движение по реальному графику и остановкам Баку',
    description: 'Выполняйте реальные маршруты AYNA / BakuBus с автонастройкой LED-табло, объявлениями остановок и посадкой пассажиров по BakıKart.',
  },
  {
    id: 'free_roam',
    title: 'Free Roam (Свободная езда)',
    subtitle: 'Весь Баку от Бадамдара и Azneft до Koroğlu и Əhmədli',
    description: 'Свободно исследуйте город, тестируйте физику разных автобусов, открывайте двери, меняйте маршруты и трафареты на лету.',
  },
  {
    id: 'career',
    title: 'Career (Карьера водителя)',
    subtitle: 'Заработок AZN с BakıKart, опыт XP и покупка автопарка',
    description: 'Собирайте оплату с пассажиров, соблюдайте расписание и ПДД, избегайте штрафов за превышение скорости и открывайте новые автобусы.',
  },
  {
    id: 'fleet_explorer',
    title: 'Fleet Explorer (Каталог 3D)',
    subtitle: 'Обзор всех 39+ автобусов Баку с камерой 360°',
    description: 'Сравнивайте 3D-геометрию, крыши, двери, салоны, статусы подтверждения и реальные номера автобусов Баку.',
  },
  {
    id: 'bus_depot',
    title: 'Bus Depot (Депо Zığ)',
    subtitle: 'Зарядка EV, заправка CNG, мойка, техобслуживание и гараж',
    description: 'Обслуживайте свой автопарк на территории бакинского автобусного депо Zığ с зарядками BYD 200 кВт и автомойкой.',
  },
  {
    id: 'historical_fleet',
    title: 'Historical Fleet (Исторический парк)',
    subtitle: 'Легендарный Баку 1990–2015: Daewoo, Otoyol, Mercedes T1, GAZ',
    description: 'Погрузитесь в атмосферу бакинского транспорта прошлых десятилетий с аутентичными раскрасками и классическими дизельными двигателями.',
  },
  {
    id: 'night_driving',
    title: 'Night Driving (Ночной Баку)',
    subtitle: 'Подсветка Flame Towers, фары, ночной Бульвар и H1 24/7',
    description: 'Ночная смена по сверкающему проспекту Гейдара Алиева, Приморскому бульвару и экспрессу H1 с освещением салона.',
  },
  {
    id: 'passenger_simulation',
    title: 'Passenger Simulation (Симуляция пассажиров)',
    subtitle: 'Усиленный пассажиропоток, контроль BakıKart и двери',
    description: 'Фокус на работе с дверями, 3D-валидаторами BakıKart, очередями на остановках, отказом оплаты и комфортом пассажиров.',
  },
];

export class GameModeSystem {
  private currentMode: GameMode = 'real_route';
  public career: CareerState;

  constructor() {
    this.career = {
      balanceAzn: 3500,
      xp: 120,
      level: 1,
      completedStops: 0,
      totalPassengersCarried: 0,
      totalFaresCollectedAzn: 0,
      finesAzn: 0,
      ownedBusIds: [
        'byd_k9ud_b12e01',
        'bmc_procity_12_cng',
        'iveco_urbanway_12_cng',
        'isuzu_citiport_12',
        'daewoo_bs090_new',
        'otoyol_m29',
        'mercedes_t1',
      ],
      busDirtiness: 0.12,
      busWear: 0.05,
    };
  }

  getMode(): GameMode {
    return this.currentMode;
  }

  setMode(mode: GameMode): GameModeInfo {
    this.currentMode = mode;
    return this.getModeInfo(mode);
  }

  getModeInfo(mode: GameMode = this.currentMode): GameModeInfo {
    return GAME_MODES.find((m) => m.id === mode) ?? GAME_MODES[0];
  }

  recordFareCollected(amountAzn: number): void {
    this.career.balanceAzn = Number((this.career.balanceAzn + amountAzn).toFixed(2));
    this.career.totalFaresCollectedAzn = Number((this.career.totalFaresCollectedAzn + amountAzn).toFixed(2));
    this.career.totalPassengersCarried += 1;
    this.addXp(8);
  }

  recordStopCompleted(): void {
    this.career.completedStops += 1;
    this.career.balanceAzn = Number((this.career.balanceAzn + 4.5).toFixed(2));
    this.addXp(25);
  }

  applyFine(amountAzn: number): void {
    this.career.finesAzn = Number((this.career.finesAzn + amountAzn).toFixed(2));
    this.career.balanceAzn = Number(Math.max(0, this.career.balanceAzn - amountAzn).toFixed(2));
  }

  purchaseBus(busId: string, priceAzn: number): { success: boolean; message: string } {
    if (this.career.ownedBusIds.includes(busId)) {
      return { success: true, message: 'Автобус уже в вашем автопарке!' };
    }
    if (this.career.balanceAzn < priceAzn) {
      return {
        success: false,
        message: `Недостаточно средств (нужно ${priceAzn} AZN, у вас ${this.career.balanceAzn.toFixed(2)} AZN)`,
      };
    }
    this.career.balanceAzn = Number((this.career.balanceAzn - priceAzn).toFixed(2));
    this.career.ownedBusIds.push(busId);
    this.addXp(60);
    return { success: true, message: 'Новый автобус добавлен в ваш бакинский парк!' };
  }

  accumulateDrivingWear(distanceKm: number, isRaining: boolean): void {
    this.career.busDirtiness = Math.min(1, this.career.busDirtiness + distanceKm * (isRaining ? 0.08 : 0.025));
    this.career.busWear = Math.min(1, this.career.busWear + distanceKm * 0.012);
  }

  private addXp(points: number): void {
    this.career.xp += points;
    this.career.level = Math.floor(this.career.xp / 250) + 1;
  }

  importCareer(state: Partial<CareerState>): void {
    this.career = { ...this.career, ...state };
  }
}
