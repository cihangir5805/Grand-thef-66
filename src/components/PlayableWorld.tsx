import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  CarFront,
  Compass,
  Crosshair,
  DoorOpen,
  Flame,
  Hand,
  LogOut,
  MessageCircle,
  Octagon,
  Plane,
  RefreshCw,
  ShoppingBasket,
  Store,
  TrainFront,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import {
  AIRPORT_RUNWAY,
  CITY_BUILDINGS,
  CITY_LOCATIONS,
  DEALERSHIP_FRONT_ZONE,
  DEALERSHIP_SPAWN_SPOT,
  ROAD_LINES_X,
  ROAD_LINES_Y,
  WORLD_SIZE,
  createFarmAnimals,
  createInitialPedestrians,
  createInitialVehicles,
  createWorkplaceNpcs,
  resolveBuildingCollisions,
} from '../game/cityWorld';
import {
  AIRPORT_APRON,
  AIRPORT_BOUNDS,
  AIRPORT_EAST_APRON,
  AIRPORT_RUNWAY_CROSS,
  BAY_BOUNDS,
  DIRT_ROAD_POINTS,
  HARBOR_BOUNDS,
  POWER_PLANT_BOUNDS,
  QUARRY_BOUNDS,
  SEHITLIK_BOUNDS,
  YEMEKSEPETI_BOUNDS,
  YENISEHIR_BOUNDS,
  YENISEHIR_FIELDS,
  YENISEHIR_ROAD_X,
  YENISEHIR_ROAD_Y,
  getSurfacePhysics,
  getTerrainSlope,
  getTerrainSurface,
} from '../game/terrain';
import {
  TRAIN_MAX_SPEED,
  TRAIN_REWARD_CASH,
  TRAIN_REWARD_RESPECT,
  TRAIN_STATIONS,
  TRAIN_TRACK_SAMPLES,
  TrainState,
  createInitialTrainState,
  getCircularTrackDistance,
  getNextStation,
  syncTrainPose,
  wrapTrackS,
} from '../game/trainSystem';
import { INTERIORS, resolveInteriorCollisions } from '../game/interiors';
import {
  isoVectorToWorld,
  renderInterior2D,
  renderIsometricWorld,
} from '../game/IsometricRenderer';
import { ThreeWorldController } from '../game/ThreeWorldScene';
import {
  DISTRICTS,
  ROLE_MISSIONS,
  formatTurkishCash,
  getAircraftById,
  getProductById,
  getRoleById,
  getVehicleById,
  getWeaponById,
} from '../data/gameCatalog';
import { lockLandscapeAndFullscreen } from '../utils/orientation';
import { soundEngine } from '../utils/soundEngine';
import {
  BasketState,
  CashierJobModal,
  SupermarketCheckoutModal,
  SupermarketShelfModal,
} from './SupermarketModals';
import { BuildingActivityModal } from './BuildingActivityModal';
import { MissionWorkModal } from './MissionWorkModal';
import type {
  AnimState,
  AnyVehicleType,
  DistrictId,
  FarmAnimal,
  FieldPlotState,
  InteractiveLocation,
  InteriorId,
  InteriorNpc,
  InteriorProp,
  MissionStep,
  NpcPedestrian,
  PlayerProfile,
  ProductId,
  ProjectileTracer,
  RoleId,
  RoleMission,
  RoomMember,
  StoreProduct,
  VehicleCustomization,
  VehicleId,
  WeaponId,
  WeatherMode,
  WorkplaceNpc,
  WorldParticle,
  WorldVehicle,
} from '../types/game';

export interface PlayableHudSnapshot {
  speedKmh: number;
  altitudeM: number;
  gearDown: boolean;
  isAircraft: boolean;
  inVehicle: boolean;
  vehicleName: string;
  vehiclePower: string;
  vehicleHealth: number;
  activeMission: RoleMission | null;
  stepIndex: number;
  missionTimeLeft: number;
  nearLocation: InteractiveLocation | null;
  activeInteriorName: string | null;
  basketCount: number;
  health: number;
  stamina: number;
  energy: number;
  wantedLevel: number;
  districtName: string;
  timeOfDay: number;
  weather: Exclude<WeatherMode, 'auto'>;
  selectedWeapon: WeaponId;
  weaponAmmo: number;
  playerX?: number;
  playerY?: number;
}

interface PlayableWorldProps {
  profile: PlayerProfile;
  district: DistrictId;
  roomId: string | null;
  remoteMembers: RoomMember[];
  isPaused: boolean;
  onPauseToggle: () => void;
  onMissionReward: (cashEarned: number, respectEarned: number, summary: string) => void;
  onSelectRoleFromNpc?: (roleId: RoleId) => void;
  onPurchaseBasket: (
    storeId: 'a101' | 'bim',
    basket: BasketState,
    totalCost: number
  ) => void;
  onBuyDirectProduct: (productId: ProductId, cost: number, respectGain: number) => void;
  onCashierSalary: (salary: number, customerName: string, storeName: string) => void;
  onBarberService: (cost: number, respectGain: number) => void;
  onRentVehicle?: (vehicleId: VehicleId, rentPrice: number) => void;
  onPurchaseVehicle?: (vehicleId: VehicleId, price: number) => void;
  onCustomizeVehicle?: (
    vehicleId: VehicleId,
    next: VehicleCustomization,
    cost: number
  ) => void;
  onSelectWeapon?: (weaponId: WeaponId) => void;
  onPurchaseWeapon?: (weaponId: WeaponId, price: number) => void;
  onBuyAmmo?: (weaponId: WeaponId, cost: number, amount: number) => void;
  onConsumeAmmo?: (weaponId: WeaponId, amount: number) => void;
  onSpendCash: (amount: number, reason: string) => void;
  onSyncLivePosition: (state: {
    x: number;
    y: number;
    z: number;
    angle: number;
    inVehicle: boolean;
    vehicleType: 'none' | AnyVehicleType;
    animState: AnimState;
    activeTaskTitle: string;
  }) => void;
  onHudUpdate: (hud: PlayableHudSnapshot) => void;
  energyRef: React.MutableRefObject<number>;
  healthRef: React.MutableRefObject<number>;
}

const initialMissionForRole = (roleId: PlayerProfile['selectedRole']) =>
  ROLE_MISSIONS.find((m) => m.role === roleId) ?? ROLE_MISSIONS[0];

export const PlayableWorld: React.FC<PlayableWorldProps> = ({
  profile,
  district,
  roomId,
  remoteMembers,
  isPaused,
  onPauseToggle,
  onMissionReward,
  onSelectRoleFromNpc,
  onPurchaseBasket,
  onBuyDirectProduct,
  onCashierSalary,
  onBarberService,
  onRentVehicle,
  onPurchaseVehicle,
  onCustomizeVehicle,
  onSelectWeapon,
  onPurchaseWeapon,
  onBuyAmmo,
  onConsumeAmmo,
  onSpendCash,
  onSyncLivePosition,
  onHudUpdate,
  energyRef,
  healthRef,
}) => {
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const threeControllerRef = useRef<ThreeWorldController | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const renderMode = profile.renderMode ?? '3d';
  const spawn = DISTRICTS.find((d) => d.id === district) ?? DISTRICTS[0];
  const initialMission = initialMissionForRole(profile.selectedRole);
  const initialCustomColor = profile.vehicleCustomizations?.[profile.selectedVehicle]?.color;

  const worldRef = useRef<{
    player: {
      x: number;
      y: number;
      z: number;
      vz: number;
      angle: number;
      speed: number;
      inVehicle: boolean;
      isAircraft: boolean;
      vehicleId: string | null;
      walkPhase: number;
      attackTimer: number;
      hitTimer: number;
      muzzleFlashTimer: number;
      lastShotMs: number;
      stamina: number;
      wantedLevel: number;
      wantedTimer: number;
    };
    camera: {
      x: number;
      y: number;
      yaw: number;
      pitch: number;
      shake: number;
    };
    timeOfDay: number;
    weatherTimer: number;
    autoWeather: Exclude<WeatherMode, 'auto'>;
    vehicles: WorldVehicle[];
    train: TrainState;
    pedestrians: NpcPedestrian[];
    workplaceNpcs: WorkplaceNpc[];
    farmAnimals: FarmAnimal[];
    fieldStates: FieldPlotState[];
    tracers: ProjectileTracer[];
    particles: WorldParticle[];
    remoteInterpolated: Map<
      string,
      RoomMember & { renderX: number; renderY: number; renderZ: number }
    >;
    activeInteriorId: InteriorId | null;
    interiorPlayer: {
      x: number;
      y: number;
      angle: number;
      walkPhase: number;
    };
    interiorNpcs: InteriorNpc[];
    isWorkingCashier: boolean;
    keys: Set<string>;
    joyVector: { x: number; y: number };
    gasPressed: boolean;
    brakePressed: boolean;
    driftPressed: boolean;
    climbPressed: boolean;
    descendPressed: boolean;
    missionIndex: number;
    stepIndex: number;
    activeMission: RoleMission;
    missionTimeLeft: number;
    sirenCooldown: number;
    policeShotCooldown: number;
    lastSyncTime: number;
    lastSyncX: number;
    lastSyncY: number;
    lastSyncZ: number;
    lastSyncVehicle: boolean;
    comboStep: number;
    lastComboMs: number;
    hitstopTimer: number;
  }>({
    player: {
      x: spawn.spawnX,
      y: spawn.spawnY,
      z: 0,
      vz: 0,
      angle: -Math.PI * 0.5,
      speed: 0,
      inVehicle: false,
      isAircraft: false,
      vehicleId: null,
      walkPhase: 0,
      attackTimer: 0,
      hitTimer: 0,
      muzzleFlashTimer: 0,
      lastShotMs: 0,
      stamina: 100,
      wantedLevel: 0,
      wantedTimer: 0,
    },
    camera: {
      x: spawn.spawnX,
      y: spawn.spawnY,
      yaw: -Math.PI * 0.5,
      pitch: 0.42,
      shake: 0,
    },
    timeOfDay: 16.2,
    weatherTimer: 0,
    autoWeather: 'gunesli',
    vehicles: createInitialVehicles(profile.selectedVehicle, initialCustomColor),
    train: createInitialTrainState(),
    pedestrians: createInitialPedestrians(),
    workplaceNpcs: createWorkplaceNpcs(),
    farmAnimals: createFarmAnimals(),
    fieldStates: [
      { id: 'yeni_0', phase: 'ready', progress: 0, ripenTimer: 0 },
      { id: 'yeni_1', phase: 'idle', progress: 0, ripenTimer: 0 },
      { id: 'yeni_2', phase: 'plowed', progress: 0, ripenTimer: 0 },
      { id: 'yeni_3', phase: 'sown', progress: 0, ripenTimer: 6 },
    ],
    tracers: [],
    particles: [],
    remoteInterpolated: new Map(),
    activeInteriorId: null,
    interiorPlayer: { x: 340, y: 400, angle: -Math.PI / 2, walkPhase: 0 },
    interiorNpcs: [],
    isWorkingCashier: false,
    keys: new Set(),
    joyVector: { x: 0, y: 0 },
    gasPressed: false,
    brakePressed: false,
    driftPressed: false,
    climbPressed: false,
    descendPressed: false,
    missionIndex: 0,
    stepIndex: 0,
    activeMission: initialMission,
    missionTimeLeft: initialMission.timeLimitSec ?? 180,
    sirenCooldown: 0,
    policeShotCooldown: 0,
    lastSyncTime: 0,
    lastSyncX: spawn.spawnX,
    lastSyncY: spawn.spawnY,
    lastSyncZ: 0,
    lastSyncVehicle: false,
    comboStep: 0,
    lastComboMs: 0,
    hitstopTimer: 0,
  });

  // Shopping basket inside supermarkets
  const [basket, setBasket] = useState<BasketState>({});
  const basketRef = useRef<BasketState>({});
  useEffect(() => {
    basketRef.current = basket;
  }, [basket]);

  // Local optimistic ammo map synced from profile so burst firing never glitches
  const ammoCacheRef = useRef<Partial<Record<WeaponId, number>>>(profile.weaponAmmo ?? {});
  useEffect(() => {
    ammoCacheRef.current = { ...(profile.weaponAmmo ?? {}) };
  }, [profile.weaponAmmo]);

  // Left Virtual Joystick State
  const joyPointerId = useRef<number | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });

  // Right-Side Touch Camera Drag State (completely decoupled from joystick & buttons!)
  const camPointerId = useRef<number | null>(null);
  const camPrevPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Contextual UI state
  const [nearVehicle, setNearVehicle] = useState<WorldVehicle | null>(null);
  const [isInVehicleUI, setIsInVehicleUI] = useState(false);
  const [isInAircraftUI, setIsInAircraftUI] = useState(false);
  const [inTrainUI, setInTrainUI] = useState(false);
  const [nearTrainUI, setNearTrainUI] = useState(false);
  const [trainHud, setTrainHud] = useState<{
    speedKmh: number;
    nextStation: string;
    distM: number;
  } | null>(null);
  const [nearMissionStep, setNearMissionStep] = useState(false);
  const [nearLocation, setNearLocation] = useState<InteractiveLocation | null>(null);
  const [nearWorkplaceNpc, setNearWorkplaceNpc] = useState<WorkplaceNpc | null>(null);
  const [nearDoorBuilding, setNearDoorBuilding] = useState<{
    interiorId: InteriorId;
    label: string;
  } | null>(null);
  const [activeInteriorIdUI, setActiveInteriorIdUI] = useState<InteriorId | null>(null);
  const [nearInteriorProp, setNearInteriorProp] = useState<InteriorProp | null>(null);
  const [nearInteriorExit, setNearInteriorExit] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);

  // Interactive Interior, NPC Dialogue & Work Modals
  const [shelfModal, setShelfModal] = useState<{
    storeId: 'a101' | 'bim';
    category: StoreProduct['category'] | 'all';
  } | null>(null);
  const [checkoutStoreId, setCheckoutStoreId] = useState<'a101' | 'bim' | null>(null);
  const [cashierStoreId, setCashierStoreId] = useState<'a101' | 'bim' | null>(null);
  const [buildingModalId, setBuildingModalId] = useState<InteriorId | null>(null);
  const [activeWorkStep, setActiveWorkStep] = useState<MissionStep | null>(null);
  const [npcDialogue, setNpcDialogue] = useState<WorkplaceNpc | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [minimapExpanded, setMinimapExpanded] = useState(false);
  const [specialContextLabel, setSpecialContextLabel] = useState<string | null>(null);
  const [trailerAttachedUI, setTrailerAttachedUI] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Ambient sound lifecycle + clear stuck keys/pointers on window blur
  useEffect(() => {
    void lockLandscapeAndFullscreen();
    if (profile.soundEnabled) {
      soundEngine.startAmbient();
    } else {
      soundEngine.stopAmbient();
    }
    const clearInputsOnBlur = () => {
      const w = worldRef.current;
      w.keys.clear();
      w.gasPressed = false;
      w.brakePressed = false;
      w.driftPressed = false;
      w.climbPressed = false;
      w.descendPressed = false;
      w.joyVector = { x: 0, y: 0 };
      joyPointerId.current = null;
      camPointerId.current = null;
    };
    window.addEventListener('blur', clearInputsOnBlur);
    return () => {
      soundEngine.stopAmbient();
      window.removeEventListener('blur', clearInputsOnBlur);
    };
  }, [profile.soundEnabled]);

  // Mount / Unmount 3D ThreeWorldController when renderMode or graphicsQuality changes (role switches live!)
  useEffect(() => {
    if (renderMode !== '3d') {
      if (threeControllerRef.current) {
        threeControllerRef.current.dispose();
        threeControllerRef.current = null;
      }
      return;
    }

    const container = threeContainerRef.current;
    if (!container) return;

    const controller = new ThreeWorldController(
      container,
      profile.graphicsQuality,
      profile.selectedRole
    );
    threeControllerRef.current = controller;

    return () => {
      controller.dispose();
      threeControllerRef.current = null;
    };
  }, [renderMode, profile.graphicsQuality]);

  // Sync remote multiplayer members
  useEffect(() => {
    const map = worldRef.current.remoteInterpolated;
    const activeIds = new Set(remoteMembers.map((m) => m.uid));
    for (const existingUid of map.keys()) {
      if (!activeIds.has(existingUid)) {
        map.delete(existingUid);
      }
    }
    for (const m of remoteMembers) {
      if (m.uid === profile.uid) continue;
      const prev = map.get(m.uid);
      if (prev) {
        map.set(m.uid, {
          ...m,
          renderX: prev.renderX,
          renderY: prev.renderY,
          renderZ: prev.renderZ,
        });
      } else {
        map.set(m.uid, {
          ...m,
          renderX: m.x,
          renderY: m.y,
          renderZ: m.z ?? 0,
        });
      }
    }
  }, [remoteMembers, profile.uid]);

  useEffect(() => {
    const roleMission = initialMissionForRole(profile.selectedRole);
    worldRef.current.activeMission = roleMission;
    worldRef.current.missionIndex = 0;
    worldRef.current.stepIndex = 0;
    worldRef.current.missionTimeLeft = roleMission.timeLimitSec ?? 180;
  }, [profile.selectedRole]);

  useEffect(() => {
    const mainVeh = worldRef.current.vehicles.find((v) => v.id === 'veh_player_main');
    if (mainVeh) {
      const def = getVehicleById(profile.selectedVehicle);
      const isCarOrSuv = def.vehicleClass === 'car' || def.vehicleClass === 'suv';
      const cust = profile.vehicleCustomizations?.[profile.selectedVehicle];
      mainVeh.type = profile.selectedVehicle;
      mainVeh.color = cust?.color || def.colorPrimary;
      mainVeh.bodyKit = isCarOrSuv ? (cust?.bodyKit ?? 0) : 0;
    }
  }, [profile.selectedVehicle, profile.vehicleCustomizations]);

  const applyPlayerDamage = (amount: number, reason?: string) => {
    const w = worldRef.current;
    const nextHp = Math.max(0, healthRef.current - amount);
    healthRef.current = nextHp;
    w.player.hitTimer = 0.25;
    w.camera.shake = Math.min(0.45, w.camera.shake + amount * 0.014);
    setDamageFlash(true);
    window.setTimeout(() => setDamageFlash(false), 180);

    if (nextHp <= 0) {
      if (w.player.inVehicle && w.player.vehicleId) {
        const veh = w.vehicles.find((v) => v.id === w.player.vehicleId);
        if (veh) {
          veh.occupiedByPlayer = false;
          veh.speed = 0;
        }
      }
      w.player.inVehicle = false;
      w.player.isAircraft = false;
      w.player.vehicleId = null;
      w.player.x = 915;
      w.player.y = 1645;
      w.player.z = 0;
      w.player.vz = 0;
      w.player.speed = 0;
      w.player.wantedLevel = 0;
      w.player.wantedTimer = 0;
      w.activeInteriorId = null;
      setActiveInteriorIdUI(null);
      setIsInVehicleUI(false);
      setIsInAircraftUI(false);

      healthRef.current = 100;
      energyRef.current = 100;
      w.player.stamina = 100;
      const hospitalFee = Math.min(profile.cash, 250);
      if (hospitalFee > 0) {
        onSpendCash(hospitalFee, 'Sağlık Ocağı Acil Müdahale');
      }
      showToast(
        hospitalFee > 0
          ? `Sağlık Ocağında tedavi edildin (-${formatTurkishCash(hospitalFee)})`
          : 'Sağlık Ocağında iyileştirildin (+100 Can)'
      );
    } else if (reason) {
      showToast(reason);
    }
  };

  const triggerWantedLevel = (minStars: number, reason: string) => {
    const w = worldRef.current;
    const prev = w.player.wantedLevel;
    const next = Math.min(5, Math.max(prev, minStars));
    w.player.wantedLevel = next;
    w.player.wantedTimer = 18 + next * 5;
    if (next > prev) {
      soundEngine.playSirenBlip();
      showToast(`Aranma Seviyesi ${next} Yıldız! (${reason})`);
    }
  };

  const enterInterior = (interiorId: InteriorId) => {
    const def = INTERIORS[interiorId];
    const w = worldRef.current;
    w.activeInteriorId = interiorId;
    w.interiorPlayer = {
      x: def.spawnX,
      y: def.spawnY,
      angle: -Math.PI / 2,
      walkPhase: 0,
    };
    w.interiorNpcs = def.npcs.map((n) => ({ ...n }));
    w.isWorkingCashier = false;
    setActiveInteriorIdUI(interiorId);
    setNearInteriorProp(null);
    setNearInteriorExit(false);
    soundEngine.playDoorOpen();
    showToast(`${def.name} içine girdin`);
  };

  const exitInterior = () => {
    const w = worldRef.current;
    if (!w.activeInteriorId) return;
    const def = INTERIORS[w.activeInteriorId];
    w.player.x = def.exteriorExitX;
    w.player.y = def.exteriorExitY;
    w.player.z = 0;
    w.player.vz = 0;
    w.player.angle = Math.PI / 2;
    w.camera.x = def.exteriorExitX;
    w.camera.y = def.exteriorExitY;
    w.activeInteriorId = null;
    w.interiorNpcs = [];
    w.isWorkingCashier = false;
    setActiveInteriorIdUI(null);
    setNearInteriorProp(null);
    setNearInteriorExit(false);
    soundEngine.playDoorOpen();
  };

  const handleJump = () => {
    const w = worldRef.current;
    const p = w.player;
    if (w.activeInteriorId || p.inVehicle || p.z > 3.5) return;
    if (p.stamina < 3) return;
    const isRunning = p.speed > 125;
    p.vz = isRunning ? 182 : 164;
    p.z = Math.max(1, p.z);
    p.stamina = Math.max(0, p.stamina - 3);
    soundEngine.playJump();
  };

  const clearDealershipFrontage = (excludeId = 'veh_player_main') => {
    const w = worldRef.current;
    let slot = 0;
    for (const v of w.vehicles) {
      if (v.id === excludeId || v.isAircraft) continue;
      if (
        v.x >= DEALERSHIP_FRONT_ZONE.xMin &&
        v.x <= DEALERSHIP_FRONT_ZONE.xMax &&
        v.y >= DEALERSHIP_FRONT_ZONE.yMin &&
        v.y <= DEALERSHIP_FRONT_ZONE.yMax
      ) {
        const destX = 1410 - (slot % 3) * 85;
        const destY = 1040 + Math.floor(slot / 3) * 78;
        v.x = destX;
        v.y = destY;
        v.z = 0;
        v.speed = 0;
        v.occupiedByPlayer = false;
        if (v.isTraffic) {
          v.x = Math.max(820, v.x - 420);
        }
        slot++;
      }
    }
  };

  const handleDealershipPurchase = (vehicleId: VehicleId, price: number) => {
    onPurchaseVehicle?.(vehicleId, price);
    const w = worldRef.current;
    const def = getVehicleById(vehicleId);
    const customColor = profile.vehicleCustomizations?.[vehicleId]?.color;
    const isCarOrSuv = def.vehicleClass === 'car' || def.vehicleClass === 'suv';
    const customBodyKit = isCarOrSuv ? (profile.vehicleCustomizations?.[vehicleId]?.bodyKit ?? 0) : 0;

    clearDealershipFrontage('veh_player_main');
    const mainVeh = w.vehicles.find((v) => v.id === 'veh_player_main');
    if (mainVeh) {
      mainVeh.type = vehicleId;
      mainVeh.color = customColor || def.colorPrimary;
      mainVeh.bodyKit = customBodyKit;
      mainVeh.x = DEALERSHIP_SPAWN_SPOT.x;
      mainVeh.y = DEALERSHIP_SPAWN_SPOT.y;
      mainVeh.z = 0;
      mainVeh.angle = DEALERSHIP_SPAWN_SPOT.angle;
      mainVeh.speed = 0;
      mainVeh.health = 100;
      mainVeh.occupiedByPlayer = false;
      mainVeh.isTraffic = false;
    }
    soundEngine.playCarDoor();
    showToast(`${def.name} satın alındı ve Oto Galeri önüne bırakıldı!`);
  };

  const handleToggleTrain = () => {
    const w = worldRef.current;
    const p = w.player;
    if (w.activeInteriorId) return;

    if (w.train.occupiedByPlayer) {
      w.train.occupiedByPlayer = false;
      w.train.speed = 0;
      const exitX = w.train.x + Math.cos(w.train.angle + Math.PI * 0.5) * 44;
      const exitY = w.train.y + Math.sin(w.train.angle + Math.PI * 0.5) * 44;
      const safe = resolveBuildingCollisions(exitX, exitY, 14);
      p.x = safe.x;
      p.y = safe.y;
      p.z = 0;
      p.vz = 0;
      p.speed = 0;
      p.inVehicle = false;
      p.isAircraft = false;
      p.vehicleId = null;
      setInTrainUI(false);
      setIsInVehicleUI(false);
      setTrainHud(null);
      soundEngine.playCarDoor();
      showToast('Trenden indin.');
      return;
    }

    const distToLoco = Math.hypot(w.train.x - p.x, w.train.y - p.y);
    let nearestStation = null as (typeof TRAIN_STATIONS)[number] | null;
    for (const st of TRAIN_STATIONS) {
      if (Math.hypot(st.x - p.x, st.y - p.y) < 165) {
        nearestStation = st;
        break;
      }
    }

    if (distToLoco < 165 || nearestStation) {
      // If boarding from another station, summon the train cleanly to that station (no profession needed)
      if (distToLoco >= 165 && nearestStation) {
        w.train.s = nearestStation.s;
        w.train.speed = 0;
        w.train.lastStationId = nearestStation.id;
        w.train.nextStationId = getNextStation(nearestStation.id, 1).id;
        syncTrainPose(w.train);
      }
      if (p.vehicleId) {
        const oldVeh = w.vehicles.find((v) => v.id === p.vehicleId);
        if (oldVeh) {
          oldVeh.occupiedByPlayer = false;
          oldVeh.speed = 0;
        }
      }
      w.train.occupiedByPlayer = true;
      p.inVehicle = true;
      p.isAircraft = false;
      p.vehicleId = null;
      p.x = w.train.x;
      p.y = w.train.y;
      p.z = w.train.z;
      p.angle = w.train.angle;
      p.speed = Math.abs(w.train.speed);
      setIsInVehicleUI(false);
      setIsInAircraftUI(false);
      setInTrainUI(true);
      soundEngine.stopVehicleAudio();
      soundEngine.playTrainHorn();
      const nextSt = TRAIN_STATIONS.find((s) => s.id === w.train.nextStationId) ?? TRAIN_STATIONS[1];
      showToast(`Trene bindin! Meslek gerekmez — ${nextSt.shortName} istasyonuna sür, +${formatTurkishCash(TRAIN_REWARD_CASH)} kazan.`);
    }
  };

  const handleToggleVehicle = () => {
    const w = worldRef.current;
    const p = w.player;
    if (w.activeInteriorId) return;

    if (w.train.occupiedByPlayer) {
      handleToggleTrain();
      return;
    }

    if (p.inVehicle && p.vehicleId) {
      const veh = w.vehicles.find((v) => v.id === p.vehicleId);
      if (veh) {
        if (veh.isAircraft && veh.z > 15) {
          showToast('Uçaktan inmek için önce piste iniş yap (ALÇAL)');
          return;
        }
        veh.occupiedByPlayer = false;
        veh.speed = 0;
        veh.z = 0;
        veh.pitch = 0;
        veh.roll = 0;
        veh.doorOpenTimer = 1.25;
        const exitPos = resolveBuildingCollisions(
          veh.x + Math.cos(veh.angle + Math.PI / 2) * (veh.isAircraft ? 54 : 38),
          veh.y + Math.sin(veh.angle + Math.PI / 2) * (veh.isAircraft ? 54 : 38),
          14
        );
        p.x = exitPos.x;
        p.y = exitPos.y;
      }
      p.inVehicle = false;
      p.isAircraft = false;
      p.vehicleId = null;
      p.z = 0;
      p.vz = 0;
      p.speed = 0;
      setIsInVehicleUI(false);
      setIsInAircraftUI(false);
      soundEngine.stopVehicleAudio();
      soundEngine.playCarDoor();
      return;
    }

    let bestVeh: WorldVehicle | null = null;
    let bestDist = 118;
    for (const v of w.vehicles) {
      if (v.isTrailer || v.type === 'romork') continue;
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      const maxRange = v.isAircraft ? 118 : 95;
      if (d < maxRange && d < bestDist) {
        bestDist = d;
        bestVeh = v;
      }
    }

    if (bestVeh) {
      if (bestVeh.health <= 5 && !bestVeh.isAircraft) {
        showToast('Bu araç ağır hasarlı! Erdem Oto Serviste tamir ettir.');
        return;
      }
      if (!bestVeh.isAircraft) {
        const vehDef = getVehicleById(bestVeh.type);
        const owned = profile.unlockedVehicles.includes(vehDef.id);
        const rented = (profile.rentedVehicles ?? []).includes(vehDef.id);
        if (vehDef.farmMachine && !owned && !rented) {
          const rentPrice = vehDef.rentPrice ?? 500;
          if (profile.cash < rentPrice || !onRentVehicle) {
            showToast(
              `${vehDef.name} kiralama ücreti ${formatTurkishCash(rentPrice)}! Yeterli nakitin yok.`
            );
            return;
          }
          onRentVehicle(vehDef.id, rentPrice);
          soundEngine.playCashReward();
          showToast(
            `${vehDef.name} kiralandı (-${formatTurkishCash(rentPrice)})! Artık satın alabilirsin.`
          );
        }
      }
      if (!bestVeh.isAircraft) {
        const vehDef = getVehicleById(bestVeh.type);
        const isCarOrSuv = vehDef.vehicleClass === 'car' || vehDef.vehicleClass === 'suv';
        bestVeh.bodyKit = isCarOrSuv ? (profile.vehicleCustomizations?.[vehDef.id]?.bodyKit ?? 0) : 0;
      }
      bestVeh.occupiedByPlayer = true;
      bestVeh.isTraffic = false;
      bestVeh.doorOpenTimer = 1.25;
      p.inVehicle = true;
      p.isAircraft = Boolean(bestVeh.isAircraft);
      p.vehicleId = bestVeh.id;
      p.x = bestVeh.x;
      p.y = bestVeh.y;
      p.z = bestVeh.z;
      p.vz = 0;
      p.angle = bestVeh.angle;
      p.speed = 0;
      setIsInVehicleUI(true);
      setIsInAircraftUI(Boolean(bestVeh.isAircraft));
      soundEngine.stopVehicleAudio();
      soundEngine.playCarDoor();

      if (bestVeh.isPolice) {
        triggerWantedLevel(2, 'Polis aracına binildi');
      }
      if (bestVeh.isAircraft) {
        showToast('GAZ ile uzun pistte hızlan, ardından YÜKSEL ile havalan!');
      }
      return;
    }

    // No regular vehicle nearby — allow boarding the train (no profession required)
    const distToTrain = Math.hypot(w.train.x - p.x, w.train.y - p.y);
    const atStation = TRAIN_STATIONS.some((st) => Math.hypot(st.x - p.x, st.y - p.y) < 165);
    if (distToTrain < 165 || atStation) {
      handleToggleTrain();
    }
  };

  const handleToggleGear = () => {
    const w = worldRef.current;
    if (!w.player.vehicleId) return;
    const veh = w.vehicles.find((v) => v.id === w.player.vehicleId);
    if (veh && veh.isAircraft) {
      if (veh.z <= 5 && veh.gearDown) {
        showToast('İniş takımları yerdeyken kapatılamaz');
        return;
      }
      veh.gearDown = !veh.gearDown;
      soundEngine.playClick();
      showToast(veh.gearDown ? 'İniş Takımları Açıldı' : 'İniş Takımları Kapatıldı');
    }
  };

  const spawnParticleBurst = (
    x: number,
    y: number,
    z: number,
    count: number,
    color: string,
    speed = 70,
    size = 3.2,
    life = 0.45
  ) => {
    const w = worldRef.current;
    for (let i = 0; i < count; i++) {
      if (w.particles.length >= 160) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      w.particles.push({
        id: `pt_${Math.random().toString(36).slice(2, 8)}`,
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 20 + Math.random() * speed * 0.75,
        life,
        maxLife: life * (0.7 + Math.random() * 0.5),
        size,
        color,
      });
    }
  };

  const damageWorldVehicle = (veh: WorldVehicle, dmg: number) => {
    const prevHp = veh.health;
    veh.health = Math.max(0, veh.health - dmg);
    if (prevHp > 0 && veh.health === 0) {
      soundEngine.playExplosion();
      worldRef.current.camera.shake = Math.min(0.55, worldRef.current.camera.shake + 0.32);
      spawnParticleBurst(veh.x, veh.y, veh.z + 10, 26, '#F97316', 145, 7, 0.85);
      spawnParticleBurst(veh.x, veh.y, veh.z + 16, 16, '#1E293B', 95, 9, 1.15);
      triggerWantedLevel(Math.max(2, worldRef.current.player.wantedLevel + 1), 'Araç patlaması');
      veh.speed = 0;
    }
  };

  const handleCycleWeapon = () => {
    const owned = profile.unlockedWeapons?.length ? profile.unlockedWeapons : (['yumruk'] as WeaponId[]);
    if (owned.length <= 1) {
      showToast('Yeni silahlar için Tez Av & Silah Bayiine uğra');
      return;
    }
    const curr = profile.selectedWeapon ?? 'yumruk';
    const idx = owned.indexOf(curr);
    const next = owned[(idx + 1) % owned.length];
    const wDef = getWeaponById(next);
    soundEngine.playReload();
    onSelectWeapon?.(next);
    showToast(
      wDef.isMelee
        ? `${wDef.name} kuşanıldı`
        : `${wDef.name} · Mermi: ${ammoCacheRef.current[next] ?? 0}`
    );
  };

  const handleAttackOrShoot = () => {
    const w = worldRef.current;
    const p = w.player;
    if (w.activeInteriorId || p.inVehicle) return;

    const weaponId = profile.selectedWeapon ?? 'yumruk';
    const wDef = getWeaponById(weaponId);
    const nowMs = performance.now();
    if (nowMs - p.lastShotMs < wDef.fireRateMs) return;

    if (wDef.isMelee) {
      if (p.stamina < 8) {
        showToast('Kondisyon düşük, kısa süre soluklan');
        return;
      }
      // 3-Hit Combo Flow (Jab -> Hook -> Heavy Finisher)
      if (nowMs - w.lastComboMs > 950) w.comboStep = 0;
      w.comboStep = (w.comboStep % 3) + 1;
      w.lastComboMs = nowMs;
      const isFinisher = w.comboStep === 3;

      p.lastShotMs = nowMs - (isFinisher ? -60 : 40);
      p.attackTimer = isFinisher ? 0.34 : 0.24;
      p.stamina = Math.max(0, p.stamina - (isFinisher ? 12 : 7));

      // Forward physical lunge momentum on punch/bat swing
      const fx = Math.cos(p.angle);
      const fy = Math.sin(p.angle);
      const lungeDist = weaponId === 'sopa' ? (isFinisher ? 16 : 9) : isFinisher ? 14 : 7;
      const colLunge = resolveBuildingCollisions(p.x + fx * lungeDist, p.y + fy * lungeDist, 14, 0);
      p.x = colLunge.x;
      p.y = colLunge.y;

      if (weaponId === 'sopa') {
        soundEngine.playBatSwing();
      } else {
        soundEngine.playPunch();
      }

      let hitSomeone = false;
      let hitPolice = false;
      const maxReach = wDef.range * (isFinisher ? 0.88 : 0.72);
      for (const ped of w.pedestrians) {
        const dx = ped.x - p.x;
        const dy = ped.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= maxReach && dist > 0.01) {
          const dot = (dx / dist) * fx + (dy / dist) * fy;
          // Directional cone check (or tight grab range right next to player)
          if (dot >= 0.2 || dist <= 28) {
            hitSomeone = true;
            if (ped.isPolice) hitPolice = true;
            const baseForce = weaponId === 'sopa' ? 420 : 290;
            const force = isFinisher ? baseForce * 1.48 : baseForce;
            ped.knockVx = (dx / dist) * force;
            ped.knockVy = (dy / dist) * force;
            ped.hitTimer = weaponId === 'sopa' ? (isFinisher ? 1.05 : 0.75) : isFinisher ? 0.9 : 0.55;
            spawnParticleBurst(
              ped.x,
              ped.y,
              18,
              isFinisher ? 10 : 6,
              isFinisher ? '#FB923C' : '#FBBF24',
              isFinisher ? 95 : 65,
              isFinisher ? 3.5 : 2.6,
              0.36
            );
          }
        }
      }
      if (hitSomeone) {
        w.hitstopTimer = isFinisher ? 0.05 : 0.025;
        w.camera.shake = Math.min(0.55, w.camera.shake + (isFinisher ? 0.24 : 0.09));
      }
      for (const veh of w.vehicles) {
        if (veh.id === p.vehicleId) continue;
        if (Math.hypot(veh.x - p.x, veh.y - p.y) <= wDef.range * 0.85) {
          damageWorldVehicle(veh, wDef.damage * (isFinisher ? 0.4 : 0.25));
          spawnParticleBurst(veh.x, veh.y, 14, 6, '#F59E0B', 75, 2.8, 0.3);
        }
      }

      if (hitPolice) {
        triggerWantedLevel(Math.max(2, p.wantedLevel + 1), 'Polis memuruna müdahale');
      } else if (hitSomeone) {
        triggerWantedLevel(Math.max(1, p.wantedLevel), isFinisher ? 'Ağır sokak kavgası' : 'Sokak kavgası');
      }
      return;
    }

    // Firearm Firing
    const currentAmmo = ammoCacheRef.current[weaponId] ?? 0;
    if (currentAmmo <= 0) {
      soundEngine.playClick();
      p.lastShotMs = nowMs;
      showToast(`${wDef.name} mermisi tükendi! Silahçıdan mermi al.`);
      return;
    }

    p.lastShotMs = nowMs;
    p.attackTimer = 0.16;
    p.muzzleFlashTimer = 0.09;
    w.camera.shake = Math.min(
      0.42,
      w.camera.shake + (weaponId === 'pompali' || weaponId === 'keskin' ? 0.12 : 0.045)
    );
    ammoCacheRef.current[weaponId] = Math.max(0, currentAmmo - 1);
    onConsumeAmmo?.(weaponId, 1);
    soundEngine.playGunshot(
      weaponId === 'pompali'
        ? 'shotgun'
        : weaponId === 'otomatik'
        ? 'rifle'
        : weaponId === 'keskin'
        ? 'sniper'
        : 'pistol'
    );

    const startX = p.x + Math.cos(p.angle) * 14;
    const startY = p.y + Math.sin(p.angle) * 14;
    const startZ = p.z + 18;
    spawnParticleBurst(startX, startY, startZ, 4, '#FEF08A', 45, 2.2, 0.16);

    let hitPed = false;
    let hitPolice = false;
    let hitVeh = false;

    for (let i = 0; i < wDef.pellets; i++) {
      const ang = p.angle + (Math.random() - 0.5) * wDef.spread;
      const dirX = Math.cos(ang);
      const dirY = Math.sin(ang);

      let bestDist = wDef.range;
      let hitTargetPed: NpcPedestrian | null = null;
      let hitTargetVeh: WorldVehicle | null = null;

      for (const ped of w.pedestrians) {
        const vx = ped.x - startX;
        const vy = ped.y - startY;
        const proj = vx * dirX + vy * dirY;
        if (proj <= 0 || proj >= bestDist) continue;
        const perp = Math.abs(vx * dirY - vy * dirX);
        if (perp <= 16) {
          bestDist = proj;
          hitTargetPed = ped;
          hitTargetVeh = null;
        }
      }

      for (const veh of w.vehicles) {
        if (veh.id === p.vehicleId) continue;
        const vx = veh.x - startX;
        const vy = veh.y - startY;
        const proj = vx * dirX + vy * dirY;
        if (proj <= 0 || proj >= bestDist) continue;
        const perp = Math.abs(vx * dirY - vy * dirX);
        if (perp <= (veh.isAircraft ? 32 : 22)) {
          bestDist = proj;
          hitTargetVeh = veh;
          hitTargetPed = null;
        }
      }

      const endX = startX + dirX * bestDist;
      const endY = startY + dirY * bestDist;
      const endZ = Math.max(4, p.z + 16);

      w.tracers.push({
        id: `tr_${Math.random().toString(36).slice(2, 8)}`,
        x1: startX,
        y1: startY,
        z1: startZ,
        x2: endX,
        y2: endY,
        z2: endZ,
        life: 0.14,
        maxLife: 0.14,
        color: weaponId === 'keskin' ? '#FBBF24' : '#FEF08A',
      });

      if (hitTargetPed) {
        hitPed = true;
        if (hitTargetPed.isPolice) hitPolice = true;
        hitTargetPed.knockVx = dirX * (210 + wDef.damage * 2.2);
        hitTargetPed.knockVy = dirY * (210 + wDef.damage * 2.2);
        hitTargetPed.hitTimer = 0.7;
        spawnParticleBurst(endX, endY, 16, 6, '#EF4444', 65, 2.8, 0.35);
      } else if (hitTargetVeh) {
        hitVeh = true;
        damageWorldVehicle(hitTargetVeh, wDef.damage * 0.45);
        spawnParticleBurst(endX, endY, 14, 6, '#F59E0B', 75, 3.0, 0.35);
      }
    }

    if (hitPolice) {
      triggerWantedLevel(Math.max(3, p.wantedLevel + 1), 'Polise ateş açıldı');
    } else if (hitPed) {
      triggerWantedLevel(Math.max(2, p.wantedLevel), 'Silahlı saldırı');
    } else if (hitVeh) {
      triggerWantedLevel(Math.max(1, p.wantedLevel), 'Araca ateş edildi');
    } else {
      triggerWantedLevel(Math.max(1, p.wantedLevel), 'Şehirde silah sesi');
    }
  };

  const advanceMissionStep = () => {
    const w = worldRef.current;
    const roleDef = getRoleById(profile.selectedRole);
    const mission = w.activeMission;
    soundEngine.playCashReward();

    if (w.stepIndex + 1 < mission.steps.length) {
      w.stepIndex += 1;
      const nextStep = mission.steps[w.stepIndex];
      showToast(`Adım tamamlandı. Yeni hedef: ${nextStep.locationName}`);
      return;
    }

    const inTimeBonus = w.missionTimeLeft > 0 ? 1.25 : 1.0;
    const cashEarned = Math.round(mission.cashReward * roleDef.rewardMultiplier * inTimeBonus);
    const respectEarned = mission.respectReward + (w.missionTimeLeft > 0 ? 25 : 0);

    w.stepIndex = 0;
    const matchingMissions = ROLE_MISSIONS.filter((m) => m.role === profile.selectedRole);
    if (matchingMissions.length > 0) {
      w.missionIndex = (w.missionIndex + 1) % matchingMissions.length;
      w.activeMission = matchingMissions[w.missionIndex];
    }
    w.missionTimeLeft = w.activeMission.timeLimitSec ?? 180;

    onMissionReward(
      cashEarned,
      respectEarned,
      `${mission.title} tamamlandı (+${formatTurkishCash(cashEarned)})`
    );
    showToast(
      inTimeBonus > 1
        ? `Zaman Bonusu ile Tamamlandı! +${formatTurkishCash(cashEarned)}`
        : `Görev Tamamlandı! +${formatTurkishCash(cashEarned)}`
    );
  };

  const handleInteract = () => {
    const w = worldRef.current;
    const p = w.player;
    const roleDef = getRoleById(profile.selectedRole);

    if (profile.soundEnabled) {
      soundEngine.startAmbient();
    }

    // 1. Inside an enterable building
    if (w.activeInteriorId) {
      if (nearInteriorExit) {
        exitInterior();
        return;
      }
      if (nearInteriorProp) {
        const action = nearInteriorProp.interactiveAction;
        if (w.activeInteriorId === 'a101' || w.activeInteriorId === 'bim') {
          const storeId = w.activeInteriorId;
          if (action === 'shelf') {
            soundEngine.playClick();
            setShelfModal({
              storeId,
              category: nearInteriorProp.productCategories?.[0] ?? 'all',
            });
            return;
          }
          if (action === 'checkout') {
            soundEngine.playClick();
            setCheckoutStoreId(storeId);
            return;
          }
          if (action === 'cashier_job') {
            soundEngine.playClick();
            w.isWorkingCashier = true;
            setCashierStoreId(storeId);
            return;
          }
        }
        if (
          action === 'rest' ||
          action === 'barber' ||
          action === 'restaurant' ||
          action === 'garage' ||
          action === 'garage_custom' ||
          action === 'shop' ||
          action === 'poultry' ||
          action === 'dealer' ||
          action === 'gunshop' ||
          action === 'mosque' ||
          action === 'clinic'
        ) {
          soundEngine.playClick();
          setBuildingModalId(w.activeInteriorId);
          return;
        }
      }
      return;
    }

    // 2. Active Mission Step (checked BEFORE building doors so tasks near houses/apartments/shops don't pull you inside!)
    const mission = w.activeMission;
    const currentStep = mission.steps[w.stepIndex];
    if (currentStep && Math.hypot(p.x - currentStep.targetX, p.y - currentStep.targetY) <= 112) {
      if (currentStep.workType && currentStep.workType !== 'none') {
        soundEngine.playClick();
        setActiveWorkStep(currentStep);
        return;
      }
      advanceMissionStep();
      return;
    }

    // 3. Near an enterable building door (must be on foot)
    if (!p.inVehicle && nearDoorBuilding) {
      enterInterior(nearDoorBuilding.interiorId);
      return;
    }

    // 4. Nearby Named Workplace NPC (Erdem, Lütfi, Battal, Ali Varış, Mustafa, Muammer, Polat, Orhan, Selim, Muhterem, Airport staff)
    if (!p.inVehicle && nearWorkplaceNpc) {
      soundEngine.playClick();
      setNpcDialogue(nearWorkplaceNpc);
      return;
    }

    // 4B. Manual Vehicle-Specific Operations (Plow/Sow Mode, Quarry Excavator->Truck Soil, Trailer Hitch, Beluga Cargo)
    if (p.inVehicle && p.vehicleId) {
      const activeVeh = w.vehicles.find((v) => v.id === p.vehicleId);
      if (activeVeh) {
        const isTractorVeh =
          !activeVeh.isAircraft &&
          (activeVeh.type === 'traktor' ||
            activeVeh.type === 'nh_60_66s' ||
            activeVeh.type === 'mf_6s' ||
            activeVeh.type === 'mf_5s' ||
            activeVeh.type === 'nh_t110' ||
            activeVeh.type === 'nh_t55');
        const canTowTrailer =
          !activeVeh.isAircraft &&
          (activeVeh.type === 'damperli_kamyon' ||
            activeVeh.type === 'van' ||
            activeVeh.type === 'ix35' ||
            isTractorVeh);
        const isBelugaOrCargo =
          activeVeh.isAircraft &&
          (activeVeh.type === 'plane_beluga' || activeVeh.type === 'plane_cargo');
        const inQuarry =
          activeVeh.x >= QUARRY_BOUNDS.xMin - 90 &&
          activeVeh.x <= QUARRY_BOUNDS.xMax + 90 &&
          activeVeh.y >= QUARRY_BOUNDS.yMin - 90 &&
          activeVeh.y <= QUARRY_BOUNDS.yMax + 90;
        const inPowerPlant =
          activeVeh.x >= POWER_PLANT_BOUNDS.xMin - 90 &&
          activeVeh.x <= POWER_PLANT_BOUNDS.xMax + 90 &&
          activeVeh.y >= POWER_PLANT_BOUNDS.yMin - 90 &&
          activeVeh.y <= POWER_PLANT_BOUNDS.yMax + 90;
        const onFieldArea =
          YENISEHIR_FIELDS.some(
            (f) =>
              activeVeh.x >= f.x - 40 &&
              activeVeh.x <= f.x + f.w + 40 &&
              activeVeh.y >= f.y - 40 &&
              activeVeh.y <= f.y + f.h + 40
          ) ||
          (activeVeh.x >= 1260 &&
            activeVeh.x <= 1940 &&
            activeVeh.y >= 2680 &&
            activeVeh.y <= 3180);

        // BelugaXL & Heavy Cargo Aircraft Operations
        if (isBelugaOrCargo) {
          const atEastApron =
            activeVeh.x >= 3380 &&
            activeVeh.x <= 4220 &&
            activeVeh.y >= 340 &&
            activeVeh.y <= 1320 &&
            (activeVeh.z || 0) < 30;
          const atPortDrop =
            Math.hypot(activeVeh.x - 5560, activeVeh.y - 5140) <= 230 &&
            (activeVeh.z || 0) < 95;
          const atPlantDrop = inPowerPlant && (activeVeh.z || 0) < 120;

          if (!activeVeh.hasCargo && atEastApron) {
            activeVeh.hasCargo = true;
            activeVeh.cargoType = 'beluga_cargo';
            spawnParticleBurst(activeVeh.x, activeVeh.y, 18, 22, '#38BDF8', 95, 5, 0.75);
            soundEngine.playCashReward();
            showToast(
              'BelugaXL ağır kargosu yüklendi! Yenişehir Limanı (mavi halka) veya Termik Santrale uçup teslim et.'
            );
            return;
          }
          if (activeVeh.hasCargo && activeVeh.cargoType === 'beluga_cargo' && (atPortDrop || atPlantDrop)) {
            activeVeh.hasCargo = false;
            activeVeh.cargoType = 'none';
            spawnParticleBurst(activeVeh.x, activeVeh.y, 24, 28, '#38BDF8', 110, 5.5, 0.85);
            soundEngine.playMissionSuccess();
            onMissionReward(
              1250,
              55,
              atPortDrop
                ? 'BelugaXL Yenişehir Limanı kargo operasyonu (+1.250 ₺)'
                : 'BelugaXL Termik Santral kargo operasyonu (+1.250 ₺)'
            );
            showToast('BelugaXL kargo teslim edildi! +1.250 ₺ (+55 İtibar)');
            return;
          }
        }

        // Excavator Soil Scooping & Direct Loading onto Dump Truck / Trailer at Quarry
        if (activeVeh.type === 'ekskavator' && inQuarry) {
          if (!activeVeh.hasCargo) {
            activeVeh.hasCargo = true;
            activeVeh.cargoType = 'soil';
            spawnParticleBurst(activeVeh.x, activeVeh.y, 16, 18, '#7C4D25', 80, 4.5, 0.65);
            soundEngine.playCashReward();
            showToast(
              'Ekskavatör kepçesi toprakla dolduruldu! Şimdi damperli kamyonun yanına gidip yükle.'
            );
            return;
          }
          const nearReceiver = w.vehicles.find(
            (v) =>
              v.id !== activeVeh.id &&
              (v.type === 'damperli_kamyon' || v.isTrailer || v.type === 'romork') &&
              Math.hypot(v.x - activeVeh.x, v.y - activeVeh.y) < 165
          );
          if (nearReceiver) {
            activeVeh.hasCargo = false;
            activeVeh.cargoType = 'none';
            nearReceiver.hasCargo = true;
            nearReceiver.cargoType = 'soil';
            // If loading onto a dump truck that has an attached trailer, fill the trailer too!
            if (nearReceiver.attachedTrailerId) {
              const tr = w.vehicles.find((t) => t.id === nearReceiver.attachedTrailerId);
              if (tr) {
                tr.hasCargo = true;
                tr.cargoType = 'soil';
                spawnParticleBurst(tr.x, tr.y, 16, 18, '#7C4D25', 85, 4.5, 0.7);
              }
            }
            spawnParticleBurst(nearReceiver.x, nearReceiver.y, 20, 22, '#7C4D25', 95, 5, 0.75);
            soundEngine.playMissionSuccess();
            showToast(
              'Toprak ekskavatörden kamyona/römorka yüklendi! Termik veya Beton Santraline taşı.'
            );
            return;
          }
        }

        // Toggle Tractor Plow / Sow Mode on Leveled Fields
        if (isTractorVeh && onFieldArea) {
          const nextMode = activeVeh.fieldMode === 'sow' ? 'plow' : 'sow';
          activeVeh.fieldMode = nextMode;
          soundEngine.playClick();
          showToast(
            nextMode === 'sow'
              ? 'Tarla Modu: EKİM (Tohum Sıraları — +55 ₺/döngü)'
              : 'Tarla Modu: SÜRME (Toprak Karıkları — +40 ₺/döngü)'
          );
          return;
        }

        // Manual Trailer Hitch / Detach (if not unloading soil at drop pad)
        if (
          canTowTrailer &&
          !(
            activeVeh.hasCargo &&
            activeVeh.cargoType !== 'food_order' &&
            (inPowerPlant || nearLocation?.kind === 'concrete')
          ) &&
          !(activeVeh.type === 'damperli_kamyon' && inQuarry && !activeVeh.hasCargo)
        ) {
          if (!activeVeh.attachedTrailerId) {
            const nearbyTrailer = w.vehicles.find(
              (v) =>
                (v.isTrailer || v.type === 'romork') &&
                !v.trailerParentId &&
                Math.hypot(v.x - activeVeh.x, v.y - activeVeh.y) <= 115
            );
            if (nearbyTrailer) {
              activeVeh.attachedTrailerId = nearbyTrailer.id;
              nearbyTrailer.trailerParentId = activeVeh.id;
              setTrailerAttachedUI(true);
              soundEngine.playCarDoor();
              showToast('Römork manuel olarak takıldı! Teslimatlarda +%60 yük primi kazanırsın.');
              return;
            }
          }
        }
      }
    }

    // 5. City Location Action (including separate quarry soil hauling jobs & Kasaba Şehitliği)
    if (nearLocation) {
      const activeVeh = p.vehicleId
        ? w.vehicles.find((v) => v.id === p.vehicleId)
        : null;

      // 5A. Sacred Kasaba Şehitliği — calm tribute action
      if (nearLocation.kind === 'sehitlik') {
        soundEngine.playMissionSuccess();
        onMissionReward(0, 25, 'Kasaba Şehitliği: Saygı duruşu ve dua (+25 İtibar)');
        showToast('Kasaba Şehitliği: Aziz şehitlerimize saygıyla anıldı (+25 İtibar)');
        return;
      }

      // 5B. Soil & Aggregate Quarry — strictly separate from farm fields (excavator scoops -> loads dump truck/trailer)
      if (nearLocation.kind === 'quarry') {
        if (activeVeh?.type === 'ekskavator') {
          if (!activeVeh.hasCargo) {
            activeVeh.hasCargo = true;
            activeVeh.cargoType = 'soil';
            spawnParticleBurst(activeVeh.x, activeVeh.y, 16, 18, '#7C4D25', 80, 4.5, 0.65);
            soundEngine.playCashReward();
            showToast('Kepçeye toprak alındı! Damperli kamyona yanaşıp E ile yükle.');
            return;
          }
          showToast('Kepçe dolu! Toprağı aktarmak için yanındaki damperli kamyon veya römorka yanaş.');
          return;
        }
        if (activeVeh?.type === 'damperli_kamyon') {
          if (activeVeh.hasCargo) {
            soundEngine.playClick();
            showToast('Kamyon kasası dolu! Toprağı Termik Santral veya Beton Santraline teslim et.');
            return;
          }
          activeVeh.hasCargo = true;
          activeVeh.cargoType = 'soil';
          if (activeVeh.attachedTrailerId) {
            const tr = w.vehicles.find((t) => t.id === activeVeh.attachedTrailerId);
            if (tr) {
              tr.hasCargo = true;
              tr.cargoType = 'soil';
              spawnParticleBurst(tr.x, tr.y, 16, 18, '#7C4D25', 85, 4.5, 0.7);
            }
          }
          spawnParticleBurst(activeVeh.x, activeVeh.y, 16, 18, '#7C4D25', 85, 4.5, 0.7);
          soundEngine.playCashReward();
          showToast(
            activeVeh.attachedTrailerId
              ? 'Kamyon ve römorka toprak yüklendi! Termik Santrale teslim edip +%60 prim al.'
              : 'Kamyona toprak yüklendi! Daha fazla kazanç için ekskavatör & römork kullanabilirsin.'
          );
          return;
        }
        soundEngine.playClick();
        showToast(
          'Toprak ocağında ekskavatöre binip kepçeyle toprak al ve damperli kamyona yükle!'
        );
        return;
      }

      // 5C. Deliver quarry soil/aggregate cargo strictly to Concrete Plant or Power Plant (NOT farm fields)
      if (
        activeVeh?.hasCargo &&
        activeVeh.cargoType !== 'food_order' &&
        activeVeh.cargoType !== 'beluga_cargo' &&
        (nearLocation.kind === 'concrete' || nearLocation.kind === 'power_plant')
      ) {
        let hadTrailerLoad = false;
        if (activeVeh.attachedTrailerId) {
          const tr = w.vehicles.find((t) => t.id === activeVeh.attachedTrailerId);
          if (tr) {
            hadTrailerLoad = Boolean(tr.hasCargo);
            tr.hasCargo = false;
            tr.cargoType = 'none';
            spawnParticleBurst(tr.x, tr.y, 18, 22, '#7C4D25', 95, 5, 0.75);
          }
        }
        activeVeh.hasCargo = false;
        activeVeh.cargoType = 'none';
        spawnParticleBurst(activeVeh.x, activeVeh.y, 18, 22, '#7C4D25', 95, 5, 0.75);
        soundEngine.playMissionSuccess();

        const isPower = nearLocation.kind === 'power_plant';
        const basePay = isPower ? 2600 : 2400;
        const roleBonus = profile.selectedRole === 'mustafa' ? 1.25 : 1.0;
        const trailerMult = activeVeh.attachedTrailerId ? (hadTrailerLoad ? 1.6 : 1.35) : 1.0;
        const payout = Math.round(basePay * roleBonus * trailerMult);
        const rep = isPower ? 65 : 55;
        const label = isPower ? 'Termik Santral toprak teslimatı' : 'Beton Santrali agrega teslimatı';
        onMissionReward(payout, rep, `${label} (+${formatTurkishCash(payout)})`);
        showToast(
          `${label} tamamlandı! +${formatTurkishCash(payout)}${activeVeh.attachedTrailerId ? ' (Römork Bonusu!)' : ''}`
        );
        return;
      }

      // 5D. Yemeksepeti Courier Hub: pick up hot food delivery orders
      if (nearLocation.kind === 'yemeksepeti') {
        if (!activeVeh) {
          soundEngine.playClick();
          showToast(
            'Önce kapıdaki S1000RR, R6 veya otomobiline bin; sonra sıcak Yemeksepeti paketi al!'
          );
          return;
        }
        if (activeVeh.hasCargo && activeVeh.cargoType === 'food_order') {
          soundEngine.playClick();
          showToast(
            'Sıcak sipariş zaten yüklü! Yenişehir Merkez, Tarım Tarlaları veya Belediye Meydanına teslim et.'
          );
          return;
        }
        activeVeh.hasCargo = true;
        activeVeh.cargoType = 'food_order';
        spawnParticleBurst(activeVeh.x, activeVeh.y, 14, 16, '#DB2777', 70, 3.8, 0.55);
        soundEngine.playCashReward();
        showToast(
          'Yemeksepeti sıcak paket yüklendi! Yenişehir Merkez, Tarlalar veya Belediye Meydanına hızlı teslim et.'
        );
        return;
      }

      // 5E. Deliver Yemeksepeti food order
      if (
        activeVeh?.hasCargo &&
        activeVeh.cargoType === 'food_order' &&
        (nearLocation.kind === 'yenisehir' ||
          nearLocation.kind === 'field' ||
          nearLocation.kind === 'municipality' ||
          nearLocation.kind === 'park')
      ) {
        activeVeh.hasCargo = false;
        activeVeh.cargoType = 'none';
        spawnParticleBurst(activeVeh.x, activeVeh.y, 16, 18, '#DB2777', 85, 4.2, 0.65);
        soundEngine.playMissionSuccess();

        const isBike =
          activeVeh.type === 'bmw_s1000rr' ||
          activeVeh.type === 'yamaha_r7' ||
          activeVeh.type === 'yamaha_r6' ||
          activeVeh.type === 'motor';
        const isMerkezDrop =
          nearLocation.kind === 'municipality' || nearLocation.kind === 'park';
        const basePay = isMerkezDrop ? 2150 : 1650;
        const payout = Math.round(basePay * (isBike ? 1.18 : 1.0));
        const rep = isMerkezDrop ? 50 : 38;
        onMissionReward(
          payout,
          rep,
          `Yemeksepeti teslimatı: ${nearLocation.name} (+${formatTurkishCash(payout)})`
        );
        showToast(
          `Yemeksepeti teslimatı tamamlandı! +${formatTurkishCash(payout)}${isBike ? ' (Hızlı Kurye Bonusu)' : ''}`
        );
        return;
      }

      if (nearLocation.kind === 'power_plant') {
        soundEngine.playClick();
        showToast(
          'Termik Santrale Toprak ve Agrega Ocağından ekskavatör & damperli kamyonla yük getir!'
        );
        return;
      }

      if (nearLocation.kind === 'yenisehir') {
        soundEngine.playCashReward();
        const ysCash = Math.round(950 * roleDef.rewardMultiplier);
        onMissionReward(ysCash, 30, `Yenişehir Sanayi & Liman kontrolü (+${formatTurkishCash(ysCash)})`);
        showToast(`Yenişehir Sanayi & Liman: +${formatTurkishCash(ysCash)} kazanıldı`);
        return;
      }

      if (nearLocation.kind === 'train_station') {
        handleToggleTrain();
        return;
      }

      if (nearLocation.kind === 'harbor') {
        soundEngine.playCashReward();
        const hbCash = Math.round(650 * roleDef.rewardMultiplier);
        onMissionReward(hbCash, 18, `Tez Deniz Limanı & Tuzla denetimi (+${formatTurkishCash(hbCash)})`);
        showToast(`Tez Deniz Limanı & Tuzla: Tuzlu deniz ve 5 gemilik filo hazır! (+${formatTurkishCash(hbCash)})`);
        return;
      }

      if (nearLocation.roleOwnerId) {
        if (nearLocation.roleOwnerId === profile.selectedRole) {
          soundEngine.playMissionSuccess();
          const jobCash = Math.round(1450 * roleDef.rewardMultiplier);
          onMissionReward(
            jobCash,
            50,
            `${nearLocation.name} - ${roleDef.characterName} Profesyonel Meslek Görevi (+${formatTurkishCash(jobCash)})`
          );
          showToast(`${nearLocation.name}: ${roleDef.characterName} meslek görevi başarıyla tamamlandı! +${formatTurkishCash(jobCash)}`);
          return;
        } else {
          const ownerRole = getRoleById(nearLocation.roleOwnerId);
          soundEngine.playClick();
          showToast(`Bu tesis ${ownerRole.characterName} (${ownerRole.profession}) uzmanlık alanıdır.`);
          return;
        }
      }

      if (nearLocation.kind === 'hospital') {
        healthRef.current = 100;
        energyRef.current = Math.min(100, energyRef.current + 50);
        p.wantedLevel = 0;
        p.wantedTimer = 0;
        soundEngine.playMissionSuccess();
        showToast('Sağlık Ocağı: Canın %100 yenilendi!');
        return;
      }
      if (nearLocation.kind === 'garage') {
        soundEngine.playClick();
        setBuildingModalId('garaj');
        return;
      }
      if (nearLocation.kind === 'dealer') {
        soundEngine.playClick();
        setBuildingModalId('oto_galeri');
        return;
      }
      if (nearLocation.kind === 'gunshop') {
        soundEngine.playClick();
        setBuildingModalId('silahci');
        return;
      }
      if (nearLocation.kind === 'poultry') {
        soundEngine.playClick();
        setBuildingModalId('tavukcu');
        return;
      }
      if (nearLocation.kind === 'mosque') {
        soundEngine.playClick();
        setBuildingModalId('cami');
        return;
      }
      if (nearLocation.kind === 'concrete' || nearLocation.id === 'loc_concrete') {
        soundEngine.playClick();
        setBuildingModalId('beton_santrali');
        return;
      }
      if (nearLocation.kind === 'gas') {
        energyRef.current = Math.min(100, energyRef.current + 25);
        soundEngine.playCashReward();
        showToast('Yozgat Akaryakıt: Yakıt ve lastik kontrolü yapıldı (+25 Enerji)');
        return;
      }
      soundEngine.playCashReward();
      const quickCash = Math.round(680 * roleDef.rewardMultiplier);
      onMissionReward(
        quickCash,
        22,
        `${nearLocation.name} saha işlemi (+${formatTurkishCash(quickCash)})`
      );
      showToast(`${nearLocation.name}: +${formatTurkishCash(quickCash)} kazanıldı`);
    }
  };

  const handleUpdateBasket = (productId: ProductId, delta: number) => {
    setBasket((prev) => {
      const nextQty = Math.max(0, (prev[productId] || 0) + delta);
      const copy = { ...prev };
      if (nextQty === 0) {
        delete copy[productId];
      } else {
        copy[productId] = nextQty;
      }
      return copy;
    });
  };

  const handleConfirmPurchase = () => {
    if (!checkoutStoreId) return;
    const totalCost = Object.entries(basket).reduce((sum, [pid, qty]) => {
      const prod = getProductById(pid as ProductId);
      const price = checkoutStoreId === 'a101' ? prod.a101Price : prod.bimPrice;
      return sum + price * (qty || 0);
    }, 0);

    if (totalCost <= 0 || profile.cash < totalCost) return;
    soundEngine.playCashReward();
    onPurchaseBasket(checkoutStoreId, basket, totalCost);
    setBasket({});
    setCheckoutStoreId(null);
    showToast(`Alışveriş tamamlandı! Ürünler çantana eklendi (-${formatTurkishCash(totalCost)})`);
  };

  const handleSpawnGarageVehicle = (vehicleId: VehicleId) => {
    const w = worldRef.current;
    const def = getVehicleById(vehicleId);
    const customColor = profile.vehicleCustomizations?.[vehicleId]?.color;
    const isCarOrSuv = def.vehicleClass === 'car' || def.vehicleClass === 'suv';
    const customBodyKit = isCarOrSuv ? (profile.vehicleCustomizations?.[vehicleId]?.bodyKit ?? 0) : 0;
    const fromDealer = buildingModalId === 'oto_galeri';
    if (fromDealer) {
      clearDealershipFrontage('veh_player_main');
    }
    const mainVeh = w.vehicles.find((v) => v.id === 'veh_player_main');
    if (mainVeh) {
      mainVeh.type = vehicleId;
      mainVeh.color = customColor || def.colorPrimary;
      mainVeh.bodyKit = customBodyKit;
      mainVeh.x = fromDealer ? DEALERSHIP_SPAWN_SPOT.x : 1320;
      mainVeh.y = fromDealer ? DEALERSHIP_SPAWN_SPOT.y : 1860;
      mainVeh.z = 0;
      mainVeh.angle = fromDealer ? DEALERSHIP_SPAWN_SPOT.angle : mainVeh.angle;
      mainVeh.speed = 0;
      mainVeh.health = 100;
      mainVeh.occupiedByPlayer = false;
      mainVeh.isTraffic = false;
    }
    soundEngine.playCarDoor();
    showToast(
      fromDealer
        ? `${def.name} tek başına Oto Galeri önüne çıkarıldı (%100 Sağlam)`
        : `${def.name} Erdem Oto Servis önüne çıkarıldı (%100 Sağlam)`
    );
  };

  const handleRepairActiveVehicle = (cost: number) => {
    if (cost > 0 && profile.cash < cost) return;
    const w = worldRef.current;
    const targetVeh =
      w.vehicles.find((v) => v.id === w.player.vehicleId) ??
      w.vehicles.find((v) => v.id === 'veh_player_main');
    if (targetVeh) {
      targetVeh.health = 100;
    }
    if (cost > 0) {
      onSpendCash(cost, 'Erdem Oto Servis Araç Tamiri');
    }
    showToast('Aracın tamamen onarıldı (%100 Dayanıklılık)');
  };

  const modalOpen = Boolean(
    shelfModal ||
      checkoutStoreId ||
      cashierStoreId ||
      buildingModalId ||
      activeWorkStep ||
      npcDialogue
  );

  // Stable refs so keyboard & RAF effects never re-subscribe 60x/sec
  const runtimeRef = useRef({
    profile,
    roomId,
    isPaused,
    modalOpen,
    onPauseToggle,
    onHudUpdate,
    onSyncLivePosition,
    onMissionReward,
  });
  runtimeRef.current = {
    profile,
    roomId,
    isPaused,
    modalOpen,
    onPauseToggle,
    onHudUpdate,
    onSyncLivePosition,
    onMissionReward,
  };

  const handleToggleTrailer = () => {
    const w = worldRef.current;
    const p = w.player;
    if (!p.inVehicle || !p.vehicleId) return;
    const veh = w.vehicles.find((v) => v.id === p.vehicleId);
    if (!veh || veh.isAircraft) return;
    if (veh.attachedTrailerId) {
      const tr = w.vehicles.find((t) => t.id === veh.attachedTrailerId);
      if (tr) {
        tr.trailerParentId = null;
        tr.speed = 0;
      }
      veh.attachedTrailerId = null;
      setTrailerAttachedUI(false);
      soundEngine.playCarDoor();
      showToast('Römork bırakıldı.');
      return;
    }
    const nearbyTrailer = w.vehicles.find(
      (v) =>
        (v.isTrailer || v.type === 'romork') &&
        !v.trailerParentId &&
        Math.hypot(v.x - veh.x, v.y - veh.y) <= 115
    );
    if (nearbyTrailer) {
      veh.attachedTrailerId = nearbyTrailer.id;
      nearbyTrailer.trailerParentId = veh.id;
      setTrailerAttachedUI(true);
      soundEngine.playCarDoor();
      showToast('Römork manuel olarak takıldı! (+%60 yük primi)');
    } else {
      showToast('Yakında takılacak boş römork yok.');
    }
  };

  const actionsRef = useRef({
    handleInteract,
    handleToggleVehicle,
    handleToggleTrailer,
    handleToggleGear,
    handleJump,
    handleAttackOrShoot,
    handleCycleWeapon,
    onPauseToggle,
  });
  actionsRef.current = {
    handleInteract,
    handleToggleVehicle,
    handleToggleTrailer,
    handleToggleGear,
    handleJump,
    handleAttackOrShoot,
    handleCycleWeapon,
    onPauseToggle,
  };

  // Keyboard bindings (stable [] deps)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      worldRef.current.keys.add(key);
      if (key === 'e' || key === 'f') {
        actionsRef.current.handleInteract();
      } else if (key === 'v') {
        actionsRef.current.handleToggleVehicle();
      } else if (key === 'r') {
        actionsRef.current.handleToggleTrailer();
      } else if (key === 'g') {
        actionsRef.current.handleToggleGear();
      } else if (key === 'q') {
        actionsRef.current.handleCycleWeapon();
      } else if (key === ' ') {
        if (worldRef.current.train.occupiedByPlayer) {
          e.preventDefault();
          soundEngine.playTrainHorn();
        } else if (!worldRef.current.player.inVehicle && !worldRef.current.activeInteriorId) {
          e.preventDefault();
          actionsRef.current.handleJump();
        }
      } else if (key === 'j') {
        actionsRef.current.handleAttackOrShoot();
      } else if (key === 'escape') {
        actionsRef.current.onPauseToggle();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      worldRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Unified Simulation Loop (shared across 2D and 3D modes, stable [] deps)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;
    let minimapTick = 0.1;
    let lastHudKey = '';
    const remoteListBuf: Array<any> = [];
    let lastSurface = 'asphalt';
    let lastBumpMs = 0;
    let lastFieldTipMs = 0;
    let lastFieldPctMilestone = -1;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const rt = runtimeRef.current;
      const curProfile = rt.profile;
      const curRenderMode = curProfile.renderMode ?? '3d';
      const w = worldRef.current;
      const p = w.player;
      const roleDef = getRoleById(curProfile.selectedRole);
      const anyPaused = rt.isPaused || rt.modalOpen;

      if (!anyPaused) {
        // Brief tactile hitstop freeze-frame on heavy melee impacts
        if (w.hitstopTimer > 0) {
          w.hitstopTimer = Math.max(0, w.hitstopTimer - dt);
        }
        // Day/Night & Dynamic Weather Clock
        w.timeOfDay = (w.timeOfDay + dt * 0.14) % 24;
        w.weatherTimer += dt;
        if (w.weatherTimer >= 55) {
          w.weatherTimer = 0;
          const seq: Array<Exclude<WeatherMode, 'auto'>> = ['gunesli', 'sisli', 'yagmurlu'];
          const idx = seq.indexOf(w.autoWeather);
          w.autoWeather = seq[(idx + 1) % seq.length];
        }

        if (w.missionTimeLeft > 0) {
          w.missionTimeLeft = Math.max(0, w.missionTimeLeft - dt);
        }

        // Ripen sown agricultural fields automatically into golden harvest-ready wheat
        for (const fs of w.fieldStates) {
          if (fs.phase === 'sown') {
            fs.ripenTimer += dt;
            if (fs.ripenTimer >= 16) {
              fs.phase = 'ready';
              fs.progress = 0;
              fs.ripenTimer = 0;
              const fLabel = `Tarla ${Number(fs.id.split('_')[1]) + 1}`;
              showToast(`${fLabel} olgunlaştı! Biçerdöver ile hasat yapabilirsiniz.`);
            }
          }
        }

        p.attackTimer = Math.max(0, p.attackTimer - dt);
        p.hitTimer = Math.max(0, p.hitTimer - dt);
        p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
        w.camera.shake = Math.max(0, w.camera.shake - dt * 4.5);
        w.sirenCooldown = Math.max(0, w.sirenCooldown - dt);
        w.policeShotCooldown = Math.max(0, w.policeShotCooldown - dt);
        if (p.attackTimer === 0) {
          p.stamina = Math.min(100, p.stamina + dt * 12);
        }
        for (const v of w.vehicles) {
          if (v.doorOpenTimer > 0) {
            v.doorOpenTimer = Math.max(0, v.doorOpenTimer - dt);
          }
        }

        // Decay tracers & simulate particles
        for (let i = w.tracers.length - 1; i >= 0; i--) {
          w.tracers[i].life -= dt;
          if (w.tracers[i].life <= 0) w.tracers.splice(i, 1);
        }
        for (let i = w.particles.length - 1; i >= 0; i--) {
          const pt = w.particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            w.particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.z = Math.max(0, pt.z + pt.vz * dt);
          pt.vz -= 160 * dt;
        }

        // Joystick + Keyboard Unified Direction Input (sx: left=-1/right=+1, sy: forward=-1/backward=+1)
        let sx = w.joyVector.x;
        let sy = w.joyVector.y;
        if (w.keys.has('w') || w.keys.has('arrowup')) sy -= 1;
        if (w.keys.has('s') || w.keys.has('arrowdown')) sy += 1;
        if (w.keys.has('a') || w.keys.has('arrowleft')) sx -= 1;
        if (w.keys.has('d') || w.keys.has('arrowright')) sx += 1;

        const inputMag = Math.hypot(sx, sy);
        if (inputMag > 1) {
          sx /= inputMag;
          sy /= inputMag;
        }

        const gas = w.gasPressed || w.keys.has('w') || w.keys.has('arrowup');
        const brake = w.brakePressed || w.keys.has('s') || w.keys.has('arrowdown') || w.keys.has(' ');
        const climb = w.climbPressed || w.keys.has('shift');
        const descend = w.descendPressed || w.keys.has('control') || w.keys.has('c');

        if (w.activeInteriorId) {
          // Interior Walking
          const interior = INTERIORS[w.activeInteriorId];
          const ip = w.interiorPlayer;
          const speed = 158;
          if (Math.hypot(sx, sy) > 0.08) {
            const ang = Math.atan2(sy, sx);
            ip.angle = ang;
            ip.walkPhase += dt * 11;
            const resolved = resolveInteriorCollisions(
              interior,
              ip.x + Math.cos(ang) * speed * dt,
              ip.y + Math.sin(ang) * speed * dt,
              14
            );
            ip.x = resolved.x;
            ip.y = resolved.y;
          }

          for (const npc of w.interiorNpcs) {
            if (npc.role !== 'customer') continue;
            npc.waitTimer -= dt;
            if (npc.waitTimer <= 0) {
              npc.waitTimer = 3.5 + Math.random() * 4;
              npc.targetX = 180 + Math.random() * (interior.width - 280);
              npc.targetY = 135 + Math.random() * (interior.height - 230);
            }
            const dx = npc.targetX - npc.x;
            const dy = npc.targetY - npc.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 6) {
              npc.x += (dx / dist) * 42 * dt;
              npc.y += (dy / dist) * 42 * dt;
            }
          }
        } else if (w.train.occupiedByPlayer) {
          // Drivable Perimeter Train (No profession required — earn money station to station)
          const tr = w.train;
          const trainBrake = w.brakePressed || w.keys.has('s') || w.keys.has('arrowdown');
          if (gas) {
            tr.speed = Math.min(TRAIN_MAX_SPEED, tr.speed + 210 * dt);
          } else if (trainBrake) {
            tr.speed = Math.max(-160, tr.speed - 280 * dt);
          } else {
            if (tr.speed > 0) tr.speed = Math.max(0, tr.speed - 78 * dt);
            else if (tr.speed < 0) tr.speed = Math.min(0, tr.speed + 78 * dt);
          }

          tr.s = wrapTrackS(tr.s + tr.speed * dt);
          syncTrainPose(tr);
          p.x = tr.x;
          p.y = tr.y;
          p.z = tr.z;
          p.angle = tr.angle;
          p.speed = Math.abs(tr.speed);
          tr.hornTimer = Math.max(0, tr.hornTimer - dt);

          // Check station arrival reward
          for (const st of TRAIN_STATIONS) {
            if (getCircularTrackDistance(tr.s, st.s) < 165 && st.id !== tr.lastStationId) {
              tr.lastStationId = st.id;
              const speedSign = tr.speed >= 0 ? 1 : -1;
              const nextSt = getNextStation(st.id, speedSign);
              tr.nextStationId = nextSt.id;
              tr.totalTrips += 1;
              soundEngine.playCashReward();
              rt.onMissionReward(
                TRAIN_REWARD_CASH,
                TRAIN_REWARD_RESPECT,
                `Tren seferi: ${st.name} (+${formatTurkishCash(TRAIN_REWARD_CASH)})`
              );
              showToast(
                `${st.shortName} durağına ulaştın! +${formatTurkishCash(TRAIN_REWARD_CASH)} · Sonraki: ${nextSt.shortName}`
              );
              break;
            }
          }
        } else if (p.inVehicle && p.vehicleId) {
          const veh = w.vehicles.find((v) => v.id === p.vehicleId);
          if (veh && veh.isAircraft) {
            // Flyable Aircraft Simulation
            const airDef = getAircraftById(veh.type);
            const isFighter =
              veh.type === 'plane_f35' ||
              veh.type === 'plane_kaan' ||
              veh.type === 'plane_f16' ||
              veh.type === 'plane_fighter';
            const isWidebody =
              veh.type === 'plane_a380' ||
              veh.type === 'plane_b787' ||
              veh.type === 'plane_beluga' ||
              veh.type === 'plane_cargo' ||
              veh.type === 'plane_airliner';
            const isTrainer = veh.type === 'plane_hurkus';
            const maxAirSpd = airDef.maxSpeed;
            const maxCeiling = isFighter ? 360 : isWidebody ? 310 : 280;
            const climbRate = isFighter ? 102 : isTrainer ? 82 : isWidebody ? 56 : 68;
            const maxBank = isFighter ? 0.54 : isWidebody ? 0.24 : isTrainer ? 0.44 : 0.36;
            const rollBlend = isFighter ? 8.5 : isWidebody ? 3.2 : 6.0;

            // Fully Manual Throttle: planes ONLY accelerate when holding GAZ (no auto-throttle or cruise floor)
            if (gas) {
              p.speed = Math.min(maxAirSpd, p.speed + airDef.acceleration * (isFighter ? 1.12 : 1) * dt);
            } else if (brake) {
              const minSpd = veh.z > 2 ? 0 : -65;
              p.speed = Math.max(minSpd, p.speed - airDef.acceleration * (isWidebody ? 0.95 : 1.18) * dt);
            } else {
              // Natural aerodynamic / rolling deceleration when throttle is released
              const dragRate = veh.z > 2 ? (isWidebody ? 32 : 42) : 56;
              if (p.speed > 0) {
                p.speed = Math.max(0, p.speed - dragRate * dt);
              } else if (p.speed < 0) {
                p.speed = Math.min(0, p.speed + dragRate * 1.5 * dt);
              }
            }

            const steer = Math.abs(sx) > 0.08 ? sx : 0;
            if (Math.abs(p.speed) > 12) {
              p.angle += steer * airDef.turnRate * dt;
            }
            const targetRoll = steer * maxBank * Math.min(1, p.speed / 180);
            veh.roll += (targetRoll - veh.roll) * Math.min(1, dt * rollBlend);

            // Fighter jet afterburner vapor trail at high throttle
            if (
              isFighter &&
              gas &&
              p.speed > 260 &&
              Math.random() < 0.55 &&
              w.particles.length < 160
            ) {
              w.particles.push({
                id: `jet_${Math.random().toString(36).slice(2, 8)}`,
                x: p.x - Math.cos(p.angle) * 28 + (Math.random() - 0.5) * 4,
                y: p.y - Math.sin(p.angle) * 28 + (Math.random() - 0.5) * 4,
                z: veh.z + 2,
                vx: -Math.cos(p.angle) * 35,
                vy: -Math.sin(p.angle) * 35,
                vz: 2,
                life: 0.35,
                maxLife: 0.35,
                size: 4.5,
                color: veh.type === 'plane_kaan' || veh.type === 'plane_f35' ? '#60A5FA' : '#FDBA74',
              });
            }

            const prevAirZ = veh.z;
            if (climb && p.speed >= airDef.takeoffSpeed * 0.72) {
              veh.z = Math.min(maxCeiling, veh.z + climbRate * dt);
              veh.pitch += ((isFighter ? 0.28 : isWidebody ? 0.17 : 0.22) - veh.pitch) * Math.min(1, dt * 5);
            } else if (descend && veh.z > 0) {
              veh.z = Math.max(0, veh.z - (climbRate * 0.92) * dt);
              veh.pitch += ((isWidebody ? -0.14 : -0.19) - veh.pitch) * Math.min(1, dt * 5);
              if (veh.z === 0 && !veh.gearDown) {
                veh.gearDown = true;
              }
            } else {
              veh.pitch *= Math.pow(0.08, dt);
              if (veh.z > 0 && p.speed < airDef.takeoffSpeed * 0.65) {
                veh.z = Math.max(0, veh.z - 42 * dt);
              }
            }
            // Realistic touchdown tire smoke puffs on runway contact
            if (prevAirZ > 2 && veh.z === 0 && Math.abs(p.speed) > 75) {
              soundEngine.playSpeedBump(0.55);
              for (let s = 0; s < 4; s++) {
                if (w.particles.length >= 160) break;
                w.particles.push({
                  id: `td_${Math.random().toString(36).slice(2, 8)}`,
                  x: p.x + (Math.random() - 0.5) * 16,
                  y: p.y + (Math.random() - 0.5) * 16,
                  z: 2,
                  vx: -Math.cos(p.angle) * 35 + (Math.random() - 0.5) * 28,
                  vy: -Math.sin(p.angle) * 35 + (Math.random() - 0.5) * 28,
                  vz: 14 + Math.random() * 14,
                  life: 0.7,
                  maxLife: 0.7,
                  size: 7.5,
                  color: '#E2E8F0',
                });
              }
            }

            const nx = p.x + Math.cos(p.angle) * p.speed * dt;
            const ny = p.y + Math.sin(p.angle) * p.speed * dt;
            const col = resolveBuildingCollisions(nx, ny, 34, veh.z);
            if (col.hit && Math.abs(p.speed) > 95) {
              soundEngine.playCrash(0.85);
              veh.health = Math.max(10, veh.health - 15);
              applyPlayerDamage(12);
              p.speed *= veh.z < 12 ? 0.3 : 0.45;
            }
            p.x = col.x;
            p.y = col.y;
            p.z = veh.z;
            veh.x = p.x;
            veh.y = p.y;
            veh.angle = p.angle;
            veh.speed = p.speed;

            // Live Aircraft Turbine / Afterburner / Propeller Audio
            const isPropAircraft =
              veh.type === 'plane_prop' ||
              veh.type === 'plane_crop' ||
              veh.type === 'plane_stunt' ||
              veh.type === 'plane_seaplane' ||
              veh.type === 'plane_twin' ||
              veh.type === 'plane_glider' ||
              veh.type === 'plane_bush' ||
              veh.type === 'plane_vintage' ||
              veh.type === 'plane_rescue' ||
              veh.type === 'plane_fire' ||
              veh.type === 'plane_hurkus';
            soundEngine.updateVehicleAudio({
              kind: isFighter ? 'fighter' : isPropAircraft ? 'prop_plane' : 'airliner',
              speedRatio: Math.abs(p.speed) / Math.max(120, maxAirSpd),
              throttle: gas,
              engineLevel: 1,
            });
          } else if (veh) {
            // Realistic Ground Vehicle Physics:
            // Lateral Tire-Slip / Drift Velocity (vx, vy), 6-Gear Torque Curve, Weight Transfer & Speed-Sensitive Steering
            const vehDef = getVehicleById(veh.type);
            const isCarOrSuv = vehDef.vehicleClass === 'car' || vehDef.vehicleClass === 'suv';
            const cust = isCarOrSuv ? curProfile.vehicleCustomizations?.[vehDef.id] : undefined;
            const engineLvl = isCarOrSuv ? (cust?.engineLevel ?? 1) : 1;
            const engineMult = isCarOrSuv ? 1 + (engineLvl - 1) * 0.2 : 1;
            const brakeMult = isCarOrSuv ? 1 + ((cust?.brakeLevel ?? 1) - 1) * 0.18 : 1;
            const handlingMult = isCarOrSuv ? 1 + ((cust?.handlingLevel ?? 1) - 1) * 0.13 : 1;

            const surface = getTerrainSurface(p.x, p.y);
            const surfPhys = getSurfacePhysics(surface);
            const slope = getTerrainSlope(p.x, p.y);
            const fwdX = Math.cos(p.angle);
            const fwdY = Math.sin(p.angle);
            const rightX = -fwdY;
            const rightY = fwdX;
            const slopeAlong = fwdX * slope.gx + fwdY * slope.gy;
            const handbrake = w.driftPressed || w.keys.has(' ');

            // Initialize / decompose world velocity into forward & lateral tire axes
            let vx = veh.vx ?? fwdX * p.speed;
            let vy = veh.vy ?? fwdY * p.speed;
            let fwdVel = vx * fwdX + vy * fwdY;
            let latVel = vx * rightX + vy * rightY;

            const healthFactor = veh.health < 45 ? 0.65 : 1.0;
            const isFarmHeavy =
              vehDef.bodyStyle === 'tractor' || vehDef.bodyStyle === 'harvester';
            const isHeavyCommercial =
              veh.type === 'beton_mikseri' ||
              veh.type === 'damperli_kamyon' ||
              veh.type === 'ekskavator' ||
              veh.type === 'mercedes_travego' ||
              veh.type === 'forklift';
            const isHarvester = vehDef.bodyStyle === 'harvester';
            const offRoadSurface = surface === 'dirt' || surface === 'grass';
            const farmSpeedBonus = isFarmHeavy && offRoadSurface ? 1.18 : 1.0;
            const farmGripBonus = isFarmHeavy && offRoadSurface ? 1.38 : 1.0;
            const maxSpd =
              vehDef.maxSpeed *
              0.62 *
              engineMult *
              roleDef.speedBonus *
              (isFarmHeavy && offRoadSurface ? Math.max(0.92, surfPhys.speedMultiplier * farmSpeedBonus) : surfPhys.speedMultiplier) *
              healthFactor;
            const speedRatio = Math.min(1.0, Math.abs(fwdVel) / Math.max(100, maxSpd));

            // Automatic 6-gear torque multiplier (high low-end diesel torque for heavy rigs)
            const gearCurve = isFarmHeavy || isHeavyCommercial
              ? 1.48 - 0.56 * Math.pow(speedRatio, 1.15)
              : 1.24 - 0.48 * Math.pow(speedRatio, 1.35);
            const isTwoWheeler =
              vehDef.vehicleClass === 'motorcycle' || vehDef.vehicleClass === 'bicycle';
            const massFactor = isTwoWheeler
              ? 1.12
              : isFarmHeavy
                ? 0.9
                : isHeavyCommercial
                  ? 0.84
                  : Math.min(1.28, Math.max(0.56, 1380 / Math.max(240, vehDef.mass)));
            const effGrip = Math.min(1.25, surfPhys.grip * farmGripBonus);
            const effAccel = vehDef.acceleration * 0.64 * engineMult * massFactor * gearCurve * effGrip;

            const prevFwdVel = fwdVel;
            if (gas && !handbrake) {
              fwdVel = Math.min(maxSpd, fwdVel + effAccel * dt);
            } else if (handbrake) {
              fwdVel *= Math.pow(isHeavyCommercial ? 0.28 : surface === 'dirt' ? 0.42 : 0.36, dt);
            } else if (brake) {
              if (fwdVel > 12) {
                fwdVel = Math.max(0, fwdVel - vehDef.braking * brakeMult * effGrip * (isHeavyCommercial ? 1.12 : 1) * dt);
              } else {
                fwdVel = Math.max(isFarmHeavy || isHeavyCommercial ? -78 : -96, fwdVel - effAccel * 0.62 * dt);
              }
            } else {
              // Natural rolling resistance + light engine braking (stronger anti-jitter stop threshold for heavy trucks)
              fwdVel *= Math.pow(surfPhys.drag * (isFarmHeavy || isHeavyCommercial ? 0.74 : 0.88), dt);
              if (Math.abs(fwdVel) < (isHeavyCommercial ? 4.5 : 2.8)) fwdVel = 0;
            }

            // Uphill drag / downhill acceleration (heavy diesel trucks & tractors climb hills smoothly)
            fwdVel -= slopeAlong * (isFarmHeavy || isHeavyCommercial ? 92 : 205) * dt;

            // Speed-sensitive steering (agile low-speed turning, composed stability at highway speeds)
            let steerVal = 0;
            const driftSteerBoost = handbrake && Math.abs(fwdVel) > 85 ? 1.48 : 1.0;
            if (curRenderMode === '3d') {
              steerVal = Math.abs(sx) > 0.08 ? sx : 0;
              const lowSpeedAuthority = Math.min(1, Math.abs(fwdVel) / 68 + 0.24);
              const highSpeedDamp = 1 - Math.min(0.36, speedRatio * 0.34);
              const revDir = fwdVel < -6 ? -1 : 1;
              const steerGrip = Math.min(1.28, vehDef.grip * handlingMult * surfPhys.grip);
              p.angle +=
                steerVal *
                vehDef.handling *
                0.92 *
                lowSpeedAuthority *
                highSpeedDamp *
                steerGrip *
                revDir *
                driftSteerBoost *
                dt;
            } else {
              const worldInput = isoVectorToWorld(sx, sy);
              if (Math.hypot(worldInput.wx, worldInput.wy) > 0.14) {
                const targetAngle = Math.atan2(worldInput.wy, worldInput.wx);
                let diff = targetAngle - p.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                steerVal = Math.max(-1, Math.min(1, diff * 2));
                p.angle += diff * Math.min(1, vehDef.handling * handlingMult * driftSteerBoost * dt * 2.1);
                if (!gas && !brake && !handbrake && Math.abs(fwdVel) < 120) {
                  fwdVel = Math.min(maxSpd * 0.72, fwdVel + effAccel * 0.75 * dt);
                }
              }
            }

            // Recompute rotated basis so lateral slip naturally creates realistic drift slides!
            const nFwdX = Math.cos(p.angle);
            const nFwdY = Math.sin(p.angle);
            const nRightX = -nFwdY;
            const nRightY = nFwdX;

            // Transfer momentum across old/new heading when turning or drifting
            const worldVxPre = fwdX * fwdVel + rightX * latVel;
            const worldVyPre = fwdY * fwdVel + rightY * latVel;
            fwdVel = worldVxPre * nFwdX + worldVyPre * nFwdY;
            latVel = worldVxPre * nRightX + worldVyPre * nRightY;

            // Lateral tire grip damping (deep agricultural lug-tire bite on soil/fields!)
            const onCropField = YENISEHIR_FIELDS.some(
              (f) => p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h
            );
            const workingField = onCropField;
            const tireGrip = handbrake
              ? isFarmHeavy ? 3.8 : 1.75
              : isFarmHeavy && workingField
                ? 9.6
                : surface === 'dirt' || surface === 'grass' || surface === 'rock'
                  ? (isFarmHeavy ? 7.4 : 4.2) * surfPhys.grip * vehDef.grip
                  : 8.6 * handlingMult * vehDef.grip;
            latVel *= Math.exp(-tireGrip * dt);
            if (Math.abs(latVel) < 0.8) latVel = 0;

            // Weight transfer pitch (squat under hard acceleration, dive under hard braking)
            const accelDelta = (fwdVel - prevFwdVel) / Math.max(0.016, dt);
            const targetPitch = Math.max(
              -0.085,
              Math.min(0.075, (accelDelta / 920) * vehDef.suspensionTravel * 0.085)
            );
            veh.pitch += (targetPitch - veh.pitch) * Math.min(1, dt * (isFarmHeavy || isHeavyCommercial ? 4.6 : 8.5));

            // Lateral G-force body roll (deep lean for superbikes, heavier slower sway for farm/commercial rigs)
            const slipIntensity = Math.min(1.4, Math.abs(latVel) / 145);
            if (isTwoWheeler) {
              const targetRoll = -steerVal * (0.48 + slipIntensity * 0.08) * Math.min(1, Math.abs(fwdVel) / 135);
              veh.roll += (targetRoll - veh.roll) * Math.min(1, dt * 8.5);
            } else {
              const furrowRock =
                isFarmHeavy && workingField && Math.abs(fwdVel) > 20
                  ? Math.sin(now * 0.0045) * 0.009
                  : 0;
              const targetRoll =
                (steerVal * (isFarmHeavy || isHeavyCommercial ? 0.032 : 0.052) + (latVel / 420) * 0.05) *
                  vehDef.suspensionTravel *
                  Math.min(1, Math.abs(fwdVel) / 140 + 0.15) +
                furrowRock;
              veh.roll += (targetRoll - veh.roll) * Math.min(1, dt * (isFarmHeavy || isHeavyCommercial ? 4.2 : 7.5));
            }

            // Step-by-Step Agriculture: Plow (Sürme) -> Sow (Ekim) -> Ripen (Büyüme) -> Harvest (Hasat)
            if (isFarmHeavy && workingField && Math.abs(fwdVel) > 16) {
              const yeniIdx = YENISEHIR_FIELDS.findIndex(
                (f) => p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h
              );
              const targetPlotId = `yeni_${yeniIdx}`;
              const plot = yeniIdx >= 0 ? w.fieldStates.find((s) => s.id === targetPlotId) : undefined;
              const plotLabel = `Tarla ${yeniIdx + 1}`;
              const isSowing = !isHarvester && veh.fieldMode === 'sow';
              if (plot) {
                if (plot.phase === 'idle' && !isHarvester && !isSowing) {
                  plot.progress = Math.min(100, plot.progress + dt * 28);
                  const stepBucket = Math.floor(plot.progress / 25) * 25;
                  if (stepBucket >= 25 && stepBucket < 100 && stepBucket !== lastFieldPctMilestone) {
                    lastFieldPctMilestone = stepBucket;
                    showToast(`${plotLabel} sürme: %${stepBucket}`);
                  }
                  if (plot.progress >= 100) {
                    plot.phase = 'plowed';
                    plot.progress = 0;
                    lastFieldPctMilestone = -1;
                    rt.onMissionReward(180, 12, `${plotLabel} sürüldü! Ekim için hazır.`);
                    showToast(`${plotLabel} sürüldü (+180 ₺)! Şimdi Ekim moduna geçip tohum ekin.`);
                  }
                } else if (plot.phase === 'plowed' && isSowing) {
                  plot.progress = Math.min(100, plot.progress + dt * 30);
                  const stepBucket = Math.floor(plot.progress / 25) * 25;
                  if (stepBucket >= 25 && stepBucket < 100 && stepBucket !== lastFieldPctMilestone) {
                    lastFieldPctMilestone = stepBucket;
                    showToast(`${plotLabel} ekim: %${stepBucket}`);
                  }
                  if (plot.progress >= 100) {
                    plot.phase = 'sown';
                    plot.progress = 0;
                    plot.ripenTimer = 0;
                    lastFieldPctMilestone = -1;
                    rt.onMissionReward(220, 15, `${plotLabel} ekildi! Ekinler büyüyor.`);
                    showToast(`${plotLabel} tohum ekildi (+220 ₺)! Ekinler yakında olgunlaşacak.`);
                  }
                } else if (plot.phase === 'ready' && isHarvester) {
                  plot.progress = Math.min(100, plot.progress + dt * 32);
                  const stepBucket = Math.floor(plot.progress / 25) * 25;
                  if (stepBucket >= 25 && stepBucket < 100 && stepBucket !== lastFieldPctMilestone) {
                    lastFieldPctMilestone = stepBucket;
                    showToast(`${plotLabel} hasat: %${stepBucket}`);
                  }
                  if (plot.progress >= 100) {
                    plot.phase = 'idle';
                    plot.progress = 0;
                    lastFieldPctMilestone = -1;
                    rt.onMissionReward(520, 28, `${plotLabel} hasadı tamamlandı!`);
                    showToast(`${plotLabel} hasat tamamlandı (+520 ₺)! Tarla tekrar sürülebilir.`);
                  }
                } else if (now - lastFieldTipMs > 3800) {
                  lastFieldTipMs = now;
                  if (plot.phase === 'idle') {
                    showToast(`${plotLabel}: Önce traktörde "Sürme" modu ile tarlayı sürün.`);
                  } else if (plot.phase === 'plowed') {
                    showToast(`${plotLabel}: Tarla sürüldü! Traktörde "Ekim" moduna geçip tohum ekin.`);
                  } else if (plot.phase === 'sown') {
                    const left = Math.max(1, Math.ceil(16 - plot.ripenTimer));
                    showToast(`${plotLabel}: Ekinler büyüyor (${left} sn kaldı).`);
                  } else if (plot.phase === 'ready') {
                    showToast(`${plotLabel}: Hasada hazır! Biçerdöver ile biçin.`);
                  }
                }
              }
              if (isHarvester && Math.random() < 0.78 && w.particles.length < 160) {
                w.particles.push({
                  id: `chaff_${Math.random().toString(36).slice(2, 8)}`,
                  x: p.x + nFwdX * 20 + (Math.random() - 0.5) * 32,
                  y: p.y + nFwdY * 20 + (Math.random() - 0.5) * 32,
                  z: 4,
                  vx: (Math.random() - 0.5) * 36 - nFwdX * 26,
                  vy: (Math.random() - 0.5) * 36 - nFwdY * 26,
                  vz: 20 + Math.random() * 18,
                  life: 0.65,
                  maxLife: 0.65,
                  size: 6.2,
                  color: Math.random() < 0.62 ? '#EAB308' : '#CA8A04',
                });
              } else if (!isHarvester && Math.random() < 0.62 && w.particles.length < 160) {
                w.particles.push({
                  id: `furrow_${Math.random().toString(36).slice(2, 8)}`,
                  x: p.x - nFwdX * 16 + (Math.random() - 0.5) * 18,
                  y: p.y - nFwdY * 16 + (Math.random() - 0.5) * 18,
                  z: 2.5,
                  vx: (Math.random() - 0.5) * 24 - nFwdX * 18,
                  vy: (Math.random() - 0.5) * 24 - nFwdY * 18,
                  vz: 12 + Math.random() * 12,
                  life: 0.55,
                  maxLife: 0.55,
                  size: isSowing ? 5.2 : 5.8,
                  color: isSowing
                    ? Math.random() < 0.6
                      ? '#4ADE80'
                      : '#FACC15'
                    : Math.random() < 0.5
                      ? '#5C4033'
                      : '#7C5A3C',
                });
              }
            }

            // Tire smoke & dirt dust particles on slip, drift, or off-road
            if (
              Math.abs(fwdVel) > (isFarmHeavy ? 42 : 80) &&
              (Math.abs(latVel) > 48 ||
                (handbrake && Math.abs(steerVal) > 0.2) ||
                surface === 'dirt' ||
                (isFarmHeavy && onCropField)) &&
              Math.random() < (Math.abs(latVel) > 65 ? 0.65 : 0.4) &&
              w.particles.length < 150
            ) {
              const dustColor = surface === 'dirt' || onCropField ? '#9A7B56' : '#CBD5E1';
              w.particles.push({
                id: `skid_${Math.random().toString(36).slice(2, 8)}`,
                x: p.x - nFwdX * 18 + (Math.random() - 0.5) * 10,
                y: p.y - nFwdY * 18 + (Math.random() - 0.5) * 10,
                z: 2,
                vx: (Math.random() - 0.5) * 28,
                vy: (Math.random() - 0.5) * 28,
                vz: 14 + Math.random() * 14,
                life: 0.45,
                maxLife: 0.45,
                size: isFarmHeavy ? 6.0 : 4.5,
                color: dustColor,
              });
            }

            vx = nFwdX * fwdVel + nRightX * latVel;
            vy = nFwdY * fwdVel + nRightY * latVel;
            const prevSpeed = Math.hypot(vx, vy);
            const nx = p.x + vx * dt;
            const ny = p.y + vy * dt;
            const vehRadius = isTwoWheeler ? 14 : 22;
            const col = resolveBuildingCollisions(nx, ny, vehRadius, 0);
            if (col.hit) {
              if (prevSpeed > 110) {
                const impactRatio = Math.min(1, (prevSpeed - 110) / 260);
                soundEngine.playCrash(impactRatio);
                veh.health = Math.max(5, veh.health - Math.round(7 + impactRatio * 20));
                applyPlayerDamage(Math.round(3 + impactRatio * 12));
              }
              vx *= -0.25;
              vy *= -0.25;
              fwdVel *= -0.25;
              latVel *= -0.15;
            }

            p.speed = fwdVel;
            p.x = col.x;
            p.y = col.y;
            p.z = 0;
            veh.x = p.x;
            veh.y = p.y;
            veh.z = 0;
            veh.vx = vx;
            veh.vy = vy;
            veh.angle = p.angle;
            veh.speed = p.speed;

            // Live Vehicle Engine / Turbo / Exhaust Crackle & Speed-Bump Audio
            const audioKind =
              vehDef.vehicleClass === 'bicycle'
                ? 'bicycle'
                : vehDef.vehicleClass === 'motorcycle'
                  ? 'bike'
                  : vehDef.bodyStyle === 'harvester'
                    ? 'harvester'
                    : vehDef.bodyStyle === 'tractor' ||
                        veh.type === 'ekskavator' ||
                        veh.type === 'damperli_kamyon' ||
                        veh.type === 'beton_mikseri' ||
                        veh.type === 'mercedes_travego' ||
                        veh.type === 'forklift'
                      ? 'tractor'
                      : veh.type === 'bmw_m3' ||
                          veh.type === 'coupe' ||
                          veh.type === 'sport' ||
                          engineLvl >= 2
                        ? 'car_super'
                        : 'car_stock';
            soundEngine.updateVehicleAudio({
              kind: audioKind,
              speedRatio: Math.abs(fwdVel) / Math.max(120, maxSpd),
              throttle: gas,
              engineLevel: engineLvl,
              hasTurbo:
                veh.type === 'mf_6s' ||
                veh.type === 'nh_t110' ||
                veh.type === 'damperli_kamyon' ||
                veh.type === 'beton_mikseri' ||
                veh.type === 'mercedes_travego' ||
                (isCarOrSuv && engineLvl >= 2),
            });

            // Realistic double-axle suspension thump on asphalt->rough transitions or speed bumps
            const roughSurf = surface === 'dirt' || surface === 'grass' || surface === 'rock';
            const enteredRough = lastSurface === 'asphalt' && roughSurf;
            const periodicRoughBump =
              roughSurf && now - lastBumpMs > 2800 && Math.random() < dt * 0.45;
            if ((enteredRough || periodicRoughBump) && Math.abs(fwdVel) > 95 && now - lastBumpMs > 1600) {
              lastBumpMs = now;
              soundEngine.playSpeedBump(Math.min(1, Math.abs(fwdVel) / 260));
            }
            lastSurface = surface;

            // Vehicle-to-Vehicle Collisions (skip own attached trailer)
            for (const other of w.vehicles) {
              if (
                other.id === veh.id ||
                other.id === veh.attachedTrailerId ||
                other.isAircraft
              ) {
                continue;
              }
              const dx = p.x - other.x;
              const dy = p.y - other.y;
              const dist = Math.hypot(dx, dy);
              const minSep = vehRadius + 19;
              if (dist < minSep && dist > 0.01) {
                const overlap = minSep - dist;
                const pushedOther = resolveBuildingCollisions(
                  other.x - (dx / dist) * overlap * 0.45,
                  other.y - (dy / dist) * overlap * 0.45,
                  20,
                  0
                );
                other.x = pushedOther.x;
                other.y = pushedOther.y;
                const pushedSelf = resolveBuildingCollisions(
                  p.x + (dx / dist) * overlap * 0.55,
                  p.y + (dy / dist) * overlap * 0.55,
                  vehRadius,
                  0
                );
                p.x = pushedSelf.x;
                p.y = pushedSelf.y;
                veh.x = p.x;
                veh.y = p.y;
                if (prevSpeed > 90) {
                  const intensity = Math.min(1, prevSpeed / 310);
                  soundEngine.playCrash(intensity);
                  veh.health = Math.max(0, veh.health - Math.round(5 + intensity * 16));
                  other.health = Math.max(0, other.health - Math.round(5 + intensity * 14));
                  applyPlayerDamage(Math.round(2 + intensity * 9));
                  p.speed *= 0.35;
                  if (other.isPolice) {
                    triggerWantedLevel(Math.max(2, p.wantedLevel), 'Polis aracına çarpıldı');
                  } else if (prevSpeed > 185) {
                    triggerWantedLevel(Math.max(1, p.wantedLevel), 'Trafik kazası');
                  }
                }
              }
            }

            // Vehicle hitting pedestrians
            if (prevSpeed > 80) {
              for (const ped of w.pedestrians) {
                const dx = ped.x - p.x;
                const dy = ped.y - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 29 && dist > 0.01) {
                  ped.knockVx = (dx / dist) * 280;
                  ped.knockVy = (dy / dist) * 280;
                  ped.hitTimer = 0.7;
                  triggerWantedLevel(
                    ped.isPolice ? Math.max(3, p.wantedLevel + 1) : Math.max(1, p.wantedLevel),
                    ped.isPolice ? 'Polis memuruna çarpıldı' : 'Yayaya çarpıldı'
                  );
                }
              }
            }
          }
        } else {
          // On-Foot Movement + Continuous Bounce / Jump while Walking & Running
          const jumpHeld = w.keys.has(' ');
          if (jumpHeld && p.z <= 0.6 && p.stamina >= 3) {
            const runningNow = p.speed > 125;
            p.vz = runningNow ? 182 : 164;
            p.z = 1;
            p.stamina = Math.max(0, p.stamina - 3);
            soundEngine.playJump();
          }
          if (p.z > 0 || p.vz !== 0) {
            p.vz -= 420 * dt;
            p.z += p.vz * dt;
            if (p.z <= 0) {
              p.z = 0;
              p.vz = 0;
            }
          }

          const sprintKey = w.keys.has('shift') || inputMag > 0.88;
          const footSpeed =
            (sprintKey ? 215 : 165) *
            roleDef.speedBonus *
            (energyRef.current > 15 ? 1.0 : 0.78);

          if (curRenderMode === '3d') {
            if (inputMag > 0.08) {
              const camFwdX = Math.cos(w.camera.yaw);
              const camFwdY = Math.sin(w.camera.yaw);
              const camRightX = -Math.sin(w.camera.yaw);
              const camRightY = Math.cos(w.camera.yaw);

              const fwdInput = -sy; // push UP (sy < 0) => forward
              const rightInput = sx; // push RIGHT (sx > 0) => right
              let moveX = camFwdX * fwdInput + camRightX * rightInput;
              let moveY = camFwdY * fwdInput + camRightY * rightInput;
              const moveLen = Math.hypot(moveX, moveY) || 1;
              moveX /= moveLen;
              moveY /= moveLen;

              const targetAngle = Math.atan2(moveY, moveX);
              let diff = targetAngle - p.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              p.angle += diff * Math.min(1, dt * 14);

              const speedScaled = footSpeed * Math.min(1, inputMag);
              p.speed = speedScaled;
              p.walkPhase += dt * (sprintKey ? 14 : 11);
              const col = resolveBuildingCollisions(
                p.x + moveX * speedScaled * dt,
                p.y + moveY * speedScaled * dt,
                13,
                0
              );
              p.x = col.x;
              p.y = col.y;
              energyRef.current = Math.max(5, energyRef.current - dt * 0.25);
            } else {
              p.speed = 0;
            }
          } else {
            const worldInput = isoVectorToWorld(sx, sy);
            const mag = Math.hypot(worldInput.wx, worldInput.wy);
            if (mag > 0.08) {
              const nxDir = worldInput.wx / mag;
              const nyDir = worldInput.wy / mag;
              p.angle = Math.atan2(nyDir, nxDir);
              p.speed = footSpeed * Math.min(1, inputMag);
              p.walkPhase += dt * (sprintKey ? 14 : 11);
              const col = resolveBuildingCollisions(
                p.x + nxDir * p.speed * dt,
                p.y + nyDir * p.speed * dt,
                13,
                0
              );
              p.x = col.x;
              p.y = col.y;
              energyRef.current = Math.max(5, energyRef.current - dt * 0.25);
            } else {
              p.speed = 0;
            }
          }

          // Character-NPC collision separation on foot (clamped so walls remain impenetrable)
          for (const ped of w.pedestrians) {
            const dx = p.x - ped.x;
            const dy = p.y - ped.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 22 && dist > 0.01) {
              const push = (22 - dist) * 0.5;
              const colSelf = resolveBuildingCollisions(
                p.x + (dx / dist) * push,
                p.y + (dy / dist) * push,
                13,
                0
              );
              p.x = colSelf.x;
              p.y = colSelf.y;
              const colPed = resolveBuildingCollisions(
                ped.x - (dx / dist) * push,
                ped.y - (dy / dist) * push,
                10,
                0
              );
              ped.x = colPed.x;
              ped.y = colPed.y;
            }
          }
          for (const wNpc of w.workplaceNpcs) {
            const dx = p.x - wNpc.x;
            const dy = p.y - wNpc.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 140 && dist > 0.01) {
              wNpc.angle = Math.atan2(dy, dx);
            }
            if (dist < 20 && dist > 0.01) {
              const push = (20 - dist) * 0.5;
              const colSelf = resolveBuildingCollisions(
                p.x + (dx / dist) * push,
                p.y + (dy / dist) * push,
                13,
                0
              );
              p.x = colSelf.x;
              p.y = colSelf.y;
            }
          }
        }

        // Farm Animals Gentle Grazing Loop
        for (const animal of w.farmAnimals) {
          animal.walkPhase += dt * (animal.species === 'chicken' ? 5.5 : 3.2);
          const roamSpeed = animal.species === 'chicken' ? 18 : 11;
          const distFromHome = Math.hypot(animal.x - animal.homeX, animal.y - animal.homeY);
          if (distFromHome > 78) {
            animal.angle = Math.atan2(animal.homeY - animal.y, animal.homeX - animal.x);
          } else if (Math.random() < dt * 0.45) {
            animal.angle += (Math.random() - 0.5) * 1.4;
          }
          const colAnimal = resolveBuildingCollisions(
            animal.x + Math.cos(animal.angle) * roamSpeed * dt,
            animal.y + Math.sin(animal.angle) * roamSpeed * dt,
            11,
            0
          );
          if (colAnimal.hit) {
            animal.angle += Math.PI * 0.75;
          }
          animal.x = colAnimal.x;
          animal.y = colAnimal.y;
        }

        // Dynamic Police Cruiser Spawning & Pursuit AI
        const targetPoliceCount =
          p.wantedLevel === 0 ? 0 : p.wantedLevel <= 2 ? 1 : p.wantedLevel <= 4 ? 2 : 3;
        const activeDynPolice = w.vehicles.filter((v) => v.id.startsWith('dyn_police_'));
        if (activeDynPolice.length < targetPoliceCount && !w.activeInteriorId) {
          const spawnAng = Math.random() * Math.PI * 2;
          const sxPos = Math.max(180, Math.min(WORLD_SIZE - 180, p.x + Math.cos(spawnAng) * 520));
          const syPos = Math.max(180, Math.min(WORLD_SIZE - 180, p.y + Math.sin(spawnAng) * 520));
          w.vehicles.push({
            id: `dyn_police_${activeDynPolice.length + 1}`,
            type: 'police',
            isAircraft: false,
            isPolice: true,
            x: sxPos,
            y: syPos,
            z: 0,
            pitch: 0,
            roll: 0,
            gearDown: true,
            angle: Math.atan2(p.y - syPos, p.x - sxPos),
            speed: 220,
            health: 100,
            doorOpenTimer: 0,
            isTraffic: false,
            color: '#0F172A',
            occupiedByPlayer: false,
          });
        } else if (p.wantedLevel === 0 && activeDynPolice.length > 0) {
          w.vehicles = w.vehicles.filter((v) => !v.id.startsWith('dyn_police_') || v.occupiedByPlayer);
        }

        let nearestPoliceDist = Infinity;
        for (const tv of w.vehicles) {
          if (tv.occupiedByPlayer) continue;
          if (tv.id.startsWith('dyn_police_') && p.wantedLevel > 0) {
            const dx = p.x - tv.x;
            const dy = p.y - tv.y;
            const dist = Math.hypot(dx, dy);
            nearestPoliceDist = Math.min(nearestPoliceDist, dist);
            const targetAng = Math.atan2(dy, dx);
            let diff = targetAng - tv.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            tv.angle += diff * Math.min(1, dt * 3.8);
            const chaseSpeed = dist > 55 ? Math.min(365, 225 + p.wantedLevel * 28) : 40;
            tv.speed = chaseSpeed;
            const col = resolveBuildingCollisions(
              tv.x + Math.cos(tv.angle) * chaseSpeed * dt,
              tv.y + Math.sin(tv.angle) * chaseSpeed * dt,
              22,
              0
            );
            tv.x = col.x;
            tv.y = col.y;
            if (col.hit) {
              tv.angle += 0.35;
            }
            if (dist < 46 && w.sirenCooldown <= 0) {
              w.sirenCooldown = 2.6;
              soundEngine.playSirenBlip();
              if (!p.inVehicle) {
                applyPlayerDamage(7, 'Polis ekipleri seni durdurmaya çalışıyor!');
              }
            }
          } else if (tv.isTraffic) {
            const dir = tv.laneDir ?? 1;
            let nextX = tv.x;
            let nextY = tv.y;
            if (tv.roadAxis === 'x') {
              nextX += tv.speed * dir * dt;
              if (nextX > 2350) nextX = 120;
              if (nextX < 120) nextX = 2350;
            } else {
              nextY += tv.speed * dir * dt;
              if (nextY > 2010) nextY = 120;
              if (nextY < 120) nextY = 2010;
            }
            // Enforce solid house, building, tower & obstacle collisions on NPC traffic cars
            const colT = resolveBuildingCollisions(nextX, nextY, 22, 0);
            if (colT.hit && Math.abs(colT.x - nextX) + Math.abs(colT.y - nextY) > 1.2) {
              tv.laneDir = -dir;
              tv.angle = tv.roadAxis === 'x' ? (tv.laneDir > 0 ? 0 : Math.PI) : tv.laneDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            }
            tv.x = colT.x;
            tv.y = colT.y;

            // Keep NPC traffic cars from overlapping other cars
            for (const other of w.vehicles) {
              if (other.id === tv.id || other.isAircraft) continue;
              const dx = tv.x - other.x;
              const dy = tv.y - other.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 39 && dist > 0.01) {
                const push = (39 - dist) * 0.5;
                const sep = resolveBuildingCollisions(
                  tv.x + (dx / dist) * push,
                  tv.y + (dy / dist) * push,
                  22,
                  0
                );
                tv.x = sep.x;
                tv.y = sep.y;
              }
            }
          }
        }

        // Articulated Hitch-Follow Kinematics for Manually Attached Trailers
        for (const parent of w.vehicles) {
          if (!parent.attachedTrailerId) continue;
          const tr = w.vehicles.find((t) => t.id === parent.attachedTrailerId);
          if (!tr) {
            parent.attachedTrailerId = null;
            continue;
          }
          const hitchPinX = parent.x - Math.cos(parent.angle) * 26;
          const hitchPinY = parent.y - Math.sin(parent.angle) * 26;
          const dx = hitchPinX - tr.x;
          const dy = hitchPinY - tr.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1) {
            const desiredAngle = Math.atan2(dy, dx);
            tr.angle = desiredAngle;
            const hitchLen = 30;
            const targetX = hitchPinX - Math.cos(desiredAngle) * hitchLen;
            const targetY = hitchPinY - Math.sin(desiredAngle) * hitchLen;
            const colTr = resolveBuildingCollisions(targetX, targetY, 18, 0);
            tr.x = colTr.x;
            tr.y = colTr.y;
            tr.z = 0;
            tr.speed = parent.speed;
          }
        }

        // Update Pedestrians & Police Patrol Foot Pursuit
        for (const ped of w.pedestrians) {
          ped.hitTimer = Math.max(0, ped.hitTimer - dt);
          if (Math.hypot(ped.knockVx, ped.knockVy) > 5) {
            const colK = resolveBuildingCollisions(
              ped.x + ped.knockVx * dt,
              ped.y + ped.knockVy * dt,
              10,
              0
            );
            if (colK.hit && Math.hypot(ped.knockVx, ped.knockVy) > 120) {
              // Wall-slam spark bounce when knocked into a building
              spawnParticleBurst(colK.x, colK.y, 16, 6, '#F97316', 75, 2.8, 0.28);
              ped.knockVx *= -0.35;
              ped.knockVy *= -0.35;
            } else {
              ped.knockVx *= Math.pow(0.08, dt);
              ped.knockVy *= Math.pow(0.08, dt);
            }
            ped.x = colK.x;
            ped.y = colK.y;
            continue;
          }

          if (ped.isPolice && p.wantedLevel > 0 && !w.activeInteriorId) {
            const dx = p.x - ped.x;
            const dy = p.y - ped.y;
            const dist = Math.hypot(dx, dy);
            nearestPoliceDist = Math.min(nearestPoliceDist, dist);
            if (dist < 420 && dist > 20) {
              const chaseSpd = 105 + p.wantedLevel * 8;
              const colP = resolveBuildingCollisions(
                ped.x + (dx / dist) * chaseSpd * dt,
                ped.y + (dy / dist) * chaseSpd * dt,
                10,
                0
              );
              ped.x = colP.x;
              ped.y = colP.y;
              ped.walkPhase += dt * 9;
              if (dist < 26 && w.sirenCooldown <= 0 && !p.inVehicle) {
                w.sirenCooldown = 1.8;
                applyPlayerDamage(8, 'Polis müdahale etti!');
              } else if (
                p.wantedLevel >= 3 &&
                dist < 250 &&
                dist > 55 &&
                w.policeShotCooldown <= 0 &&
                !p.inVehicle
              ) {
                w.policeShotCooldown = 1.45;
                soundEngine.playGunshot('pistol');
                w.tracers.push({
                  id: `ptr_${Math.random().toString(36).slice(2, 8)}`,
                  x1: ped.x,
                  y1: ped.y,
                  z1: 18,
                  x2: p.x + (Math.random() - 0.5) * 26,
                  y2: p.y + (Math.random() - 0.5) * 26,
                  z2: 16,
                  life: 0.14,
                  maxLife: 0.14,
                  color: '#38BDF8',
                });
                if (Math.random() < 0.55) {
                  applyPlayerDamage(5, 'Polis ekipleri ateş açtı!');
                }
              }
              continue;
            }
          }

          ped.turnTimer -= dt;
          if (ped.turnTimer <= 0) {
            ped.turnTimer = 4 + Math.random() * 4;
            if (Math.random() < 0.5) {
              ped.vx = -ped.vx;
              ped.vy = -ped.vy;
            }
          }
          const col = resolveBuildingCollisions(ped.x + ped.vx * dt, ped.y + ped.vy * dt, 10, 0);
          ped.x = col.x;
          ped.y = col.y;
          if (col.hit) {
            ped.vx = -ped.vx;
            ped.vy = -ped.vy;
          }
          ped.walkPhase += dt * 6;
        }

        // Wanted Stars Decay when out of police range
        if (p.wantedLevel > 0 && nearestPoliceDist > 420) {
          p.wantedTimer -= dt;
          if (p.wantedTimer <= 0) {
            p.wantedLevel = Math.max(0, p.wantedLevel - 1);
            p.wantedTimer = p.wantedLevel > 0 ? 12 : 0;
            if (p.wantedLevel === 0) {
              showToast('Polis takibinden kurtuldun!');
            }
          }
        }

        // Interpolate Remote Players
        for (const member of w.remoteInterpolated.values()) {
          member.renderX += (member.x - member.renderX) * Math.min(1, dt * 8);
          member.renderY += (member.y - member.renderY) * Math.min(1, dt * 8);
          member.renderZ += ((member.z ?? 0) - member.renderZ) * Math.min(1, dt * 8);
        }

        // 2D Camera Follow
        const lookX = p.x + Math.cos(p.angle) * Math.min(85, Math.abs(p.speed) * 0.22);
        const lookY = p.y + Math.sin(p.angle) * Math.min(85, Math.abs(p.speed) * 0.22);
        w.camera.x += (lookX - w.camera.x) * Math.min(1, dt * 7);
        w.camera.y += (lookY - w.camera.y) * Math.min(1, dt * 7);
      }

      // Proximity checks
      let foundDoor: { interiorId: InteriorId; label: string } | null = null;
      let foundLocation: InteractiveLocation | null = null;
      let foundNpc: WorkplaceNpc | null = null;
      let closestVeh: WorldVehicle | null = null;
      let foundProp: InteriorProp | null = null;
      let atExit = false;

      if (w.activeInteriorId) {
        const def = INTERIORS[w.activeInteriorId];
        const ip = w.interiorPlayer;
        if (Math.hypot(ip.x - def.exitDoorX, ip.y - def.exitDoorY) <= 58) {
          atExit = true;
        }
        for (const prop of def.props) {
          if (!prop.interactiveAction) continue;
          const cx = Math.max(prop.x, Math.min(ip.x, prop.x + prop.w));
          const cy = Math.max(prop.y, Math.min(ip.y, prop.y + prop.h));
          if (Math.hypot(ip.x - cx, ip.y - cy) <= 46) {
            foundProp = prop;
            break;
          }
        }
      } else {
        let bestVehDist = 118;
        for (const v of w.vehicles) {
          if (v.id === p.vehicleId || v.isTrailer || v.type === 'romork') continue;
          const maxR = v.isAircraft ? 118 : 95;
          const d = Math.hypot(v.x - p.x, v.y - p.y);
          if (d < maxR && d < bestVehDist) {
            bestVehDist = d;
            closestVeh = v;
          }
        }

        if (!p.inVehicle) {
          for (const b of CITY_BUILDINGS) {
            if (!b.enterableId || b.doorX === undefined || b.doorY === undefined) continue;
            if (Math.hypot(p.x - b.doorX, p.y - b.doorY) <= 54) {
              foundDoor = { interiorId: b.enterableId, label: b.label ?? b.enterableId };
              break;
            }
          }

          let bestNpcDist = 74;
          for (const npc of w.workplaceNpcs) {
            const d = Math.hypot(p.x - npc.x, p.y - npc.y);
            if (d < bestNpcDist) {
              bestNpcDist = d;
              foundNpc = npc;
            }
          }
        }

        for (const loc of CITY_LOCATIONS) {
          if (Math.hypot(loc.x - p.x, loc.y - p.y) <= loc.radius) {
            foundLocation = loc;
            break;
          }
        }
      }

      const isNearTrain =
        !w.activeInteriorId &&
        !p.inVehicle &&
        (Math.hypot(w.train.x - p.x, w.train.y - p.y) < 165 ||
          foundLocation?.kind === 'train_station');

      const activeStep = w.activeMission.steps[w.stepIndex] ?? null;
      const isNearStep =
        !w.activeInteriorId && activeStep
          ? Math.hypot(p.x - activeStep.targetX, p.y - activeStep.targetY) <= 112
          : false;

      const resolvedWeather: Exclude<WeatherMode, 'auto'> =
        curProfile.weatherMode && curProfile.weatherMode !== 'auto'
          ? curProfile.weatherMode
          : w.autoWeather;

      // Reuse single remote player buffer across renderer & minimap to avoid per-frame GC spikes
      remoteListBuf.length = 0;
      for (const rm of w.remoteInterpolated.values()) {
        remoteListBuf.push(rm);
      }

      // Render Active Engine (2D Canvas OR 3D Three.js)
      if (curRenderMode === '2d') {
        const canvas = canvas2dRef.current;
        if (canvas) {
          const dpr = Math.min(
            window.devicePixelRatio || 1,
            curProfile.graphicsQuality === 'yuksek' ? 2 : 1.25
          );
          const rect = canvas.getBoundingClientRect();
          const targetW = Math.max(300, Math.floor(rect.width * dpr));
          const targetH = Math.max(300, Math.floor(rect.height * dpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            if (w.activeInteriorId) {
              renderInterior2D(ctx, rect.width, rect.height, {
                interior: INTERIORS[w.activeInteriorId],
                player: {
                  ...w.interiorPlayer,
                  roleId: curProfile.selectedRole,
                  name: curProfile.displayName,
                },
                npcs: w.interiorNpcs,
                nearPropId: foundProp?.id ?? null,
                nearExit: atExit,
                isWorkingCashier: w.isWorkingCashier,
                timeSec: now / 1000,
              });
            } else {
              renderIsometricWorld(ctx, rect.width, rect.height, {
                player: {
                  x: p.x,
                  y: p.y,
                  z: p.z,
                  angle: p.angle,
                  inVehicle: p.inVehicle,
                  roleId: curProfile.selectedRole,
                  name: curProfile.displayName,
                  walkPhase: p.walkPhase,
                  attackTimer: p.attackTimer,
                  hitTimer: p.hitTimer,
                  speed: p.speed,
                  selectedWeapon: curProfile.selectedWeapon ?? 'yumruk',
                  muzzleFlashTimer: p.muzzleFlashTimer,
                },
                camera: w.camera,
                vehicles: w.vehicles,
                train: w.train,
                pedestrians: w.pedestrians,
                workplaceNpcs: w.workplaceNpcs,
                farmAnimals: w.farmAnimals,
                fieldStates: w.fieldStates,
                tracers: w.tracers,
                particles: w.particles,
                remoteMembers: remoteListBuf,
                activeMissionStep: activeStep,
                nearLocationId: foundLocation?.id ?? null,
                nearDoorId: foundDoor?.interiorId ?? null,
                quality: curProfile.graphicsQuality,
                timeSec: now / 1000,
              });
            }
            ctx.restore();
          }
        }
      } else if (threeControllerRef.current) {
        threeControllerRef.current.updateState({
          player: {
            x: p.x,
            y: p.y,
            z: p.z,
            angle: p.angle,
            inVehicle: p.inVehicle,
            roleId: curProfile.selectedRole,
            name: curProfile.displayName,
            walkPhase: p.walkPhase,
            attackTimer: p.attackTimer,
            hitTimer: p.hitTimer,
            speed: p.speed,
            isBraking: w.brakePressed || w.driftPressed || w.keys.has('s') || w.keys.has(' '),
            isJumping: !p.inVehicle && p.z > 1,
            selectedWeapon: curProfile.selectedWeapon ?? 'yumruk',
            muzzleFlashTimer: p.muzzleFlashTimer,
          },
          cameraYaw: w.camera.yaw,
          cameraPitch: w.camera.pitch,
          cameraShake: w.camera.shake,
          timeOfDay: w.timeOfDay,
          weather: resolvedWeather,
          vehicles: w.vehicles,
          train: w.train,
          pedestrians: w.pedestrians,
          workplaceNpcs: w.workplaceNpcs,
          farmAnimals: w.farmAnimals,
          fieldStates: w.fieldStates,
          tracers: w.tracers,
          particles: w.particles,
          remoteMembers: remoteListBuf,
          activeMissionStep: activeStep,
          nearDoorId: foundDoor?.interiorId ?? null,
          activeInterior: w.activeInteriorId ? INTERIORS[w.activeInteriorId] : null,
          interiorPlayer: w.interiorPlayer,
          interiorNpcs: w.interiorNpcs,
          quality: curProfile.graphicsQuality,
          timeSec: now / 1000,
        });
      }

      // Throttle Mini-Map redraws (~10 Hz) to eliminate 2D canvas frame-drop stuttering
      minimapTick += dt;
      if (minimapTick >= 0.095) {
        minimapTick = 0;
        let mapTargetX: number | null = activeStep?.targetX ?? null;
        let mapTargetY: number | null = activeStep?.targetY ?? null;
        if (mapTargetX === null || mapTargetY === null) {
          const curVehForMap = p.vehicleId
            ? w.vehicles.find((v) => v.id === p.vehicleId)
            : null;
          if (curVehForMap?.hasCargo) {
            if (curVehForMap.cargoType === 'beluga_cargo') {
              mapTargetX = 5560;
              mapTargetY = 5140;
            } else if (curVehForMap.cargoType === 'food_order') {
              mapTargetX = 5200;
              mapTargetY = 4860;
            } else if (curVehForMap.cargoType === 'soil') {
              mapTargetX = POWER_PLANT_BOUNDS.centerX;
              mapTargetY = POWER_PLANT_BOUNDS.centerY;
            }
          } else if (curVehForMap?.type === 'beton_mikseri' || curVehForMap?.type === 'mercedes_travego') {
            mapTargetX = 5200;
            mapTargetY = 4860;
          }
        }

        renderMinimap(
          minimapRef.current,
          p.x,
          p.y,
          p.angle,
          w.vehicles,
          w.train,
          remoteListBuf,
          mapTargetX,
          mapTargetY,
          p.wantedLevel,
          now / 1000
        );
      }

      // Update React HUD every ~220ms (and skip redundant re-renders when state is unchanged)
      hudTick += dt;
      if (hudTick >= 0.22) {
        hudTick = 0;
        setNearVehicle(!p.inVehicle && !w.activeInteriorId ? closestVeh : null);
        setNearTrainUI(isNearTrain);
        setInTrainUI(w.train.occupiedByPlayer);
        if (w.train.occupiedByPlayer) {
          const nextSt =
            TRAIN_STATIONS.find((s) => s.id === w.train.nextStationId) ?? TRAIN_STATIONS[1];
          const distM = Math.round(getCircularTrackDistance(w.train.s, nextSt.s) * 0.45);
          setTrainHud({
            speedKmh: Math.round(Math.abs(w.train.speed) * 0.45),
            nextStation: nextSt.shortName,
            distM,
          });
        } else {
          setTrainHud(null);
        }
        setNearMissionStep(isNearStep);
        setNearLocation(foundLocation);
        setNearWorkplaceNpc(foundNpc);
        setNearDoorBuilding(foundDoor);
        setNearInteriorProp(foundProp);
        setNearInteriorExit(atExit);

        const activeVeh = p.vehicleId
          ? w.vehicles.find((v) => v.id === p.vehicleId)
          : null;
        setTrailerAttachedUI(Boolean(activeVeh?.attachedTrailerId));
        let specLabel: string | null = null;
        if (activeVeh && !w.activeInteriorId) {
          const isTr =
            !activeVeh.isAircraft &&
            (activeVeh.type === 'traktor' ||
              activeVeh.type === 'nh_60_66s' ||
              activeVeh.type === 'mf_6s' ||
              activeVeh.type === 'mf_5s' ||
              activeVeh.type === 'nh_t110' ||
              activeVeh.type === 'nh_t55');
          const canTow =
            !activeVeh.isAircraft &&
            (activeVeh.type === 'damperli_kamyon' ||
              activeVeh.type === 'van' ||
              activeVeh.type === 'ix35' ||
              isTr);
          const inQ =
            activeVeh.x >= QUARRY_BOUNDS.xMin - 90 &&
            activeVeh.x <= QUARRY_BOUNDS.xMax + 90 &&
            activeVeh.y >= QUARRY_BOUNDS.yMin - 90 &&
            activeVeh.y <= QUARRY_BOUNDS.yMax + 90;
          const inPP =
            activeVeh.x >= POWER_PLANT_BOUNDS.xMin - 90 &&
            activeVeh.x <= POWER_PLANT_BOUNDS.xMax + 90 &&
            activeVeh.y >= POWER_PLANT_BOUNDS.yMin - 90 &&
            activeVeh.y <= POWER_PLANT_BOUNDS.yMax + 90;
          const onF =
            YENISEHIR_FIELDS.some(
              (f) =>
                activeVeh.x >= f.x - 40 &&
                activeVeh.x <= f.x + f.w + 40 &&
                activeVeh.y >= f.y - 40 &&
                activeVeh.y <= f.y + f.h + 40
            ) ||
            (activeVeh.x >= 1260 &&
              activeVeh.x <= 1940 &&
              activeVeh.y >= 2680 &&
              activeVeh.y <= 3180);

          if (
            activeVeh.isAircraft &&
            (activeVeh.type === 'plane_beluga' || activeVeh.type === 'plane_cargo')
          ) {
            const atApron =
              activeVeh.x >= 3380 &&
              activeVeh.x <= 4220 &&
              activeVeh.y >= 340 &&
              activeVeh.y <= 1320 &&
              (activeVeh.z || 0) < 30;
            const atPort =
              Math.hypot(activeVeh.x - 5560, activeVeh.y - 5140) <= 230 &&
              (activeVeh.z || 0) < 95;
            if (!activeVeh.hasCargo && atApron) {
              specLabel = 'Beluga Kargo Yükle';
            } else if (
              activeVeh.hasCargo &&
              activeVeh.cargoType === 'beluga_cargo' &&
              (atPort || (inPP && (activeVeh.z || 0) < 120))
            ) {
              specLabel = 'Beluga Kargo Bırak (+1.250₺)';
            }
          } else if (activeVeh.type === 'ekskavator' && inQ) {
            if (!activeVeh.hasCargo) {
              specLabel = 'Kepçe Doldur (Toprak)';
            } else if (
              w.vehicles.some(
                (v) =>
                  v.id !== activeVeh.id &&
                  (v.type === 'damperli_kamyon' || v.isTrailer || v.type === 'romork') &&
                  Math.hypot(v.x - activeVeh.x, v.y - activeVeh.y) < 165
              )
            ) {
              specLabel = 'Kamyona Toprak Yükle';
            }
          } else if (isTr && onF) {
            specLabel = activeVeh.fieldMode === 'sow' ? 'Mod: Ekim → Sürme' : 'Mod: Sürme → Ekim';
          } else if (
            canTow &&
            !activeVeh.attachedTrailerId &&
            w.vehicles.some(
              (v) =>
                (v.isTrailer || v.type === 'romork') &&
                !v.trailerParentId &&
                Math.hypot(v.x - activeVeh.x, v.y - activeVeh.y) <= 115
            )
          ) {
            specLabel = 'Römork Tak';
          }
        }
        setSpecialContextLabel(specLabel);
        const vehName = w.train.occupiedByPlayer
          ? 'Yozgat Ekspresi (Tren)'
          : activeVeh
            ? activeVeh.isAircraft
              ? getAircraftById(activeVeh.type).name
              : getVehicleById(activeVeh.type).name
            : 'Yaya';
        const vehPower = activeVeh
          ? activeVeh.isAircraft
            ? getAircraftById(activeVeh.type).powerLabel ?? ''
            : (() => {
                const vDef = getVehicleById(activeVeh.type);
                if (!vDef.horsePower) return vDef.vehicleClass === 'bicycle' ? 'Pedal' : '';
                const isCarOrSuv = vDef.vehicleClass === 'car' || vDef.vehicleClass === 'suv';
                const engLvl = isCarOrSuv
                  ? (curProfile.vehicleCustomizations?.[vDef.id]?.engineLevel ?? 1)
                  : 1;
                const tunedHp = Math.round(vDef.horsePower * (1 + (engLvl - 1) * 0.2));
                return `${tunedHp} HP`;
              })()
          : '';

        const distInfo = w.activeInteriorId
          ? INTERIORS[w.activeInteriorId].name
          : p.x >= YENISEHIR_BOUNDS.xMin && p.y >= YENISEHIR_BOUNDS.yMin
            ? Math.hypot(p.x - YEMEKSEPETI_BOUNDS.x, p.y - YEMEKSEPETI_BOUNDS.y) < 340
              ? 'Yemeksepeti Dağıtım Merkezi'
              : 'Yenişehir Sanayi & Liman'
            : p.x >= 5050 && p.y >= 3120 && p.y <= 3940
              ? 'Yenişehir Tarım Tarlaları'
              : p.y > 2600
                ? p.x > 2900
                  ? 'Mermer & Dağ Yolu'
                  : p.x > 2100
                    ? 'Hayvan Çiftliği'
                    : 'Kır Tarlası & Çiftlik'
                : p.x >= AIRPORT_BOUNDS.xMin && p.y <= AIRPORT_BOUNDS.yMax
                  ? 'Tez Uluslararası Havalimanı'
                  : p.x < 950 && p.y > 1400
                    ? 'Pazar & Sağlık Ocağı'
                    : p.x > 1400 && p.y < 950
                      ? 'Oto Galeri & Akaryakıt'
                      : p.x > 1250 && p.y > 1550
                        ? 'Erdem Oto Servis & Bayi'
                        : 'Belediye & Merkez Çarşı';

        const bCount = Object.values(basketRef.current).reduce((s, q) => s + (q || 0), 0);
        const curWeapon = curProfile.selectedWeapon ?? 'yumruk';

        const speedVal = Math.round(Math.abs(p.speed) * (activeVeh?.isAircraft ? 0.75 : 0.52));
        const altVal = Math.round((activeVeh?.z || 0) * 1.8);
        const vehHpVal = activeVeh ? activeVeh.health : 100;
        const posBucketX = Math.round(p.x / 10) * 10;
        const posBucketY = Math.round(p.y / 10) * 10;
        const ammoVal = ammoCacheRef.current[curWeapon] ?? 0;
        const timeSecBucket = Math.floor(w.missionTimeLeft);
        const hudKey = `${speedVal}|${altVal}|${vehName}|${vehHpVal}|${w.activeMission?.id ?? ''}|${w.stepIndex}|${timeSecBucket}|${foundLocation?.id ?? ''}|${w.activeInteriorId ?? ''}|${bCount}|${Math.round(healthRef.current)}|${p.wantedLevel}|${distInfo}|${curWeapon}|${ammoVal}|${posBucketX}|${posBucketY}`;

        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          rt.onHudUpdate({
            speedKmh: speedVal,
            altitudeM: altVal,
            gearDown: activeVeh?.gearDown ?? true,
            isAircraft: Boolean(activeVeh?.isAircraft),
            inVehicle: p.inVehicle,
            vehicleName: vehName,
            vehiclePower: vehPower,
            vehicleHealth: vehHpVal,
            activeMission: w.activeMission,
            stepIndex: w.stepIndex,
            missionTimeLeft: w.missionTimeLeft,
            nearLocation: foundLocation,
            activeInteriorName: w.activeInteriorId ? INTERIORS[w.activeInteriorId].name : null,
            basketCount: bCount,
            health: healthRef.current,
            stamina: p.stamina,
            energy: energyRef.current,
            wantedLevel: p.wantedLevel,
            districtName: distInfo,
            timeOfDay: w.timeOfDay,
            weather: resolvedWeather,
            selectedWeapon: curWeapon,
            weaponAmmo: ammoVal,
            playerX: Math.round(p.x),
            playerY: Math.round(p.y),
          });
        }

        if (rt.roomId && now - w.lastSyncTime >= 250) {
          const moved = Math.hypot(p.x - w.lastSyncX, p.y - w.lastSyncY);
          const zChanged = Math.abs(p.z - w.lastSyncZ) >= 4;
          if (moved >= 10 || zChanged || p.inVehicle !== w.lastSyncVehicle) {
            w.lastSyncTime = now;
            w.lastSyncX = p.x;
            w.lastSyncY = p.y;
            w.lastSyncZ = p.z;
            w.lastSyncVehicle = p.inVehicle;
            const animState: AnimState = p.inVehicle
              ? 'drive'
              : p.z > 2
                ? 'jump'
                : p.attackTimer > 0
                  ? 'attack'
                  : p.speed > 120
                    ? 'run'
                    : p.speed > 5
                      ? 'walk'
                      : 'idle';

            rt.onSyncLivePosition({
              x: p.x,
              y: p.y,
              z: p.z,
              angle: p.angle,
              inVehicle: p.inVehicle,
              vehicleType: activeVeh ? activeVeh.type : 'none',
              animState,
              activeTaskTitle: w.activeInteriorId
                ? INTERIORS[w.activeInteriorId].name
                : w.activeMission.title,
            });
          }
        }
      }
      if (anyPaused || !p.inVehicle || !p.vehicleId || w.activeInteriorId) {
        soundEngine.stopVehicleAudio();
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopVehicleAudio();
    };
  }, []);

  // Left Virtual Joystick Pointer Handlers
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxRadius = rect.width * 0.42;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    const sens = profile.touchSensitivity || 1.0;
    const normX = Math.max(-1, Math.min(1, (dx / maxRadius) * sens));
    const normY = Math.max(-1, Math.min(1, (dy / maxRadius) * sens));

    worldRef.current.joyVector = { x: normX, y: normY };
    setJoyKnob({ x: dx, y: dy, active: true });
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    worldRef.current.joyVector = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  // Dedicated Right-Side Touch Camera Drag Handlers (never affects joystick or buttons)
  const handleCameraPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (renderMode !== '3d' || activeInteriorIdUI) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    camPointerId.current = e.pointerId;
    camPrevPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleCameraPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerId.current !== e.pointerId) return;
    const dx = e.clientX - camPrevPos.current.x;
    const dy = e.clientY - camPrevPos.current.y;
    camPrevPos.current = { x: e.clientX, y: e.clientY };

    const camSens = profile.cameraSensitivity ?? 1.0;
    worldRef.current.camera.yaw += dx * 0.0055 * camSens;
    worldRef.current.camera.pitch = Math.max(
      0.16,
      Math.min(1.05, worldRef.current.camera.pitch + dy * 0.004 * camSens)
    );
  };

  const handleCameraPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerId.current === e.pointerId) {
      camPointerId.current = null;
    }
  };

  const activeMission = worldRef.current.activeMission;
  const currentStep = activeMission.steps[worldRef.current.stepIndex];

  const contextLabel = activeInteriorIdUI
    ? nearInteriorExit
      ? 'Dışarı Çık'
      : nearInteriorProp?.interactiveAction === 'shelf'
        ? 'Reyona Bak & Sepete Ekle'
        : nearInteriorProp?.interactiveAction === 'checkout'
          ? 'Kasada Ödeme Yap'
          : nearInteriorProp?.interactiveAction === 'cashier_job'
            ? 'Kasiyer Olarak Çalış'
            : nearInteriorProp?.label ?? null
    : specialContextLabel
      ? specialContextLabel
      : nearMissionStep
        ? currentStep?.actionLabel
        : nearDoorBuilding
          ? `İçeri Gir (${nearDoorBuilding.label})`
          : nearWorkplaceNpc
            ? `Konuş: ${nearWorkplaceNpc.name}`
            : nearLocation?.actionText ?? null;

  const activeVehicleHealth =
    worldRef.current.vehicles.find((v) => v.id === worldRef.current.player.vehicleId)?.health ??
    worldRef.current.vehicles.find((v) => v.id === 'veh_player_main')?.health ??
    100;

  return (
    <div className="relative w-full h-full select-none touch-none overflow-hidden bg-[#0E1116]">
      {/* Active Viewport: 2D Canvas OR 3D Three.js Container */}
      {renderMode === '2d' ? (
        <canvas ref={canvas2dRef} className="block w-full h-full" />
      ) : (
        <div ref={threeContainerRef} className="block w-full h-full" />
      )}

      {/* Damage Screen Edge Vignette Flash */}
      {damageFlash && (
        <div className="pointer-events-none absolute inset-0 z-20 border-4 border-red-500/80 bg-red-600/15" />
      )}

      {/* Dedicated Right-Side Touch Camera Drag Area (z-10 sits behind z-20 buttons) */}
      {renderMode === '3d' && !activeInteriorIdUI && (
        <div
          onPointerDown={handleCameraPointerDown}
          onPointerMove={handleCameraPointerMove}
          onPointerUp={handleCameraPointerUp}
          onPointerCancel={handleCameraPointerUp}
          onLostPointerCapture={handleCameraPointerUp}
          aria-label="Kamera Döndürme Alanı"
          className="absolute top-14 bottom-0 left-[42%] right-0 z-10 touch-none"
        />
      )}

      {/* Top-Left Compact Semi-Transparent Expandable Minimap Radar */}
      {!activeInteriorIdUI && (
        <div className="absolute top-10 left-2 sm:top-11 sm:left-3 z-20 pt-safe">
          <button
            type="button"
            onClick={() => setMinimapExpanded((prev) => !prev)}
            title="Haritayı Büyüt / Küçült"
            className={`block rounded-xl overflow-hidden border border-white/15 bg-black/25 shadow-sm transition-all duration-150 ${
              minimapExpanded
                ? 'w-44 h-44 sm:w-56 sm:h-56'
                : 'w-[82px] h-[82px] sm:w-[94px] sm:h-[94px]'
            }`}
          >
            <canvas ref={minimapRef} width={220} height={220} className="w-full h-full opacity-80" />
          </button>
          <div className="mt-1 flex items-center gap-1 text-[9px] font-semibold text-slate-200 bg-black/25 px-1.5 py-0.5 rounded-md border border-white/10 pointer-events-none max-w-[116px]">
            <Compass className="w-2.5 h-2.5 text-[#E5A93C] shrink-0" />
            <span className="truncate">
              {(() => {
                const av = worldRef.current.vehicles.find(
                  (v) => v.id === worldRef.current.player.vehicleId
                );
                if (av?.hasCargo) {
                  return av.cargoType === 'food_order'
                    ? 'Yemeksepeti'
                    : av.cargoType === 'beluga_cargo'
                      ? 'Beluga: Liman/Santral'
                      : 'Yüklü: Santral';
                }
                return currentStep?.locationName ?? 'Serbest';
              })()}
            </span>
          </div>
        </div>
      )}

      {/* Inside Building Quick Banner */}
      {activeInteriorIdUI && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2 pt-safe">
          <div className="rounded-xl border border-amber-500/40 bg-[#0E1116]/72 px-2.5 py-1.5 text-xs text-slate-100 shadow-lg flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span className="font-bold">{INTERIORS[activeInteriorIdUI].name}</span>
          </div>
          {(activeInteriorIdUI === 'a101' || activeInteriorIdUI === 'bim') && (
            <button
              type="button"
              onClick={() => setCheckoutStoreId(activeInteriorIdUI)}
              className="rounded-xl bg-amber-500/90 px-2.5 py-1.5 text-xs font-bold text-slate-950 shadow-lg flex items-center gap-1.5"
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
              <span>
                Sepet ({Object.values(basket).reduce((s, q) => s + (q || 0), 0)})
              </span>
            </button>
          )}
        </div>
      )}

      {/* Train Driving Banner (non-blurred, compact) */}
      {inTrainUI && trainHud && !activeInteriorIdUI && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-xl border border-rose-400/50 bg-[#101620]/88 px-3 py-1.5 text-xs text-slate-100 shadow-lg">
          <TrainFront className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="font-black text-amber-300 tabular-nums">{trainHud.speedKmh} km/s</span>
          <span className="text-slate-300 whitespace-nowrap">
            Sonraki: <strong className="text-white">{trainHud.nextStation}</strong> ({trainHud.distM}m)
          </span>
          <button
            type="button"
            onClick={() => soundEngine.playTrainHorn()}
            className="rounded-lg bg-rose-600/90 hover:bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white flex items-center gap-1"
          >
            <Volume2 className="w-3 h-3" />
            <span>Korna</span>
          </button>
        </div>
      )}

      {/* Action Toast */}
      {toastMsg && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-xl bg-[#171C26]/80 border border-[#E5A93C]/50 text-xs font-semibold text-amber-200 shadow-lg whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Left Thumb: Compact Translucent Virtual Analog Joystick */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-6 z-20 pb-safe">
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            joyPointerId.current = e.pointerId;
            updateJoystickFromEvent(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerId.current === e.pointerId) {
              updateJoystickFromEvent(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (joyPointerId.current === e.pointerId) {
              resetJoystick();
            }
          }}
          onPointerCancel={resetJoystick}
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-900/42 border border-white/20 flex items-center justify-center touch-none"
        >
          <div className="w-10 h-10 rounded-full border border-white/15" />
          <div
            style={{
              transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
            }}
            className={`absolute w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-colors ${
              joyKnob.active
                ? 'bg-[#E5A93C]/90 shadow-lg shadow-[#E5A93C]/30'
                : 'bg-slate-200/72'
            }`}
          />
        </div>
      </div>

      {/* Right Thumb: Clean Translucent Landscape Controls (stopPropagation keeps camera steady) */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 sm:bottom-5 sm:right-6 z-20 pb-safe flex flex-col items-end gap-2"
      >
        {contextLabel && (
          <button
            type="button"
            onClick={handleInteract}
            className="min-h-[46px] px-4 py-2 rounded-2xl bg-[#E5A93C] text-[#0E1116] font-bold text-xs sm:text-sm shadow-lg active:scale-95 transition-transform flex items-center gap-2 whitespace-nowrap"
          >
            {nearDoorBuilding ? (
              <DoorOpen className="w-4 h-4 shrink-0" />
            ) : nearWorkplaceNpc && !nearMissionStep ? (
              <MessageCircle className="w-4 h-4 shrink-0" />
            ) : nearLocation?.kind === 'garage' && !nearMissionStep ? (
              <Wrench className="w-4 h-4 shrink-0" />
            ) : (
              <Briefcase className="w-4 h-4 shrink-0" />
            )}
            <span className="rounded bg-[#0E1116]/20 px-1.5 py-0.5 text-[10px] font-black">
              E
            </span>
            <span>{contextLabel}</span>
          </button>
        )}

        {/* Quick Exit Interior Button when inside a building */}
        {activeInteriorIdUI && !nearInteriorExit && (
          <button
            type="button"
            onClick={exitInterior}
            className="px-3.5 py-2 rounded-xl bg-slate-800/90 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4 text-[#E5A93C]" />
            <span>Sokağa Çık</span>
          </button>
        )}

        {/* Aircraft Altitude / Gear Controls */}
        {isInVehicleUI && isInAircraftUI && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleGear}
              className="px-3 py-2 rounded-xl bg-slate-800/90 border border-white/15 text-[11px] font-bold text-amber-300"
            >
              Takım
            </button>
            <button
              type="button"
              onPointerDown={() => {
                worldRef.current.descendPressed = true;
              }}
              onPointerUp={() => {
                worldRef.current.descendPressed = false;
              }}
              onPointerLeave={() => {
                worldRef.current.descendPressed = false;
              }}
              onPointerCancel={() => {
                worldRef.current.descendPressed = false;
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-700/90 border border-sky-400/40 text-xs font-bold text-white flex items-center gap-1 active:scale-95"
            >
              <ArrowDown className="w-4 h-4" />
              <span>ALÇAL</span>
            </button>
            <button
              type="button"
              onPointerDown={() => {
                worldRef.current.climbPressed = true;
              }}
              onPointerUp={() => {
                worldRef.current.climbPressed = false;
              }}
              onPointerLeave={() => {
                worldRef.current.climbPressed = false;
              }}
              onPointerCancel={() => {
                worldRef.current.climbPressed = false;
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600/90 border border-emerald-400/40 text-xs font-bold text-white flex items-center gap-1 active:scale-95"
            >
              <ArrowUp className="w-4 h-4" />
              <span>YÜKSEL</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* On-Foot Jump, Weapon Switch & Fire/Melee Combat Buttons */}
          {!isInVehicleUI && !inTrainUI && !activeInteriorIdUI && (
            <>
              {(profile.unlockedWeapons?.length ?? 1) > 1 && (
                <button
                  type="button"
                  onClick={handleCycleWeapon}
                  aria-label="Silah Değiştir"
                  className="h-12 sm:h-14 px-2.5 rounded-2xl bg-slate-800/90 border border-amber-400/45 text-amber-200 font-bold text-[10px] flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="mt-0.5 max-w-[54px] truncate">
                    {getWeaponById(profile.selectedWeapon).name.split(' ')[0]}
                  </span>
                </button>
              )}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleJump();
                }}
                aria-label="Zıpla"
                className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-sky-700/90 border border-sky-400/50 text-white font-bold text-xs flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">Zıpla</span>
              </button>
              <button
                type="button"
                onClick={handleAttackOrShoot}
                aria-label={getWeaponById(profile.selectedWeapon).isMelee ? 'Saldır' : 'Ateş Et'}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-700/95 border border-rose-400/60 text-white font-bold text-xs flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
              >
                {getWeaponById(profile.selectedWeapon).isMelee ? (
                  <>
                    <Hand className="w-5 h-5" />
                    <span className="text-[10px] mt-0.5">Vur</span>
                  </>
                ) : (
                  <>
                    <Crosshair className="w-5 h-5" />
                    <span className="text-[10px] mt-0.5">
                      Ateş ({ammoCacheRef.current[profile.selectedWeapon ?? 'tabanca'] ?? 0})
                    </span>
                  </>
                )}
              </button>
            </>
          )}

          {/* Driving / Flying / Train Primary Controls: DRIFT + RÖMORK + KORNA + FREN + GAZ */}
          {(isInVehicleUI || inTrainUI) && (
            <>
              {inTrainUI && (
                <button
                  type="button"
                  onClick={() => soundEngine.playTrainHorn()}
                  aria-label="Tren Kornası"
                  className="w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-rose-600/90 border border-rose-300/50 text-white font-bold text-[10px] flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="mt-0.5">Korna</span>
                </button>
              )}
              {!inTrainUI && !isInAircraftUI && trailerAttachedUI && (
                <button
                  type="button"
                  onClick={handleToggleTrailer}
                  aria-label="Römork Bırak"
                  className="px-2.5 h-12 rounded-2xl bg-slate-800/85 border border-amber-400/50 text-amber-200 font-bold text-[10px] flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
                >
                  <span>Römork</span>
                  <span className="text-[9px] text-amber-400">Bırak (R)</span>
                </button>
              )}
              {!inTrainUI && !isInAircraftUI && (
                <button
                  type="button"
                  onPointerDown={() => {
                    worldRef.current.driftPressed = true;
                  }}
                  onPointerUp={() => {
                    worldRef.current.driftPressed = false;
                  }}
                  onPointerLeave={() => {
                    worldRef.current.driftPressed = false;
                  }}
                  onPointerCancel={() => {
                    worldRef.current.driftPressed = false;
                  }}
                  aria-label="El Freni Drift"
                  className="w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-amber-600/90 border border-amber-300/50 text-slate-950 font-black text-[10px] flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
                >
                  <Flame className="w-4 h-4" />
                  <span className="mt-0.5">DRİFT</span>
                </button>
              )}
              <button
                type="button"
                onPointerDown={() => {
                  worldRef.current.brakePressed = true;
                }}
                onPointerUp={() => {
                  worldRef.current.brakePressed = false;
                }}
                onPointerLeave={() => {
                  worldRef.current.brakePressed = false;
                }}
                onPointerCancel={() => {
                  worldRef.current.brakePressed = false;
                }}
                aria-label="Fren"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-red-600/90 border border-red-400/50 text-white font-bold text-xs flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
              >
                <Octagon className="w-5 h-5" />
                <span className="text-[10px] mt-1">FREN</span>
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  worldRef.current.gasPressed = true;
                }}
                onPointerUp={() => {
                  worldRef.current.gasPressed = false;
                }}
                onPointerLeave={() => {
                  worldRef.current.gasPressed = false;
                }}
                onPointerCancel={() => {
                  worldRef.current.gasPressed = false;
                }}
                aria-label="Gaz"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-600/90 border border-emerald-400/50 text-white font-bold text-xs flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="text-[10px] mt-1">GAZ</span>
              </button>
            </>
          )}

          {/* Enter / Exit Vehicle, Aircraft or Train Button */}
          {(nearVehicle || isInVehicleUI || nearTrainUI || inTrainUI) && !activeInteriorIdUI && (
            <button
              type="button"
              onClick={handleToggleVehicle}
              className="w-14 h-14 sm:h-16 rounded-2xl bg-[#1E2533]/95 border border-[#E5A93C]/60 text-amber-200 font-semibold text-xs flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg"
            >
              {isInVehicleUI || inTrainUI ? (
                <>
                  <LogOut className="w-5 h-5" />
                  <span className="text-[10px] mt-1">İn</span>
                </>
              ) : !nearVehicle && nearTrainUI ? (
                <>
                  <TrainFront className="w-5 h-5 text-rose-400" />
                  <span className="text-[10px] mt-1">Tren</span>
                </>
              ) : nearVehicle?.isAircraft ? (
                <>
                  <Plane className="w-5 h-5" />
                  <span className="text-[10px] mt-1">Uçak</span>
                </>
              ) : (
                <>
                  <CarFront className="w-5 h-5" />
                  <span className="text-[10px] mt-1">Bin</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Workplace NPC Dialogue Modal */}
      {npcDialogue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#11161F] p-5 text-slate-100 shadow-2xl relative space-y-4">
            <button
              onClick={() => setNpcDialogue(null)}
              className="absolute right-4 top-4 rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                <MessageCircle className="h-6 w-6 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{npcDialogue.name}</h3>
                <p className="text-xs font-semibold text-amber-400">{npcDialogue.title}</p>
              </div>
            </div>
            <p className="rounded-xl border border-slate-700 bg-[#171E2B] p-3.5 text-sm leading-relaxed text-slate-200">
              “{npcDialogue.dialogue}”
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              {npcDialogue.roleId && onSelectRoleFromNpc && npcDialogue.roleId !== profile.selectedRole && (
                <button
                  onClick={() => {
                    const targetRole = npcDialogue.roleId!;
                    onSelectRoleFromNpc(targetRole);
                    setNpcDialogue(null);
                    showToast(`${npcDialogue.name} rolüne geçildi ve görevi başlatıldı!`);
                  }}
                  className="flex-1 rounded-xl bg-amber-500 py-2.5 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Bu Mesleğin Görevine Geç
                </button>
              )}
              {npcDialogue.interiorId && (
                <button
                  onClick={() => {
                    const targetId = npcDialogue.interiorId!;
                    setNpcDialogue(null);
                    enterInterior(targetId);
                  }}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 px-3 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  İşletmeye Gir
                </button>
              )}
              <button
                onClick={() => setNpcDialogue(null)}
                className="rounded-xl border border-slate-600 bg-slate-800 py-2.5 px-4 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profession Interactive Work Mini-Task Modal */}
      {activeWorkStep && (
        <MissionWorkModal
          workType={activeWorkStep.workType ?? 'none'}
          workTitle={activeWorkStep.workTitle ?? activeWorkStep.actionLabel}
          onComplete={() => {
            setActiveWorkStep(null);
            advanceMissionStep();
          }}
          onClose={() => setActiveWorkStep(null)}
        />
      )}

      {/* Supermarket Shelf / Shopping Basket Modal */}
      {shelfModal && (
        <SupermarketShelfModal
          storeId={shelfModal.storeId}
          initialCategory={shelfModal.category}
          basket={basket}
          playerCash={profile.cash}
          onUpdateBasket={handleUpdateBasket}
          onClose={() => setShelfModal(null)}
        />
      )}

      {/* Supermarket Checkout Payment Modal */}
      {checkoutStoreId && (
        <SupermarketCheckoutModal
          storeId={checkoutStoreId}
          basket={basket}
          playerCash={profile.cash}
          onConfirmPurchase={handleConfirmPurchase}
          onClearBasket={() => setBasket({})}
          onClose={() => setCheckoutStoreId(null)}
        />
      )}

      {/* Playable Cashier Shift Modal */}
      {cashierStoreId && (
        <CashierJobModal
          storeId={cashierStoreId}
          onEarnSalary={(salary, customerName) => {
            const storeName = cashierStoreId === 'a101' ? 'A101' : 'BİM';
            onCashierSalary(salary, customerName, storeName);
          }}
          onClose={() => {
            worldRef.current.isWorkingCashier = false;
            setCashierStoreId(null);
          }}
        />
      )}

      {/* House, Barber, Restaurant, Boutique, Garage, Tavukçu, Oto Galeri, Silahçı, Cami, Sağlık Ocağı Modal */}
      {buildingModalId && (
        <BuildingActivityModal
          interiorId={buildingModalId}
          playerCash={profile.cash}
          unlockedVehicles={profile.unlockedVehicles}
          rentedVehicles={profile.rentedVehicles ?? []}
          selectedVehicle={profile.selectedVehicle}
          unlockedWeapons={profile.unlockedWeapons ?? ['yumruk']}
          selectedWeapon={profile.selectedWeapon ?? 'yumruk'}
          weaponAmmo={profile.weaponAmmo ?? {}}
          vehicleCustomizations={profile.vehicleCustomizations}
          activeVehicleHealth={activeVehicleHealth}
          isMechanic={profile.selectedRole === 'erdem'}
          onRestAtHome={() => {
            energyRef.current = 100;
            healthRef.current = 100;
            showToast('Dinlendin! Can ve enerjin %100 yenilendi.');
          }}
          onBarberService={(cost, respectGain) => {
            energyRef.current = Math.min(100, energyRef.current + 30);
            onBarberService(cost, respectGain);
            showToast(`İşlem tamamlandı! +${respectGain} İtibar kazandın.`);
          }}
          onBuyDirectProduct={(pid, cost, respectGain) => {
            onBuyDirectProduct(pid, cost, respectGain);
            showToast(`${getProductById(pid).name} çantana eklendi!`);
          }}
          onSpawnGarageVehicle={handleSpawnGarageVehicle}
          onRentVehicle={onRentVehicle}
          onPurchaseVehicle={handleDealershipPurchase}
          onCustomizeVehicle={onCustomizeVehicle}
          onRepairVehicle={handleRepairActiveVehicle}
          onSelectWeapon={onSelectWeapon}
          onPurchaseWeapon={(wid, price) => {
            onPurchaseWeapon?.(wid, price);
            showToast(`${getWeaponById(wid).name} satın alındı ve kuşanıldı!`);
          }}
          onBuyAmmo={(wid, cost, amount) => {
            onBuyAmmo?.(wid, cost, amount);
            showToast(`${getWeaponById(wid).name} için +${amount} mermi alındı!`);
          }}
          playerRole={profile.selectedRole}
          onSalaryReward={(amt, title, place) => onCashierSalary(amt, title, place)}
          onClose={() => setBuildingModalId(null)}
        />
      )}
    </div>
  );
};

function renderMinimap(
  canvas: HTMLCanvasElement | null,
  px: number,
  py: number,
  pAngle: number,
  vehicles: WorldVehicle[],
  train: TrainState,
  remoteMembers: RoomMember[],
  targetX: number | null,
  targetY: number | null,
  wantedLevel: number,
  timeSec: number
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const scale = w / WORLD_SIZE;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0B121C';
  ctx.fillRect(0, 0, w, h);

  // Highlands & Rural Farm Fields
  ctx.fillStyle = '#182C1E';
  ctx.fillRect(0, BAY_BOUNDS.yMax * scale, w, h - BAY_BOUNDS.yMax * scale);
  ctx.fillRect(2920 * scale, 0, w - 2920 * scale, h);

  // Bay water & Bridge
  ctx.fillStyle = '#0D436B';
  ctx.fillRect(
    BAY_BOUNDS.xMin * scale,
    BAY_BOUNDS.yMin * scale,
    (BAY_BOUNDS.xMax - BAY_BOUNDS.xMin) * scale,
    (BAY_BOUNDS.yMax - BAY_BOUNDS.yMin) * scale
  );
  ctx.fillStyle = '#64748B';
  ctx.fillRect(
    (BAY_BOUNDS.bridgeX - BAY_BOUNDS.bridgeHalfW) * scale,
    BAY_BOUNDS.yMin * scale,
    BAY_BOUNDS.bridgeHalfW * 2 * scale,
    (BAY_BOUNDS.yMax - BAY_BOUNDS.yMin) * scale
  );

  // Quarry Pit & Power Plant Pad
  ctx.fillStyle = '#6B4A2E';
  ctx.fillRect(
    QUARRY_BOUNDS.xMin * scale,
    QUARRY_BOUNDS.yMin * scale,
    (QUARRY_BOUNDS.xMax - QUARRY_BOUNDS.xMin) * scale,
    (QUARRY_BOUNDS.yMax - QUARRY_BOUNDS.yMin) * scale
  );
  ctx.fillStyle = '#334155';
  ctx.fillRect(
    POWER_PLANT_BOUNDS.xMin * scale,
    POWER_PLANT_BOUNDS.yMin * scale,
    (POWER_PLANT_BOUNDS.xMax - POWER_PLANT_BOUNDS.xMin) * scale,
    (POWER_PLANT_BOUNDS.yMax - POWER_PLANT_BOUNDS.yMin) * scale
  );

  // 2nd City: Yenişehir Sanayi & Liman Basin & Roads
  ctx.fillStyle = '#141C28';
  ctx.fillRect(
    YENISEHIR_BOUNDS.xMin * scale,
    YENISEHIR_BOUNDS.yMin * scale,
    (YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin) * scale,
    (YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin) * scale
  );
  ctx.fillStyle = '#2B3548';
  for (const r of YENISEHIR_ROAD_X) {
    ctx.fillRect(r * scale - 2.2, YENISEHIR_BOUNDS.yMin * scale, 4.4, (YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin) * scale);
  }
  for (const r of YENISEHIR_ROAD_Y) {
    ctx.fillRect(YENISEHIR_BOUNDS.xMin * scale, r * scale - 2.2, (YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin) * scale, 4.4);
  }

  // Yenişehir Agricultural Crop Fields (Wheat & Green)
  for (const f of YENISEHIR_FIELDS) {
    ctx.fillStyle = f.crop === 'wheat' ? '#CA9A17' : '#2D6A32';
    ctx.fillRect(f.x * scale, f.y * scale, Math.max(4, f.w * scale), Math.max(4, f.h * scale));
  }

  // Industrial Highway linking Airport -> Quarry -> Power Plant -> Yenişehir
  ctx.fillRect(4660 * scale - 2.4, 1115 * scale, 4.8, 4385 * scale);
  ctx.fillRect(4020 * scale, 1180 * scale - 2.2, 706 * scale, 4.4);
  ctx.fillRect(2850 * scale, 2280 * scale - 2, 1876 * scale, 4);

  // Merkez Urban Roads
  ctx.fillStyle = '#2B3548';
  for (const r of ROAD_LINES_X) {
    ctx.fillRect(r * scale - 2.0, 0, 4.0, 2060 * scale);
  }
  for (const r of ROAD_LINES_Y) {
    ctx.fillRect(0, r * scale - 2.0, 2440 * scale, 4.0);
  }

  // Fixed Countryside Dirt Trail (cleanly bypasses Kasaba Şehitliği)
  ctx.strokeStyle = '#9A744E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  DIRT_ROAD_POINTS.forEach(([dx, dy], i) => {
    if (i === 0) ctx.moveTo(dx * scale, dy * scale);
    else ctx.lineTo(dx * scale, dy * scale);
  });
  ctx.stroke();

  // Sacred Kasaba Şehitliği Green Courtyard (completely clear of dirt roads)
  ctx.fillStyle = '#1E5A36';
  ctx.fillRect((SEHITLIK_BOUNDS.x - 105) * scale, (SEHITLIK_BOUNDS.y - 95) * scale, 210 * scale, 190 * scale);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.2;
  ctx.strokeRect((SEHITLIK_BOUNDS.x - 95) * scale, (SEHITLIK_BOUNDS.y - 85) * scale, 190 * scale, 170 * scale);

  // Airport Complex: Apron, Dual Runways 18/36 & 09/27, East Apron
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(
    AIRPORT_BOUNDS.xMin * scale,
    AIRPORT_BOUNDS.yMin * scale,
    (AIRPORT_BOUNDS.xMax - AIRPORT_BOUNDS.xMin) * scale,
    (AIRPORT_BOUNDS.yMax - AIRPORT_BOUNDS.yMin) * scale
  );
  ctx.fillStyle = '#334155';
  ctx.fillRect(
    AIRPORT_APRON.x * scale,
    AIRPORT_APRON.y * scale,
    AIRPORT_APRON.w * scale,
    AIRPORT_APRON.h * scale
  );
  ctx.fillRect(
    AIRPORT_EAST_APRON.x * scale,
    AIRPORT_EAST_APRON.y * scale,
    AIRPORT_EAST_APRON.w * scale,
    AIRPORT_EAST_APRON.h * scale
  );
  ctx.fillStyle = '#475569';
  ctx.fillRect(
    (AIRPORT_RUNWAY.x - AIRPORT_RUNWAY.w * 0.5) * scale,
    AIRPORT_RUNWAY.y * scale,
    Math.max(4, AIRPORT_RUNWAY.w * scale),
    AIRPORT_RUNWAY.h * scale
  );
  ctx.fillRect(
    AIRPORT_RUNWAY_CROSS.x * scale,
    AIRPORT_RUNWAY_CROSS.y * scale,
    AIRPORT_RUNWAY_CROSS.w * scale,
    Math.max(4, AIRPORT_RUNWAY_CROSS.h * scale)
  );

  // Buildings
  ctx.fillStyle = '#334155';
  for (const b of CITY_BUILDINGS) {
    ctx.fillRect(b.x * scale, b.y * scale, Math.max(2.5, b.w * scale), Math.max(2.5, b.h * scale));
  }

  // Key Town, Rural, Memorial & Industrial Markers
  const markers: Array<[number, number, string]> = [
    [915, 920, '#10B981'], // Merkez Camii
    [1322, 520, '#0EA5E9'], // A101
    [1322, 920, '#E11D48'], // BİM
    [1320, 1690, '#F59E0B'], // Erdem Oto Servis
    [520, 1340, '#FBBF24'], // Muammer Tavukçu
    [915, 1525, '#EF4444'], // Sağlık Ocağı
    [2118, 1730, '#F43F5E'], // Tez Av & Silah Bayii
    [SEHITLIK_BOUNDS.x, SEHITLIK_BOUNDS.y, '#DC2626'], // Kasaba Şehitliği (Bayrak)
    [1640, 2900, '#84CC16'], // Çiftlik
    [2560, 2900, '#D97706'], // Hayvan Çiftliği
    [2920, 2280, '#FB923C'], // Beton Santrali
    [3420, 3020, '#E2E8F0'], // Mermer Atölyesi
    [QUARRY_BOUNDS.centerX, QUARRY_BOUNDS.centerY, '#A16207'], // Toprak ve Agrega Ocağı
    [POWER_PLANT_BOUNDS.centerX, POWER_PLANT_BOUNDS.centerY, '#F97316'], // Termik Santral
    [5200, 4860, '#2DD4BF'], // Yenişehir 2nd City
    [YEMEKSEPETI_BOUNDS.x, YEMEKSEPETI_BOUNDS.y, '#EC4899'], // Yemeksepeti Merkezi
    [5380, 3525, '#EAB308'], // Yenişehir Tarım Tarlaları
    [HARBOR_BOUNDS.xMin + 120, HARBOR_BOUNDS.yMin + 80, '#06B6D4'], // Tez Deniz Limanı & Tuzla
  ];
  for (const [mx, my, col] of markers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(mx * scale, my * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Harbor Quay & Salt Pan Basin
  ctx.fillStyle = '#475569';
  ctx.fillRect(
    HARBOR_BOUNDS.xMin * scale,
    HARBOR_BOUNDS.yMin * scale,
    (HARBOR_BOUNDS.xMax - HARBOR_BOUNDS.xMin) * scale,
    (HARBOR_BOUNDS.yMax - HARBOR_BOUNDS.yMin) * scale
  );
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(
    HARBOR_BOUNDS.saltPanX * scale,
    HARBOR_BOUNDS.saltPanY * scale,
    HARBOR_BOUNDS.saltPanW * scale,
    HARBOR_BOUNDS.saltPanH * scale
  );

  // Perimeter Railway Loop & 4 Train Stations
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  TRAIN_TRACK_SAMPLES.forEach((smp, i) => {
    if (i === 0) ctx.moveTo(smp.x * scale, smp.y * scale);
    else ctx.lineTo(smp.x * scale, smp.y * scale);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  for (const st of TRAIN_STATIONS) {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(st.x * scale - 2.6, st.y * scale - 2.6, 5.2, 5.2);
  }

  // Moving Train Marker
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(train.x * scale - 3, train.y * scale - 3, 6, 6);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 1;
  ctx.strokeRect(train.x * scale - 3, train.y * scale - 3, 6, 6);

  // Heavy Machinery & Commercial Transport (Traktörler, Biçerdöverler, Ekskavatör, Damperli Kamyon, Beton Mikseri, Otobüs)
  ctx.fillStyle = '#F59E0B';
  for (const v of vehicles) {
    if (
      v.type !== 'traktor' &&
      v.type !== 'ekskavator' &&
      v.type !== 'damperli_kamyon' &&
      v.type !== 'beton_mikseri' &&
      v.type !== 'mercedes_travego' &&
      v.type !== 'nh_60_66s' &&
      v.type !== 'mf_6s' &&
      v.type !== 'mf_5s' &&
      v.type !== 'nh_t110' &&
      v.type !== 'nh_t55' &&
      v.type !== 'nh_590' &&
      v.type !== 'nh_5080'
    ) {
      continue;
    }
    ctx.fillRect(v.x * scale - 2, v.y * scale - 2, 4, 4);
  }

  // Aircraft Dots on Airport
  ctx.fillStyle = '#FACC15';
  for (const v of vehicles) {
    if (!v.isAircraft) continue;
    ctx.fillRect(v.x * scale - 1.5, v.y * scale - 1.5, 3, 3);
  }

  // Police Cruisers
  const flashBlue = Math.floor(timeSec * 6) % 2 === 0;
  for (const v of vehicles) {
    if (!v.isPolice) continue;
    ctx.fillStyle = wantedLevel > 0 ? (flashBlue ? '#38BDF8' : '#EF4444') : '#60A5FA';
    ctx.beginPath();
    ctx.arc(v.x * scale, v.y * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Remote Players & Entered Names
  ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const m of remoteMembers) {
    const mx = m.x * scale;
    const my = m.y * scale;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
    ctx.fill();
    const label = (m.displayName || 'Oyuncu').slice(0, 12);
    ctx.fillStyle = 'rgba(11, 16, 24, 0.78)';
    ctx.fillRect(mx - 24, my - 13, 48, 9.5);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(label, mx, my - 5.5);
  }

  // Target Mission Beacon
  if (targetX !== null && targetY !== null) {
    ctx.fillStyle = '#E5A93C';
    ctx.beginPath();
    ctx.arc(targetX * scale, targetY * scale, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Local Player Directional Triangle
  ctx.save();
  ctx.translate(px * scale, py * scale);
  ctx.rotate(pAngle);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(4.5, 0);
  ctx.lineTo(-3, -3);
  ctx.lineTo(-1.5, 0);
  ctx.lineTo(-3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
