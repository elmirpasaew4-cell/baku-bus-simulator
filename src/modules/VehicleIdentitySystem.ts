import type { BusModelSpec, VehicleIdentity } from '../types/simulator';

export interface RealFleetUnitPreset {
  id: string;
  modelId: string;
  carrier: string;
  depot: string;
  boardNumber: string;
  registrationPlate: string;
  year: number;
  liveryId: string;
  routeId: string;
  sourceRef: string;
}

/**
 * Verified real Baku units documented in TransPhoto & BusCloud public registries.
 */
export const VERIFIED_BAKU_UNITS: RealFleetUnitPreset[] = [
  {
    id: 'unit_byd_15500',
    modelId: 'byd_k9ud_b12e01',
    carrier: 'BakuBus MMC',
    depot: 'Zığ Electric Bus Depot',
    boardNumber: '15500',
    registrationPlate: '77-JG-565',
    year: 2023,
    liveryId: 'bakubus_ev_white_green',
    routeId: 'route_5',
    sourceRef: 'https://transphoto.org/vehicle/577266/',
  },
  {
    id: 'unit_byd_67408',
    modelId: 'byd_k9ud_b12e01',
    carrier: 'BakuBus MMC',
    depot: 'Zığ Electric Bus Depot',
    boardNumber: '67408',
    registrationPlate: '77-JP-947',
    year: 2024,
    liveryId: 'bakubus_ev_white_green',
    routeId: 'route_1',
    sourceRef: 'https://transphoto.org/vehicle/602367/',
  },
  {
    id: 'unit_byd_67441',
    modelId: 'byd_k9ud_b12e01',
    carrier: 'BakuBus MMC',
    depot: 'Zığ Electric Bus Depot',
    boardNumber: '67441',
    registrationPlate: '77-JR-658',
    year: 2024,
    liveryId: 'bakubus_ev_white_green',
    routeId: 'route_5',
    sourceRef: 'https://transphoto.org/vehicle/601910/',
  },
  {
    id: 'unit_byd_67540',
    modelId: 'byd_k9ud_b12e01',
    carrier: 'BakuBus MMC',
    depot: 'Zığ Electric Bus Depot',
    boardNumber: '67540',
    registrationPlate: '77-JS-684',
    year: 2024,
    liveryId: 'bakubus_ev_white_green',
    routeId: 'route_2',
    sourceRef: 'https://transphoto.org/vehicle/604735/',
  },
  {
    id: 'unit_byd_67726',
    modelId: 'byd_b12',
    carrier: 'BakuBus MMC',
    depot: 'Albalılıq Electric Bus Depot',
    boardNumber: '67726',
    registrationPlate: '90-JQ-145',
    year: 2025,
    liveryId: 'bakubus_ev_red_modern',
    routeId: 'route_m5',
    sourceRef: 'https://transphoto.org/vehicle/655662/',
  },
  {
    id: 'unit_kinglong_01420',
    modelId: 'king_long_xmq6106g',
    carrier: 'Çinar Trans MMC',
    depot: 'Baku Private Depot',
    boardNumber: '01420',
    registrationPlate: '77-JT-936',
    year: 2024,
    liveryId: 'cinar_trans_white_red',
    routeId: 'route_40',
    sourceRef: 'https://buscloud.org/vehicle/8982/',
  },
  {
    id: 'unit_kinglong_01442',
    modelId: 'king_long_xmq6106g',
    carrier: 'Çinar Trans MMC',
    depot: 'Baku Private Depot',
    boardNumber: '01442',
    registrationPlate: '77-JV-421',
    year: 2025,
    liveryId: 'cinar_trans_white_red',
    routeId: 'route_40',
    sourceRef: 'https://buscloud.org/vehicle/9013/',
  },
  {
    id: 'unit_isuzu_28108',
    modelId: 'isuzu_citibus',
    carrier: 'Vətən-AZ Trans MMC',
    depot: 'Baku',
    boardNumber: '28108',
    registrationPlate: '99-JT-533',
    year: 2018,
    liveryId: 'veten_az_trans',
    routeId: 'route_14',
    sourceRef: 'https://buscloud.org/vehicle/4017/',
  },
  {
    id: 'unit_daewoo_10075',
    modelId: 'daewoo_bs090_new',
    carrier: 'Xaliq Faiqoğlu MMC',
    depot: 'Alatava Production Base',
    boardNumber: '10075',
    registrationPlate: '10-TH-239',
    year: 2011,
    liveryId: 'xaliq_faiqoglu_blue',
    routeId: 'route_65',
    sourceRef: 'https://buscloud.org/vehicle/6060/',
  },
  {
    id: 'unit_daewoo_65100',
    modelId: 'daewoo_bs090_royal_ulsan',
    carrier: 'Menloqq MMC',
    depot: 'Baku',
    boardNumber: '65100',
    registrationPlate: '50-DY-372',
    year: 2012,
    liveryId: 'menloqq_green_white',
    routeId: 'route_88',
    sourceRef: 'https://buscloud.org/vehicle/13498/',
  },
];

export class VehicleIdentitySystem {
  private currentIdentity: VehicleIdentity;

  constructor(initialModel: BusModelSpec) {
    this.currentIdentity = this.createFromModel(initialModel);
  }

  createFromModel(model: BusModelSpec): VehicleIdentity {
    const startYear = parseInt(model.yearsProduced.slice(0, 4), 10) || 2024;
    return {
      manufacturer: model.manufacturer,
      model: model.model,
      modification: model.modification,
      year: startYear,
      carrier: model.defaultCarrier,
      boardNumber: model.defaultBoardNumber,
      registrationPlate: model.defaultPlate,
      plateVerified: model.plateIsVerifiedReal,
      liveryId: model.defaultLiveryId,
      routeId: model.defaultRouteId,
      logoText: model.defaultCarrier.toUpperCase().replace(' MMC', ''),
      decalsEnabled: true,
      adBannerText: '',
      photoReferences: [...model.photoReferences],
    };
  }

  getIdentity(): VehicleIdentity {
    return { ...this.currentIdentity };
  }

  setIdentity(identity: VehicleIdentity): void {
    this.currentIdentity = { ...identity };
  }

  updateIdentity(patch: Partial<VehicleIdentity>): VehicleIdentity {
    // If user edits the registration plate manually, mark it as custom (not falsely verified!)
    const plateChanged =
      patch.registrationPlate !== undefined &&
      patch.registrationPlate !== this.currentIdentity.registrationPlate;
    this.currentIdentity = {
      ...this.currentIdentity,
      ...patch,
      plateVerified: plateChanged ? false : (patch.plateVerified ?? this.currentIdentity.plateVerified),
    };
    return this.getIdentity();
  }

  applyRealUnitPreset(preset: RealFleetUnitPreset, model: BusModelSpec): VehicleIdentity {
    this.currentIdentity = {
      manufacturer: model.manufacturer,
      model: model.model,
      modification: model.modification,
      year: preset.year,
      carrier: preset.carrier,
      boardNumber: preset.boardNumber,
      registrationPlate: preset.registrationPlate,
      plateVerified: true,
      liveryId: preset.liveryId,
      routeId: preset.routeId,
      logoText: preset.carrier.toUpperCase().replace(' MMC', ''),
      decalsEnabled: true,
      adBannerText: '',
      photoReferences: [preset.sourceRef, ...model.photoReferences],
    };
    return this.getIdentity();
  }

  getVerifiedPresets(): RealFleetUnitPreset[] {
    return VERIFIED_BAKU_UNITS;
  }
}
