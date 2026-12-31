export type BusCategory = 'city' | 'suburban' | 'intercity';
export type PropulsionType = 'electric' | 'cng' | 'diesel';
export type VerificationStatus =
  | 'confirmed_active'
  | 'confirmed_historical'
  | 'confirmed_procurement'
  | 'unconfirmed_in_baku';

export type BodyStyle =
  | 'modern_ev_lowfloor'
  | 'turkish_cng_lowfloor'
  | 'french_brt_crealis'
  | 'french_urbanway'
  | 'european_citaro'
  | 'european_man'
  | 'korean_midi_daewoo'
  | 'turkish_midi_isuzu'
  | 'chinese_modern_city'
  | 'intercity_coach'
  | 'minibus_sprinter'
  | 'vintage_van_t1'
  | 'vintage_midi_otoyol';

export type DoorMechanism = 'inward_gliding' | 'outward_swing' | 'plug_sliding' | 'bifold';
export type DoorSide = 'right' | 'left' | 'both';
export type LedStyle = 'amber_classic' | 'white_modern' | 'rgb_byd' | 'flipdot_vintage';
export type DisplayLanguage = 'az' | 'en' | 'bilingual';
export type WeatherType = 'clear' | 'cloudy' | 'fog' | 'rain';
export type TimeOfDayPreset = 'dawn' | 'day' | 'sunset' | 'night';
export type CameraMode =
  | 'first_person'
  | 'cabin'
  | 'exterior'
  | 'side'
  | 'rear'
  | 'saloon'
  | 'free'
  | 'inspect';
export type GameMode =
  | 'free_roam'
  | 'career'
  | 'real_route'
  | 'fleet_explorer'
  | 'bus_depot'
  | 'historical_fleet'
  | 'night_driving'
  | 'passenger_simulation';
export type GraphicsQuality = 'ultra' | 'high' | 'medium' | 'mobile';

export interface DoorSpec {
  id: number;
  label: string;
  zOffset: number; // along bus length (+ front, - rear), relative to front body or articulated rear
  section: 'front' | 'rear';
  width: number;
  leaves: 1 | 2;
  defaultMechanism: DoorMechanism;
  allowBoarding: boolean;
  allowAlighting: boolean;
}

export interface BusPhysicsSpec {
  massKg: number;
  maxPowerKw: number;
  maxTorqueNm: number;
  maxSpeedKmh: number;
  wheelbaseM: number;
  maxSteerDeg: number;
  brakeForceN: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  rollFactor: number;
  batteryKwh?: number;
  fuelTankL?: number;
  cngTankKg?: number;
  rangeKm: number;
  regenBrakingStrength: number; // 0..1
  gears: number; // 1 for EV
  articulated: boolean;
  rearSectionLengthM?: number;
}

export interface BusGeometrySpec {
  lengthM: number;
  widthM: number;
  heightM: number;
  floorHeightM: number;
  wheelRadiusM: number;
  bodyStyle: BodyStyle;
  roofPodType: 'ev_battery_front_rear' | 'ev_blade_flat' | 'cng_long_pod' | 'ac_unit' | 'none';
  headlightStyle: 'byd_led_bar' | 'bmc_angular' | 'iveco_smile' | 'isuzu_oval' | 'daewoo_rect' | 'otokar_sharp' | 'mercedes_round' | 'man_brow' | 'coach_aero' | 'classic_square';
  taillightStyle: 'vertical_led' | 'horizontal_bar' | 'stacked_round' | 'classic_block';
  windshieldSlope: number; // radians
  wheelArchCovers: boolean; // e.g., Iveco Crealis BRT
  articulated: boolean;
  frontSectionLengthM?: number;
  rearSectionLengthM?: number;
  seatCount: number;
  standingCapacity: number;
  validatorCount: number;
  doors: DoorSpec[];
}

export interface BusModelSpec {
  id: string;
  manufacturer: string;
  model: string;
  modification: string;
  displayName: string;
  yearsProduced: string;
  era: 'modern' | 'classic' | 'historical';
  category: BusCategory;
  propulsion: PropulsionType;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  photoReferences: string[];
  defaultCarrier: string;
  defaultLiveryId: string;
  defaultBoardNumber: string;
  defaultPlate: string;
  plateIsVerifiedReal: boolean;
  defaultRouteId: string;
  priceAzn: number; // for Career mode
  geometry: BusGeometrySpec;
  physics: BusPhysicsSpec;
  soundProfile: 'byd_ev' | 'man_ev' | 'bmc_cng' | 'iveco_cng' | 'diesel_city' | 'diesel_midi' | 'diesel_coach' | 'vintage_diesel';
}

export interface VehicleIdentity {
  manufacturer: string;
  model: string;
  modification: string;
  year: number;
  carrier: string;
  boardNumber: string;
  registrationPlate: string;
  plateVerified: boolean;
  liveryId: string;
  routeId: string;
  logoText: string;
  decalsEnabled: boolean;
  adBannerText: string;
  photoReferences: string[];
}

export interface LiverySpec {
  id: string;
  name: string;
  carrier: string;
  era: 'modern' | 'classic' | 'historical';
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  roofColor: string;
  bumperColor: string;
  interiorSeatColor: string;
  interiorPoleColor: string;
  logoText: string;
  subText: string;
  windowTint: number;
  metallic: number;
  roughness: number;
}

export interface DestinationDisplayConfig {
  routeNumber: string;
  originAz: string;
  destinationAz: string;
  originEn: string;
  destinationEn: string;
  direction: 'outbound' | 'return';
  language: DisplayLanguage;
  style: LedStyle;
  brightness: number; // 0.3..1.5
  textScale: number; // 0.7..1.3
  ledGlow: number; // 0..1.5
  frontEnabled: boolean;
  rearEnabled: boolean;
  sideEnabled: boolean;
  interiorEnabled: boolean;
  customFrontText: string;
  customRearText: string;
  customSideText: string;
}

export interface DoorSystemConfig {
  side: DoorSide;
  mechanism: DoorMechanism;
  openSpeed: number; // 0.5..2.5
  autoCloseDelaySec: number; // 2..15
  autoMode: boolean;
  interlockEnabled: boolean;
  entryLightsEnabled: boolean;
}

export interface DoorRuntimeState {
  id: number;
  label: string;
  openAmount: number; // 0 closed .. 1 open
  targetOpen: boolean;
  obstacleDetected: boolean;
  autoCloseTimer: number;
  allowBoarding: boolean;
  allowAlighting: boolean;
}

export interface InteriorConfig {
  seatColor: string;
  handrailColor: string;
  cabinLightIntensity: number; // 0..1.5
  cabinLightColor: string;
  headlightTint: 'warm_halogen' | 'cool_led' | 'xenon_blue';
  ambientStripEnabled: boolean;
}

export interface BusConfigurationPreset {
  id: string;
  name: string;
  savedAt: string;
  modelId: string;
  identity: VehicleIdentity;
  display: DestinationDisplayConfig;
  doors: DoorSystemConfig;
  interior: InteriorConfig;
}

export interface BakuCard {
  id: string;
  cardNumber: string;
  holderName: string;
  type: 'standard' | 'student' | 'unlimited_monthly';
  balanceAzn: number;
  active: boolean;
  createdAt: string;
}

export interface BakuCardTransaction {
  id: string;
  timestamp: string;
  cardNumber: string;
  routeNumber: string;
  stopName: string;
  amountAzn: number;
  status: 'accepted' | 'declined_funds' | 'declined_blocked' | 'topup' | 'card_issued';
  balanceAfterAzn: number;
  passengerName?: string;
}

export interface ValidatorVisualState {
  status: 'ready' | 'accepted' | 'declined';
  message: string;
  subMessage: string;
  timer: number;
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  source: 'builtin' | 'local_file';
  url?: string;
  builtinPattern?: 'mugham_lofi' | 'caspian_breeze' | 'baku_night_drive' | 'boulevard_chill';
}

export interface BusStop {
  id: string;
  nameAz: string;
  nameEn: string;
  district: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
  heading: number;
  hasShelter: boolean;
  waitingCount: number;
}

export interface RouteSpec {
  id: string;
  number: string;
  nameAz: string;
  nameEn: string;
  originAz: string;
  terminusAz: string;
  originEn: string;
  terminusEn: string;
  carrier: string;
  category: BusCategory;
  fareAzn: number;
  headwayMin: number;
  operatingHours: string;
  confirmedModels: string[];
  stopIds: string[];
  color: string;
}

export interface DashboardTelemetry {
  speedKmh: number;
  rpm: number;
  gear: 'D' | 'N' | 'R';
  gearNumber: number;
  energyPercent: number; // battery SoC or Fuel/CNG %
  powerKw: number; // positive draw, negative regen
  temperatureC: number;
  airPressureBar: number; // 0..10 bar
  rangeKm: number;
  passengersOnboard: number;
  passengerCapacity: number;
  leftBlinker: boolean;
  rightBlinker: boolean;
  hazardLights: boolean;
  headlights: boolean;
  highBeam: boolean;
  cabinLights: boolean;
  wipersActive: boolean;
  handbrake: boolean;
  kneeling: boolean;
  absActive: boolean;
  doorInterlockActive: boolean;
  anyDoorOpen: boolean;
  warnings: string[];
  odometerKm: number;
}

export interface CareerState {
  balanceAzn: number;
  xp: number;
  level: number;
  completedStops: number;
  totalPassengersCarried: number;
  totalFaresCollectedAzn: number;
  finesAzn: number;
  ownedBusIds: string[];
  busDirtiness: number; // 0..1
  busWear: number; // 0..1
}
