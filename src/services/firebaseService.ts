import {
  User,
  signInAnonymously,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import type {
  AnimState,
  AnyVehicleType,
  DistrictId,
  GameRoom,
  JobRankMap,
  LeaderboardEntry,
  PlayerProfile,
  ProductId,
  RoleId,
  RoomEvent,
  RoomMember,
  VehicleCustomizationMap,
  VehicleId,
  WeaponId,
  WeatherMode,
} from '../types/game';
import { DISTRICTS, normalizeRoleId, normalizeVehicleId } from '../data/gameCatalog';

const ALLOWED_INVENTORY_KEYS = new Set<ProductId>([
  'ekmek',
  'sut',
  'su',
  'yumurta',
  'peynir',
  'cikolata',
  'atistirmalik',
  'gazli_icecek',
  'temizlik',
  'doner',
  'bakim_paketi',
  'tavuk_kanat',
  'tavuk_but',
  'tavuk_butun',
]);

const VALID_PURCHASABLE_VEHICLES = new Set<VehicleId>([
  'tofas',
  'bmw_m3',
  'ix35',
  'peugeot_307',
  'megane_4',
  'bmw_s1000rr',
  'yamaha_r7',
  'yamaha_r6',
  'motor',
  'bisiklet',
  'forklift',
  'havalimani_araci',
  'sedan',
  'coupe',
  'van',
  'sport',
  'traktor',
  'ekskavator',
  'damperli_kamyon',
  'nh_60_66s',
  'mf_6s',
  'mf_5s',
  'nh_t110',
  'nh_t55',
  'nh_590',
  'nh_5080',
]);

const VALID_DISTRICTS = new Set<DistrictId>(['merkez', 'liman', 'sanayi', 'tepe']);
const VALID_WEAPONS = new Set<WeaponId>([
  'yumruk',
  'sopa',
  'tabanca',
  'pompali',
  'otomatik',
  'keskin',
]);

function normalizeWeaponId(raw?: string | null): WeaponId {
  return raw && VALID_WEAPONS.has(raw as WeaponId) ? (raw as WeaponId) : 'yumruk';
}

function sanitizeWeaponAmmo(
  raw?: Partial<Record<WeaponId, number>>
): Partial<Record<WeaponId, number>> {
  const out: Partial<Record<WeaponId, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const key = k as WeaponId;
    if (VALID_WEAPONS.has(key) && typeof v === 'number' && v >= 0) {
      out[key] = clamp(Math.round(v), 0, 999);
    }
  }
  return out;
}

function sanitizeString(value: string, minLen: number, maxLen: number, fallback: string): string {
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length >= minLen ? trimmed : fallback;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(val) ? val : min));
}

function sanitizeInventory(inv?: Partial<Record<ProductId, number>>): Partial<Record<ProductId, number>> {
  const out: Partial<Record<ProductId, number>> = {};
  if (!inv) return out;
  for (const [k, v] of Object.entries(inv)) {
    const key = k as ProductId;
    if (ALLOWED_INVENTORY_KEYS.has(key) && typeof v === 'number' && v > 0) {
      out[key] = clamp(Math.round(v), 1, 999);
    }
  }
  return out;
}

function sanitizeCustomizations(raw?: VehicleCustomizationMap): VehicleCustomizationMap {
  const out: VehicleCustomizationMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, val] of Object.entries(raw)) {
    const vehKey = k as VehicleId;
    if (!VALID_PURCHASABLE_VEHICLES.has(vehKey) || !val || typeof val !== 'object') continue;
    out[vehKey] = {
      color: sanitizeString(String(val.color || '#F1F5F9'), 4, 16, '#F1F5F9'),
      engineLevel: clamp(Math.round(Number(val.engineLevel) || 1), 1, 3),
      brakeLevel: clamp(Math.round(Number(val.brakeLevel) || 1), 1, 3),
      handlingLevel: clamp(Math.round(Number(val.handlingLevel) || 1), 1, 3),
      bodyKit: clamp(Math.round(Number(val.bodyKit) || 0), 0, 2),
    };
  }
  return out;
}

function sanitizeJobRanks(raw?: JobRankMap): JobRankMap {
  const out: JobRankMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, val] of Object.entries(raw)) {
    const roleId = normalizeRoleId(k);
    if (!val || typeof val !== 'object') continue;
    const xp = clamp(Math.round(Number(val.xp) || 0), 0, 999999);
    const level = Math.floor(xp / 120) + 1;
    out[roleId] = { xp, level };
  }
  return out;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createDefaultLocalProfile(
  uid = 'yerel_oyuncu',
  displayName = 'Kasaba Üyesi'
): PlayerProfile {
  return {
    uid,
    displayName: sanitizeString(displayName, 2, 32, 'Kasaba Üyesi'),
    cash: 2500,
    respect: 50,
    completedMissions: 0,
    cashierJobsCompleted: 0,
    selectedRole: 'erdem',
    selectedVehicle: 'tofas',
    unlockedVehicles: ['tofas'],
    rentedVehicles: [],
    selectedWeapon: 'yumruk',
    unlockedWeapons: ['yumruk'],
    weaponAmmo: {},
    vehicleCustomizations: {},
    jobRanks: {},
    lastDistrict: 'merkez',
    inventory: {},
    renderMode: '3d',
    soundEnabled: true,
    touchSensitivity: 1.0,
    cameraSensitivity: 1.0,
    graphicsQuality: 'yuksek',
    weatherMode: 'auto',
  };
}

export function normalizePlayerProfile(raw: Partial<PlayerProfile>, uidOverride?: string): PlayerProfile {
  const base = createDefaultLocalProfile(uidOverride || raw.uid || 'yerel_oyuncu', raw.displayName);
  const unlockedRaw = Array.isArray(raw.unlockedVehicles) ? raw.unlockedVehicles : ['tofas'];
  const filteredVehicles = unlockedRaw
    .map((v) => normalizeVehicleId(v))
    .filter((v, idx, arr) => VALID_PURCHASABLE_VEHICLES.has(v) && arr.indexOf(v) === idx);
  const unlockedVehicles: VehicleId[] =
    filteredVehicles.length > 0 ? filteredVehicles.slice(0, 26) : ['tofas'];

  const rentedRaw = Array.isArray(raw.rentedVehicles) ? raw.rentedVehicles : [];
  const rentedVehicles: VehicleId[] = rentedRaw
    .map((v) => normalizeVehicleId(v))
    .filter((v, idx, arr) => VALID_PURCHASABLE_VEHICLES.has(v) && arr.indexOf(v) === idx)
    .slice(0, 26);

  const selectedVehicle = normalizeVehicleId(raw.selectedVehicle);
  const finalSelectedVehicle = unlockedVehicles.includes(selectedVehicle)
    ? selectedVehicle
    : unlockedVehicles[0];

  const rawWeapons = Array.isArray(raw.unlockedWeapons) ? raw.unlockedWeapons : ['yumruk'];
  const filteredWeapons = rawWeapons
    .map((w) => normalizeWeaponId(w))
    .filter((w, idx, arr) => VALID_WEAPONS.has(w) && arr.indexOf(w) === idx);
  if (!filteredWeapons.includes('yumruk')) {
    filteredWeapons.unshift('yumruk');
  }
  const unlockedWeapons: WeaponId[] = filteredWeapons.slice(0, 6);
  const reqWeapon = normalizeWeaponId(raw.selectedWeapon);
  const selectedWeapon = unlockedWeapons.includes(reqWeapon) ? reqWeapon : 'yumruk';

  const lastDistrict =
    raw.lastDistrict && VALID_DISTRICTS.has(raw.lastDistrict) ? raw.lastDistrict : 'merkez';

  return {
    ...base,
    ...raw,
    uid: uidOverride || raw.uid || base.uid,
    displayName: sanitizeString(raw.displayName || base.displayName, 2, 32, 'Kasaba Üyesi'),
    selectedRole: normalizeRoleId(raw.selectedRole),
    selectedVehicle: finalSelectedVehicle,
    unlockedVehicles,
    rentedVehicles,
    selectedWeapon,
    unlockedWeapons,
    weaponAmmo: sanitizeWeaponAmmo(raw.weaponAmmo),
    vehicleCustomizations: sanitizeCustomizations(raw.vehicleCustomizations),
    jobRanks: sanitizeJobRanks(raw.jobRanks),
    lastDistrict,
    inventory: sanitizeInventory(raw.inventory),
    renderMode: raw.renderMode === '2d' ? '2d' : '3d',
    graphicsQuality: raw.graphicsQuality === 'orta' ? 'orta' : 'yuksek',
    weatherMode:
      raw.weatherMode && ['auto', 'gunesli', 'yagmurlu', 'sisli'].includes(raw.weatherMode)
        ? raw.weatherMode
        : 'auto',
  };
}

export async function signInAnonymousWithNickname(nickname: string): Promise<User> {
  const cleanNick = sanitizeString(nickname, 2, 32, 'Kasaba Oyuncusu');
  try {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: cleanNick });
      return auth.currentUser;
    }
    const cred = await signInAnonymously(auth);
    await updateProfile(cred.user, { displayName: cleanNick });
    return cred.user;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes('operation-not-allowed') ||
      msg.includes('admin-restricted-operation') ||
      msg.includes('CONFIGURATION_NOT_FOUND')
    ) {
      throw new Error(
        'Firebase projesinde Anonim Giriş (Anonymous Auth) henüz aktif edilmemiş. Firebase Konsol -> Authentication -> Sign-in method bölümünden "Anonymous" seçeneğini açmalısınız.'
      );
    }
    throw error;
  }
}

export async function signInWithGoogle(): Promise<User> {
  return (await signInWithPopup(auth, googleProvider)).user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensurePlayerProfile(
  user: User,
  preferredNickname?: string
): Promise<PlayerProfile> {
  const path = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);

  try {
    const snap = await getDoc(playerRef);
    if (snap.exists()) {
      const normalized = normalizePlayerProfile(snap.data() as PlayerProfile, user.uid);
      if (preferredNickname && preferredNickname.trim().length >= 2) {
        normalized.displayName = sanitizeString(preferredNickname, 2, 32, normalized.displayName);
      }
      return normalized;
    }

    const baseName = sanitizeString(
      preferredNickname || user.displayName || user.email?.split('@')[0] || 'Kasaba Üyesi',
      2,
      32,
      'Kasaba Üyesi'
    );

    const newProfile: PlayerProfile = {
      ...createDefaultLocalProfile(user.uid, baseName),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(playerRef, newProfile);
    await syncLeaderboardEntry(newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncLeaderboardEntry(profile: PlayerProfile): Promise<void> {
  if (!auth.currentUser) return;
  const path = `leaderboard/${profile.uid}`;
  try {
    const entryRef = doc(db, 'leaderboard', profile.uid);
    const payload: LeaderboardEntry = {
      uid: profile.uid,
      displayName: sanitizeString(profile.displayName, 2, 32, 'Kasaba Üyesi'),
      cash: clamp(Math.round(profile.cash), 0, 999999999),
      respect: clamp(Math.round(profile.respect), 0, 9999999),
      completedMissions: clamp(Math.round(profile.completedMissions), 0, 999999),
      selectedRole: normalizeRoleId(profile.selectedRole),
      updatedAt: serverTimestamp(),
    };
    await setDoc(entryRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePlayerProfile(
  uid: string,
  updates: Partial<
    Pick<
      PlayerProfile,
      | 'displayName'
      | 'cash'
      | 'respect'
      | 'completedMissions'
      | 'cashierJobsCompleted'
      | 'selectedRole'
      | 'selectedVehicle'
      | 'unlockedVehicles'
      | 'rentedVehicles'
      | 'selectedWeapon'
      | 'unlockedWeapons'
      | 'weaponAmmo'
      | 'vehicleCustomizations'
      | 'jobRanks'
      | 'lastDistrict'
      | 'inventory'
      | 'renderMode'
      | 'soundEnabled'
      | 'touchSensitivity'
      | 'cameraSensitivity'
      | 'graphicsQuality'
      | 'weatherMode'
    >
  >,
  mergedProfileForLeaderboard?: PlayerProfile
): Promise<void> {
  const path = `players/${uid}`;
  try {
    const sanitized: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.displayName !== undefined) {
      sanitized.displayName = sanitizeString(updates.displayName, 2, 32, 'Kasaba Üyesi');
    }
    if (updates.cash !== undefined) {
      sanitized.cash = clamp(Math.round(updates.cash), 0, 999999999);
    }
    if (updates.respect !== undefined) {
      sanitized.respect = clamp(Math.round(updates.respect), 0, 9999999);
    }
    if (updates.completedMissions !== undefined) {
      sanitized.completedMissions = clamp(Math.round(updates.completedMissions), 0, 999999);
    }
    if (updates.cashierJobsCompleted !== undefined) {
      sanitized.cashierJobsCompleted = clamp(Math.round(updates.cashierJobsCompleted), 0, 999999);
    }
    if (updates.selectedRole !== undefined) {
      sanitized.selectedRole = normalizeRoleId(updates.selectedRole);
    }
    if (updates.selectedVehicle !== undefined) {
      sanitized.selectedVehicle = normalizeVehicleId(updates.selectedVehicle);
    }
    if (updates.unlockedVehicles !== undefined) {
      const filtered = updates.unlockedVehicles
        .map((v) => normalizeVehicleId(v))
        .filter((v, idx, arr) => VALID_PURCHASABLE_VEHICLES.has(v) && arr.indexOf(v) === idx);
      sanitized.unlockedVehicles = filtered.length > 0 ? filtered.slice(0, 26) : ['tofas'];
    }
    if (updates.rentedVehicles !== undefined) {
      const filteredRented = updates.rentedVehicles
        .map((v) => normalizeVehicleId(v))
        .filter((v, idx, arr) => VALID_PURCHASABLE_VEHICLES.has(v) && arr.indexOf(v) === idx);
      sanitized.rentedVehicles = filteredRented.slice(0, 26);
    }
    if (updates.selectedWeapon !== undefined) {
      sanitized.selectedWeapon = normalizeWeaponId(updates.selectedWeapon);
    }
    if (updates.unlockedWeapons !== undefined) {
      const filteredW = updates.unlockedWeapons
        .map((w) => normalizeWeaponId(w))
        .filter((w, idx, arr) => VALID_WEAPONS.has(w) && arr.indexOf(w) === idx);
      if (!filteredW.includes('yumruk')) filteredW.unshift('yumruk');
      sanitized.unlockedWeapons = filteredW.slice(0, 6);
    }
    if (updates.weaponAmmo !== undefined) {
      sanitized.weaponAmmo = sanitizeWeaponAmmo(updates.weaponAmmo);
    }
    if (updates.vehicleCustomizations !== undefined) {
      sanitized.vehicleCustomizations = sanitizeCustomizations(updates.vehicleCustomizations);
    }
    if (updates.jobRanks !== undefined) {
      sanitized.jobRanks = sanitizeJobRanks(updates.jobRanks);
    }
    if (updates.lastDistrict !== undefined && VALID_DISTRICTS.has(updates.lastDistrict)) {
      sanitized.lastDistrict = updates.lastDistrict;
    }
    if (updates.inventory !== undefined) {
      sanitized.inventory = sanitizeInventory(updates.inventory);
    }
    if (updates.renderMode !== undefined) {
      sanitized.renderMode = updates.renderMode === '2d' ? '2d' : '3d';
    }
    if (updates.soundEnabled !== undefined) {
      sanitized.soundEnabled = Boolean(updates.soundEnabled);
    }
    if (updates.touchSensitivity !== undefined) {
      sanitized.touchSensitivity = Number(clamp(updates.touchSensitivity, 0.5, 2.0).toFixed(2));
    }
    if (updates.cameraSensitivity !== undefined) {
      sanitized.cameraSensitivity = Number(clamp(updates.cameraSensitivity, 0.4, 2.5).toFixed(2));
    }
    if (updates.graphicsQuality !== undefined) {
      sanitized.graphicsQuality = updates.graphicsQuality;
    }
    if (updates.weatherMode !== undefined) {
      const allowed: WeatherMode[] = ['auto', 'gunesli', 'yagmurlu', 'sisli'];
      sanitized.weatherMode = allowed.includes(updates.weatherMode) ? updates.weatherMode : 'auto';
    }

    await updateDoc(doc(db, 'players', uid), sanitized);
    if (mergedProfileForLeaderboard) {
      await syncLeaderboardEntry(mergedProfileForLeaderboard);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('respect', '>=', 0),
      orderBy('respect', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LeaderboardEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchHostActiveRooms(hostUid: string): Promise<GameRoom[]> {
  const path = 'rooms';
  try {
    const q = query(
      collection(db, path),
      where('hostUid', '==', hostUid),
      where('maxPlayers', '==', 10),
      where('status', 'in', ['open', 'in_progress']),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GameRoom);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createGameRoom(
  profile: PlayerProfile,
  roomName: string,
  district: DistrictId
): Promise<GameRoom> {
  const roomId = generateId('oda');
  const roomCode = generateRoomCode();
  const path = `rooms/${roomId}`;

  const roomPayload: GameRoom = {
    roomId,
    name: sanitizeString(roomName, 2, 40, 'Özel Kasaba Odası'),
    roomCode,
    hostUid: profile.uid,
    district,
    status: 'open',
    maxPlayers: 10,
    memberCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', roomId), roomPayload);
    await joinGameRoom(roomId, profile);
    return { ...roomPayload, memberCount: 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinGameRoom(roomId: string, profile: PlayerProfile): Promise<GameRoom> {
  const roomPath = `rooms/${roomId}`;
  const roomRef = doc(db, 'rooms', roomId);
  const memberRef = doc(db, 'rooms', roomId, 'members', profile.uid);

  try {
    const joinedRoom = await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error('Oda bulunamadı.');
      }

      const roomData = roomSnap.data() as GameRoom;
      if (roomData.status === 'closed') {
        throw new Error('Bu oda kapatılmış.');
      }

      const existingMemberSnap = await tx.get(memberRef);
      if (existingMemberSnap.exists()) {
        return roomData;
      }

      if (roomData.memberCount >= 10) {
        throw new Error('Oda dolu (10/10 oyuncu).');
      }

      const districtInfo = DISTRICTS.find((d) => d.id === roomData.district) ?? DISTRICTS[0];
      const jitterX = (Math.random() - 0.5) * 70;
      const jitterY = (Math.random() - 0.5) * 70;

      const memberDoc: RoomMember = {
        uid: profile.uid,
        displayName: sanitizeString(profile.displayName, 2, 32, 'Kasaba Üyesi'),
        role: normalizeRoleId(profile.selectedRole),
        x: Math.round(districtInfo.spawnX + jitterX),
        y: Math.round(districtInfo.spawnY + jitterY),
        z: 0,
        angle: 0,
        inVehicle: false,
        vehicleType: 'none',
        animState: 'idle',
        activeTaskTitle: 'Kasabada serbest dolaşım',
        earningsInRoom: 0,
        isReady: true,
        joinedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      };

      tx.set(memberRef, memberDoc);
      tx.update(roomRef, {
        memberCount: roomData.memberCount + 1,
        updatedAt: serverTimestamp(),
      });

      return { ...roomData, memberCount: roomData.memberCount + 1 };
    });

    await postRoomEvent(roomId, profile.uid, profile.displayName, 'odaya katıldı.', 0);
    return joinedRoom;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Oda') || error.message.includes('dolu'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, roomPath);
  }
}

export async function joinRoomByCode(code: string, profile: PlayerProfile): Promise<GameRoom> {
  const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleanCode.length < 4) {
    throw new Error('Lütfen en az 4 karakterli geçerli bir oda kodu girin.');
  }
  const path = 'rooms';
  try {
    const q = query(
      collection(db, path),
      where('roomCode', '==', cleanCode),
      where('maxPlayers', '==', 10),
      where('status', 'in', ['open', 'in_progress']),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      throw new Error('Girilen oda koduna ait açık bir özel oda bulunamadı.');
    }
    const targetRoom = snap.docs[0].data() as GameRoom;
    return await joinGameRoom(targetRoom.roomId, profile);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('oda') || error.message.includes('Oda') || error.message.includes('dolu'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function leaveGameRoom(roomId: string, uid: string): Promise<void> {
  const path = `rooms/${roomId}/members/${uid}`;
  const roomRef = doc(db, 'rooms', roomId);
  const memberRef = doc(db, 'rooms', roomId, 'members', uid);

  try {
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      const memberSnap = await tx.get(memberRef);
      if (!roomSnap.exists() || !memberSnap.exists()) return;

      const roomData = roomSnap.data() as GameRoom;
      tx.delete(memberRef);
      tx.update(roomRef, {
        memberCount: Math.max(0, roomData.memberCount - 1),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateRoomStatus(
  roomId: string,
  status: 'open' | 'in_progress' | 'closed'
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRoomMemberState(
  roomId: string,
  uid: string,
  patch: {
    displayName?: string;
    role?: RoleId;
    x?: number;
    y?: number;
    z?: number;
    angle?: number;
    inVehicle?: boolean;
    vehicleType?: 'none' | AnyVehicleType;
    animState?: AnimState;
    activeTaskTitle?: string;
    earningsInRoom?: number;
    isReady?: boolean;
  }
): Promise<void> {
  const path = `rooms/${roomId}/members/${uid}`;
  try {
    const clean: Record<string, unknown> = {
      lastActiveAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) {
      clean.displayName = sanitizeString(patch.displayName, 2, 32, 'Kasaba Üyesi');
    }
    if (patch.role !== undefined) clean.role = normalizeRoleId(patch.role);
    if (patch.x !== undefined) clean.x = Math.round(clamp(patch.x, -5800, 5800));
    if (patch.y !== undefined) clean.y = Math.round(clamp(patch.y, -5800, 5800));
    if (patch.z !== undefined) clean.z = Math.round(clamp(patch.z, -40, 750));
    if (patch.angle !== undefined) clean.angle = Number(clamp(patch.angle, -10, 10).toFixed(3));
    if (patch.inVehicle !== undefined) clean.inVehicle = Boolean(patch.inVehicle);
    if (patch.vehicleType !== undefined) clean.vehicleType = patch.vehicleType;
    if (patch.animState !== undefined) clean.animState = patch.animState;
    if (patch.activeTaskTitle !== undefined) {
      clean.activeTaskTitle = sanitizeString(patch.activeTaskTitle, 0, 80, 'Serbest dolaşım');
    }
    if (patch.earningsInRoom !== undefined) {
      clean.earningsInRoom = clamp(Math.round(patch.earningsInRoom), 0, 99999999);
    }
    if (patch.isReady !== undefined) clean.isReady = Boolean(patch.isReady);

    await updateDoc(doc(db, 'rooms', roomId, 'members', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function postRoomEvent(
  roomId: string,
  authorUid: string,
  authorName: string,
  message: string,
  reward: number
): Promise<void> {
  const eventId = generateId('olay');
  const path = `rooms/${roomId}/events/${eventId}`;
  try {
    const eventDoc: RoomEvent = {
      eventId,
      roomId,
      authorUid,
      authorName: sanitizeString(authorName, 2, 32, 'Oyuncu'),
      message: sanitizeString(message, 2, 120, 'Görev güncellendi'),
      reward: clamp(Math.round(reward), 0, 9999999),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'rooms', roomId, 'events', eventId), eventDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToRoom(
  roomId: string,
  onData: (room: GameRoom | null) => void
): () => void {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as GameRoom) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeToRoomMembers(
  roomId: string,
  onData: (members: RoomMember[]) => void
): () => void {
  const path = `rooms/${roomId}/members`;
  const q = query(collection(db, 'rooms', roomId, 'members'), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as RoomMember));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeToRoomEvents(
  roomId: string,
  onData: (events: RoomEvent[]) => void
): () => void {
  const path = `rooms/${roomId}/events`;
  const q = query(
    collection(db, 'rooms', roomId, 'events'),
    where('roomId', '==', roomId),
    orderBy('createdAt', 'desc'),
    limit(15)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as RoomEvent));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}
