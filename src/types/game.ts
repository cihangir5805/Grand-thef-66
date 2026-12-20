export type RoleId =
  | 'erdem'
  | 'lutfi'
  | 'battal'
  | 'alivaris'
  | 'mustafa'
  | 'muammer'
  | 'polat'
  | 'orhan'
  | 'selim'
  | 'muhterem';

export type VehicleId =
  | 'tofas'
  | 'ix35'
  | 'motor'
  | 'bisiklet'
  | 'forklift'
  | 'havalimani_araci'
  | 'sedan'
  | 'coupe'
  | 'van'
  | 'sport'
  | 'police'
  | 'traktor'
  | 'ekskavator'
  | 'damperli_kamyon'
  | 'bmw_m3'
  | 'peugeot_307'
  | 'megane_4'
  | 'bmw_s1000rr'
  | 'yamaha_r7'
  | 'yamaha_r6'
  | 'nh_60_66s'
  | 'mf_6s'
  | 'mf_5s'
  | 'nh_t110'
  | 'nh_t55'
  | 'nh_590'
  | 'nh_5080'
  | 'romork'
  | 'mercedes_travego'
  | 'beton_mikseri';

export type VehicleClass =
  | 'car'
  | 'suv'
  | 'motorcycle'
  | 'bicycle'
  | 'forklift'
  | 'service'
  | 'heavy';

export type AircraftId =
  | 'plane_prop'
  | 'plane_jet'
  | 'plane_crop'
  | 'plane_stunt'
  | 'plane_cargo'
  | 'plane_airliner'
  | 'plane_fighter'
  | 'plane_seaplane'
  | 'plane_twin'
  | 'plane_glider'
  | 'plane_bush'
  | 'plane_vintage'
  | 'plane_rescue'
  | 'plane_fire'
  | 'plane_vip'
  | 'plane_b787'
  | 'plane_b737_max'
  | 'plane_a380'
  | 'plane_a320'
  | 'plane_a320neo'
  | 'plane_f35'
  | 'plane_kaan'
  | 'plane_hurkus'
  | 'plane_f16'
  | 'plane_beluga';

export type AircraftRigClass =
  | 'prop'
  | 'biplane'
  | 'jet'
  | 'fighter'
  | 'airliner'
  | 'cargo'
  | 'seaplane'
  | 'glider'
  | 'twin';

export type WeaponId =
  | 'yumruk'
  | 'sopa'
  | 'tabanca'
  | 'pompali'
  | 'otomatik'
  | 'keskin';

export type AnyVehicleType = VehicleId | AircraftId;

export type DistrictId = 'merkez' | 'liman' | 'sanayi' | 'tepe';

export type GraphicsQuality = 'yuksek' | 'orta';

export type RenderMode = '2d' | '3d';

export type WeatherMode = 'auto' | 'gunesli' | 'yagmurlu' | 'sisli';

export type AnimState = 'idle' | 'walk' | 'run' | 'jump' | 'drive' | 'work' | 'attack' | 'sit';

export type HairStyle =
  | 'short'
  | 'bald_sides'
  | 'takke'
  | 'cap'
  | 'hardhat'
  | 'slick'
  | 'flatcap';

export type FieldPhase = 'idle' | 'plowed' | 'sown' | 'ready';

export interface FieldPlotState {
  id: string;
  phase: FieldPhase;
  progress: number;
  ripenTimer: number;
}

export type ProductId =
  | 'ekmek'
  | 'sut'
  | 'su'
  | 'yumurta'
  | 'peynir'
  | 'cikolata'
  | 'atistirmalik'
  | 'gazli_icecek'
  | 'temizlik'
  | 'doner'
  | 'bakim_paketi'
  | 'tavuk_kanat'
  | 'tavuk_but'
  | 'tavuk_butun';

export type InteriorId =
  | 'a101'
  | 'bim'
  | 'ev_1'
  | 'berber'
  | 'restoran'
  | 'garaj'
  | 'butik'
  | 'tavukcu'
  | 'oto_galeri'
  | 'cami'
  | 'saglik_ocagi'
  | 'silahci'
  | 'beton_santrali';

export type GameScreen =
  | 'loading'
  | 'menu'
  | 'characters'
  | 'rooms'
  | 'lobby'
  | 'playing'
  | 'profile'
  | 'settings';

export type MissionWorkType =
  | 'none'
  | 'engine_tune'
  | 'mosque_community'
  | 'farm_harvest'
  | 'livestock_feed'
  | 'concrete_mix'
  | 'poultry_order'
  | 'marble_cut'
  | 'forklift_cargo'
  | 'city_maintenance'
  | 'boiler_inspect';

export interface CharacterAppearanceSpec {
  hairStyle: HairStyle;
  hairHex: string;
  skinHex: string;
  shirtHex: string;
  pantsHex: string;
  jacketHex: string;
  hatHex?: string;
  beard?: boolean;
  mustache?: boolean;
  bodyWidthScale: number;
  bodyHeightScale: number;
  propKind?: 'wrench' | 'book' | 'wheat' | 'bucket' | 'helmet' | 'cleaver' | 'chisel' | 'clipboard' | 'broom' | 'pipe';
}

export interface RoleDefinition {
  id: RoleId;
  characterName: string;
  title: string;
  profession: string;
  workplace: string;
  subtitle: string;
  description: string;
  dialogueGreeting: string;
  workActivities: string[];
  bonusLabel: string;
  rewardMultiplier: number;
  speedBonus: number;
  portraitUrl: string;
  accentHex: string;
  coatHex: string;
  spawnX: number;
  spawnY: number;
  appearance: CharacterAppearanceSpec;
}

export interface VehicleCustomization {
  color: string;
  engineLevel: number; // 1..3
  brakeLevel: number; // 1..3
  handlingLevel: number; // 1..3
  bodyKit?: number; // 0 = Standart, 1 = Spor Aero, 2 = Yarış GT
}

export type VehicleCustomizationMap = Partial<Record<VehicleId, VehicleCustomization>>;

export interface JobProgress {
  xp: number;
  level: number;
}

export type JobRankMap = Partial<Record<RoleId, JobProgress>>;

export interface VehicleDefinition {
  id: VehicleId;
  name: string;
  category: string;
  vehicleClass: VehicleClass;
  price: number;
  maxSpeed: number;
  acceleration: number;
  braking: number;
  handling: number;
  mass: number;
  grip: number;
  suspensionTravel: number;
  colorPrimary: string;
  colorSecondary: string;
  description: string;
  showroomVisible?: boolean;
  bodyStyle?: 'sedan' | 'coupe' | 'suv' | 'hatchback' | 'superbike' | 'classic' | 'tractor' | 'harvester' | 'trailer' | 'bus';
  rentPrice?: number;
  farmMachine?: boolean;
  horsePower?: number;
}

export interface AircraftDefinition {
  id: AircraftId;
  name: string;
  category: string;
  rigClass: AircraftRigClass;
  maxSpeed: number;
  takeoffSpeed: number;
  acceleration: number;
  turnRate: number;
  wingspan: number;
  length: number;
  colorPrimary: string;
  colorAccent: string;
  description: string;
  powerLabel?: string;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  category: string;
  price: number;
  ammoPrice: number;
  magSize: number;
  fireRateMs: number;
  range: number;
  damage: number;
  pellets: number;
  spread: number;
  isMelee: boolean;
  colorHex: string;
  description: string;
}

export interface ProjectileTracer {
  id: string;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface WorldParticle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface DistrictDefinition {
  id: DistrictId;
  name: string;
  description: string;
  spawnX: number;
  spawnY: number;
}

export interface StoreProduct {
  id: ProductId;
  name: string;
  category: 'firin' | 'soguk' | 'atistirmalik' | 'ev' | 'yemek' | 'tavuk';
  basePrice: number;
  a101Price: number;
  bimPrice: number;
  unit: string;
  energyRestore: number;
  colorHex: string;
}

export interface PlayerProfile {
  uid: string;
  displayName: string;
  cash: number;
  respect: number;
  completedMissions: number;
  cashierJobsCompleted?: number;
  selectedRole: RoleId;
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  rentedVehicles?: VehicleId[];
  selectedWeapon?: WeaponId;
  unlockedWeapons?: WeaponId[];
  weaponAmmo?: Partial<Record<WeaponId, number>>;
  vehicleCustomizations?: VehicleCustomizationMap;
  jobRanks?: JobRankMap;
  lastDistrict?: DistrictId;
  inventory?: Partial<Record<ProductId, number>>;
  renderMode?: RenderMode;
  soundEnabled: boolean;
  touchSensitivity: number;
  cameraSensitivity?: number;
  graphicsQuality: GraphicsQuality;
  weatherMode?: WeatherMode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  cash: number;
  respect: number;
  completedMissions: number;
  selectedRole: RoleId;
  updatedAt?: unknown;
}

export interface GameRoom {
  roomId: string;
  name: string;
  roomCode: string;
  hostUid: string;
  district: DistrictId;
  status: 'open' | 'in_progress' | 'closed';
  maxPlayers: number;
  memberCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomMember {
  uid: string;
  displayName: string;
  role: RoleId;
  x: number;
  y: number;
  z?: number;
  angle: number;
  inVehicle: boolean;
  vehicleType: 'none' | AnyVehicleType;
  animState?: AnimState;
  activeTaskTitle: string;
  earningsInRoom: number;
  isReady: boolean;
  joinedAt?: unknown;
  lastActiveAt?: unknown;
}

export interface RoomEvent {
  eventId: string;
  roomId: string;
  authorUid: string;
  authorName: string;
  message: string;
  reward: number;
  createdAt?: unknown;
}

export interface MissionStep {
  label: string;
  targetX: number;
  targetY: number;
  locationName: string;
  actionLabel: string;
  durationMs: number;
  workType?: MissionWorkType;
  workTitle?: string;
}

export interface RoleMission {
  id: string;
  role: RoleId;
  title: string;
  difficulty: 'Kolay' | 'Orta' | 'Zor';
  timeLimitSec?: number;
  briefing: string;
  cashReward: number;
  respectReward: number;
  steps: MissionStep[];
}

export interface CityBuilding {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  height: number;
  wallColor: string;
  sideColor: string;
  roofColor: string;
  label?: string;
  brandKind?:
    | 'a101'
    | 'bim'
    | 'house'
    | 'apartment'
    | 'barber'
    | 'restaurant'
    | 'garage'
    | 'shop'
    | 'gas'
    | 'airport_tower'
    | 'airport_terminal'
    | 'hangar'
    | 'hospital'
    | 'marble'
    | 'construction'
    | 'mosque'
    | 'municipality'
    | 'farm'
    | 'livestock'
    | 'concrete'
    | 'poultry'
    | 'logistics'
    | 'boiler'
    | 'school'
    | 'dealer'
    | 'gunshop'
    | 'fuel_depot'
    | 'power_plant'
    | 'quarry_office'
    | 'port_crane'
    | 'yemeksepeti';
  enterableId?: InteriorId;
  doorX?: number;
  doorY?: number;
  hasHelipad?: boolean;
  windowGlow?: string;
}

export interface InteractiveLocation {
  id: string;
  name: string;
  kind:
    | 'garage'
    | 'hq'
    | 'port'
    | 'bank'
    | 'club'
    | 'warehouse'
    | 'gas'
    | 'airport'
    | 'hospital'
    | 'marble'
    | 'construction'
    | 'mosque'
    | 'municipality'
    | 'farm'
    | 'livestock'
    | 'concrete'
    | 'poultry'
    | 'boiler'
    | 'dealer'
    | 'gunshop'
    | 'park'
    | 'viewpoint'
    | 'school'
    | 'sehitlik'
    | 'quarry'
    | 'power_plant'
    | 'yenisehir'
    | 'yemeksepeti'
    | 'field'
    | 'train_station'
    | 'harbor';
  x: number;
  y: number;
  radius: number;
  description: string;
  actionText: string;
  roleOwnerId?: RoleId;
}

export interface WorldCollider {
  id: string;
  kind: 'tree' | 'rock' | 'silo' | 'stall' | 'pole';
  x: number;
  y: number;
  radius: number;
  scale: number;
  variant: number;
}

export interface WorkplaceNpc {
  id: string;
  roleId?: RoleId;
  name: string;
  title: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  angle: number;
  dialogue: string;
  locationId?: string;
  interiorId?: InteriorId;
  appearance: CharacterAppearanceSpec;
}

export interface FarmAnimal {
  id: string;
  species: 'cow' | 'sheep' | 'chicken';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  angle: number;
  walkPhase: number;
}

export interface WorldVehicle {
  id: string;
  type: AnyVehicleType;
  isAircraft?: boolean;
  isPolice?: boolean;
  x: number;
  y: number;
  z: number;
  pitch: number;
  roll: number;
  gearDown: boolean;
  angle: number;
  speed: number;
  vx?: number;
  vy?: number;
  health: number; // 0..100
  doorOpenTimer: number; // > 0 animates driver door open
  isTraffic: boolean;
  color: string;
  occupiedByPlayer: boolean;
  laneDir?: number;
  roadAxis?: 'x' | 'y';
  hasCargo?: boolean;
  cargoType?: 'none' | 'farm_soil' | 'aggregate' | 'food_order' | 'soil' | 'beluga_cargo';
  isTrailer?: boolean;
  attachedTrailerId?: string | null;
  trailerParentId?: string | null;
  fieldMode?: 'plow' | 'sow';
  bodyKit?: number;
}

export interface NpcPedestrian {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  hitTimer: number;
  isPolice?: boolean;
  coatColor: string;
  skinColor: string;
  hairColor: string;
  walkPhase: number;
  turnTimer: number;
}

export interface InteriorProp {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  height: number;
  kind:
    | 'shelf'
    | 'fridge'
    | 'checkout'
    | 'sofa'
    | 'bed'
    | 'table'
    | 'barber_chair'
    | 'grill'
    | 'lift'
    | 'counter'
    | 'gun_rack'
    | 'plant';
  label?: string;
  color: string;
  accentColor?: string;
  productCategories?: Array<StoreProduct['category']>;
  interactiveAction?:
    | 'shelf'
    | 'checkout'
    | 'cashier_job'
    | 'rest'
    | 'barber'
    | 'restaurant'
    | 'garage'
    | 'garage_custom'
    | 'shop'
    | 'poultry'
    | 'dealer'
    | 'gunshop'
    | 'mosque'
    | 'clinic';
}

export interface InteriorNpc {
  id: string;
  name: string;
  role: 'cashier' | 'customer' | 'barber' | 'chef' | 'mechanic' | 'shopkeeper' | 'imam' | 'doctor';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  shirtColor: string;
  state: 'idle' | 'browsing' | 'queuing' | 'leaving';
  waitTimer: number;
}

export interface InteriorDefinition {
  id: InteriorId;
  name: string;
  brandSubtitle: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  exitDoorX: number;
  exitDoorY: number;
  exteriorExitX: number;
  exteriorExitY: number;
  floorColor: string;
  wallColor: string;
  accentColor: string;
  props: InteriorProp[];
  npcs: InteriorNpc[];
}
