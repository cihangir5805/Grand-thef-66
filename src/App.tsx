import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  createDefaultLocalProfile,
  ensurePlayerProfile,
  leaveGameRoom,
  normalizePlayerProfile,
  postRoomEvent,
  signInAnonymousWithNickname,
  signOutUser,
  subscribeToRoom,
  subscribeToRoomEvents,
  subscribeToRoomMembers,
  updatePlayerProfile,
  updateRoomMemberState,
} from './services/firebaseService';
import { getProductById, getVehicleById, getWeaponById } from './data/gameCatalog';
import { soundEngine } from './utils/soundEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandscapeGuard } from './components/LandscapeGuard';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { RoomsBrowser } from './components/RoomsBrowser';
import { RoomLobby } from './components/RoomLobby';
import { ProfileGarageScreen } from './components/ProfileGarageScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { PlayableHudSnapshot, PlayableWorld } from './components/PlayableWorld';
import { GameHUD } from './components/GameHUD';
import { GameChat } from './components/GameChat';
import { InventoryModal } from './components/InventoryModal';
import type { BasketState } from './components/SupermarketModals';
import type {
  AnimState,
  AnyVehicleType,
  DistrictId,
  GameRoom,
  GameScreen,
  GraphicsQuality,
  PlayerProfile,
  ProductId,
  RenderMode,
  RoleId,
  RoomEvent,
  RoomMember,
  VehicleCustomization,
  VehicleId,
  WeaponId,
  WeatherMode,
} from './types/game';

const LOCAL_STORAGE_KEY = 'mehmet_tez_local_profile_v1';

function loadCachedLocalProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return normalizePlayerProfile(JSON.parse(raw) as Partial<PlayerProfile>);
    }
  } catch {
    // Ignore storage parse error
  }
  return createDefaultLocalProfile();
}

function saveCachedLocalProfile(p: PlayerProfile) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota error
  }
}

function GameApp() {
  const [screen, setScreen] = useState<GameScreen>('loading');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(loadCachedLocalProfile);
  const [activeDistrict, setActiveDistrict] = useState<DistrictId>(
    () => loadCachedLocalProfile().lastDistrict ?? 'merkez'
  );

  // Online 10-player room state
  const [activeRoom, setActiveRoom] = useState<GameRoom | null>(null);
  const [roomMembers, setRoomMembers] = useState<RoomMember[]>([]);
  const [roomEvents, setRoomEvents] = useState<RoomEvent[]>([]);
  const [roomEarnings, setRoomEarnings] = useState(0);

  // Active gameplay HUD & Inventory state
  const [isPaused, setIsPaused] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const energyRef = useRef<number>(100);
  const healthRef = useRef<number>(100);
  const ammoSaveTimerRef = useRef<number | null>(null);
  const [hud, setHud] = useState<PlayableHudSnapshot>({
    speedKmh: 0,
    altitudeM: 0,
    gearDown: true,
    isAircraft: false,
    inVehicle: false,
    vehicleName: 'Yaya',
    vehiclePower: '',
    vehicleHealth: 100,
    activeMission: null,
    stepIndex: 0,
    missionTimeLeft: 180,
    nearLocation: null,
    activeInteriorName: null,
    basketCount: 0,
    health: 100,
    stamina: 100,
    energy: 100,
    wantedLevel: 0,
    districtName: 'Belediye & Merkez Çarşı',
    timeOfDay: 16.2,
    weather: 'gunesli',
    selectedWeapon: 'yumruk',
    weaponAmmo: 0,
    playerX: 1120,
    playerY: 1220,
  });

  // 1. Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const loaded = await ensurePlayerProfile(firebaseUser);
          setProfile(loaded);
          soundEngine.setEnabled(loaded.soundEnabled);
        } catch (err) {
          console.error(err);
        }
      } else {
        const local = loadCachedLocalProfile();
        setProfile(local);
        soundEngine.setEnabled(local.soundEnabled);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 2. Room Subscriptions
  const roomId = activeRoom?.roomId ?? null;
  useEffect(() => {
    if (!authReady || !user || !roomId) return;

    const unsubRoom = subscribeToRoom(roomId, (roomData) => {
      if (!roomData || roomData.status === 'closed') {
        setActiveRoom(null);
        setRoomMembers([]);
        setRoomEvents([]);
        setScreen('rooms');
        return;
      }
      setActiveRoom(roomData);
    });
    const unsubMembers = subscribeToRoomMembers(roomId, setRoomMembers);
    const unsubEvents = subscribeToRoomEvents(roomId, setRoomEvents);

    return () => {
      unsubRoom();
      unsubMembers();
      unsubEvents();
    };
  }, [authReady, user, roomId]);

  const handleAnonymousLogin = async (nickname: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      soundEngine.playClick();
      const signedInUser = await signInAnonymousWithNickname(nickname);
      const loaded = await ensurePlayerProfile(signedInUser, nickname);
      if (loaded.displayName !== nickname.trim()) {
        await updatePlayerProfile(signedInUser.uid, { displayName: nickname.trim() }, {
          ...loaded,
          displayName: nickname.trim(),
        });
        loaded.displayName = nickname.trim();
      }
      setProfile(loaded);
      soundEngine.setEnabled(loaded.soundEnabled);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Çevrimiçi bağlantı başlatılamadı. Lütfen tekrar deneyin.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (activeRoom && user) {
      await leaveGameRoom(activeRoom.roomId, user.uid);
      setActiveRoom(null);
    }
    await signOutUser();
    setScreen('menu');
  };

  const persistProfilePatch = async (patch: Partial<PlayerProfile>) => {
    const next = normalizePlayerProfile({ ...profile, ...patch }, user?.uid || profile.uid);
    setProfile(next);
    soundEngine.setEnabled(next.soundEnabled);

    if (user) {
      await updatePlayerProfile(user.uid, patch, next);
    } else {
      saveCachedLocalProfile(next);
    }
  };

  const handleSelectRole = async (roleId: RoleId) => {
    soundEngine.playClick();
    await persistProfilePatch({ selectedRole: roleId });
  };

  const handleSelectVehicle = async (vehicleId: VehicleId) => {
    soundEngine.playClick();
    await persistProfilePatch({ selectedVehicle: vehicleId });
  };

  const handleRentVehicle = async (vehicleId: VehicleId, rentPrice: number) => {
    const rented = profile.rentedVehicles ?? [];
    if (
      profile.cash < rentPrice ||
      profile.unlockedVehicles.includes(vehicleId) ||
      rented.includes(vehicleId)
    ) {
      return;
    }
    soundEngine.playCashReward();
    await persistProfilePatch({
      cash: profile.cash - rentPrice,
      rentedVehicles: [...rented, vehicleId],
    });
  };

  const handlePurchaseVehicle = async (vehicleId: VehicleId, price: number) => {
    if (profile.cash < price || profile.unlockedVehicles.includes(vehicleId)) return;
    const vehDef = getVehicleById(vehicleId);
    const rented = profile.rentedVehicles ?? [];
    if (vehDef.farmMachine && !rented.includes(vehicleId)) return;
    soundEngine.playCashReward();
    await persistProfilePatch({
      cash: profile.cash - price,
      unlockedVehicles: [...profile.unlockedVehicles, vehicleId],
      selectedVehicle: vehicleId,
    });
  };

  const handleCustomizeVehicle = async (
    vehicleId: VehicleId,
    nextCustom: VehicleCustomization,
    cost: number
  ) => {
    if (profile.cash < cost) return;
    const nextCustomMap = {
      ...(profile.vehicleCustomizations ?? {}),
      [vehicleId]: nextCustom,
    };
    await persistProfilePatch({
      cash: profile.cash - cost,
      vehicleCustomizations: nextCustomMap,
    });
  };

  const handleSelectWeapon = async (weaponId: WeaponId) => {
    await persistProfilePatch({ selectedWeapon: weaponId });
  };

  const handlePurchaseWeapon = async (weaponId: WeaponId, price: number) => {
    const owned = profile.unlockedWeapons ?? ['yumruk'];
    if (profile.cash < price || owned.includes(weaponId)) return;
    const wDef = getWeaponById(weaponId);
    const nextAmmo = { ...(profile.weaponAmmo ?? {}) };
    if (!wDef.isMelee) {
      nextAmmo[weaponId] = Math.min(999, (nextAmmo[weaponId] ?? 0) + wDef.magSize * 2);
    }
    await persistProfilePatch({
      cash: profile.cash - price,
      unlockedWeapons: [...owned, weaponId],
      selectedWeapon: weaponId,
      weaponAmmo: nextAmmo,
    });
  };

  const handleBuyAmmo = async (weaponId: WeaponId, cost: number, amount: number) => {
    if (profile.cash < cost) return;
    const nextAmmo = {
      ...(profile.weaponAmmo ?? {}),
      [weaponId]: Math.min(999, (profile.weaponAmmo?.[weaponId] ?? 0) + amount),
    };
    await persistProfilePatch({
      cash: profile.cash - cost,
      weaponAmmo: nextAmmo,
    });
  };

  const handleConsumeAmmo = (weaponId: WeaponId, amount: number) => {
    setProfile((prev) => {
      const nextAmmo = {
        ...(prev.weaponAmmo ?? {}),
        [weaponId]: Math.max(0, (prev.weaponAmmo?.[weaponId] ?? 0) - amount),
      };
      const updated = normalizePlayerProfile({ ...prev, weaponAmmo: nextAmmo }, user?.uid || prev.uid);
      if (!user) {
        saveCachedLocalProfile(updated);
      } else {
        if (ammoSaveTimerRef.current !== null) {
          window.clearTimeout(ammoSaveTimerRef.current);
        }
        ammoSaveTimerRef.current = window.setTimeout(() => {
          void updatePlayerProfile(user.uid, { weaponAmmo: updated.weaponAmmo }, updated);
        }, 1400);
      }
      return updated;
    });
  };

  const handleCycleWeapon = () => {
    const owned = profile.unlockedWeapons?.length ? profile.unlockedWeapons : (['yumruk'] as WeaponId[]);
    if (owned.length <= 1) return;
    const cur = profile.selectedWeapon ?? 'yumruk';
    const next = owned[(owned.indexOf(cur) + 1) % owned.length];
    soundEngine.playReload();
    void handleSelectWeapon(next);
  };

  const handleMissionReward = async (
    cashEarned: number,
    respectEarned: number,
    summary: string
  ) => {
    const nextCash = profile.cash + cashEarned;
    const nextRespect = profile.respect + respectEarned;
    const nextMissions = profile.completedMissions + 1;
    const nextRoomEarnings = roomEarnings + cashEarned;
    setRoomEarnings(nextRoomEarnings);

    const roleId = profile.selectedRole;
    const prevJob = profile.jobRanks?.[roleId] ?? { xp: 0, level: 1 };
    const nextXp = prevJob.xp + 60;
    const nextJobRanks = {
      ...(profile.jobRanks ?? {}),
      [roleId]: { xp: nextXp, level: Math.floor(nextXp / 120) + 1 },
    };

    await persistProfilePatch({
      cash: nextCash,
      respect: nextRespect,
      completedMissions: nextMissions,
      jobRanks: nextJobRanks,
    });

    if (activeRoom && user) {
      await updateRoomMemberState(activeRoom.roomId, user.uid, {
        earningsInRoom: nextRoomEarnings,
      });
      await postRoomEvent(
        activeRoom.roomId,
        user.uid,
        profile.displayName,
        summary,
        cashEarned
      );
    }
  };

  const handlePurchaseBasket = async (
    _storeId: 'a101' | 'bim',
    basket: BasketState,
    totalCost: number
  ) => {
    if (profile.cash < totalCost || totalCost <= 0) return;
    const nextInventory = { ...(profile.inventory ?? {}) };
    for (const [pid, qty] of Object.entries(basket)) {
      if ((qty || 0) > 0) {
        const key = pid as ProductId;
        nextInventory[key] = (nextInventory[key] || 0) + (qty || 0);
      }
    }
    await persistProfilePatch({
      cash: profile.cash - totalCost,
      inventory: nextInventory,
    });
  };

  const handleBuyDirectProduct = async (
    productId: ProductId,
    cost: number,
    respectGain: number
  ) => {
    if (profile.cash < cost) return;
    const nextInventory = { ...(profile.inventory ?? {}) };
    nextInventory[productId] = (nextInventory[productId] || 0) + 1;
    await persistProfilePatch({
      cash: profile.cash - cost,
      respect: profile.respect + respectGain,
      inventory: nextInventory,
    });
  };

  const handleCashierSalary = async (
    salary: number,
    customerName: string,
    storeName: string
  ) => {
    const nextCash = profile.cash + salary;
    const nextJobs = (profile.cashierJobsCompleted ?? 0) + 1;
    const nextRoomEarnings = roomEarnings + salary;
    setRoomEarnings(nextRoomEarnings);

    await persistProfilePatch({
      cash: nextCash,
      cashierJobsCompleted: nextJobs,
      respect: profile.respect + 6,
    });

    if (activeRoom && user) {
      await updateRoomMemberState(activeRoom.roomId, user.uid, {
        earningsInRoom: nextRoomEarnings,
      });
      await postRoomEvent(
        activeRoom.roomId,
        user.uid,
        profile.displayName,
        `${storeName} kasasında ${customerName} müşterisine işlem yaptı (+${salary} ₺)`,
        salary
      );
    }
  };

  const handleBarberService = async (cost: number, respectGain: number) => {
    if (profile.cash < cost) return;
    await persistProfilePatch({
      cash: profile.cash - cost,
      respect: profile.respect + respectGain,
    });
  };

  const handleSpendCash = async (amount: number, _reason: string) => {
    if (amount <= 0) return;
    await persistProfilePatch({
      cash: Math.max(0, profile.cash - amount),
    });
  };

  const handleConsumeItem = async (productId: ProductId) => {
    const currentQty = profile.inventory?.[productId] ?? 0;
    if (currentQty <= 0) return;

    const prod = getProductById(productId);
    if (prod.energyRestore > 0) {
      energyRef.current = Math.min(100, energyRef.current + prod.energyRestore);
      healthRef.current = Math.min(100, healthRef.current + Math.round(prod.energyRestore * 0.7));
    }

    const nextInventory = { ...(profile.inventory ?? {}) };
    if (currentQty <= 1) {
      delete nextInventory[productId];
    } else {
      nextInventory[productId] = currentQty - 1;
    }

    await persistProfilePatch({
      inventory: nextInventory,
      respect: profile.respect + (prod.energyRestore === 0 ? 4 : 1),
    });
  };

  const handleToggleRenderMode = () => {
    soundEngine.playClick();
    const nextMode: RenderMode = (profile.renderMode ?? '3d') === '3d' ? '2d' : '3d';
    void persistProfilePatch({ renderMode: nextMode });
  };

  const handleSyncLivePosition = (liveState: {
    x: number;
    y: number;
    z: number;
    angle: number;
    inVehicle: boolean;
    vehicleType: 'none' | AnyVehicleType;
    animState: AnimState;
    activeTaskTitle: string;
  }) => {
    if (!activeRoom || !user) return;
    void updateRoomMemberState(activeRoom.roomId, user.uid, liveState);
  };

  const handleSendChatMessage = (text: string) => {
    const clean = text.trim().slice(0, 120);
    if (clean.length < 2 || !activeRoom || !user) return;
    void postRoomEvent(activeRoom.roomId, user.uid, profile.displayName, clean, 0);
  };

  const handleExitFromCity = async () => {
    setIsPaused(false);
    setShowInventory(false);
    if (activeRoom && user) {
      await leaveGameRoom(activeRoom.roomId, user.uid);
      setActiveRoom(null);
      setRoomMembers([]);
      setRoomEvents([]);
      setRoomEarnings(0);
    }
    setScreen('menu');
  };

  const launchSoloDistrict = (districtChoice: DistrictId = 'merkez') => {
    soundEngine.playClick();
    setActiveRoom(null);
    setActiveDistrict(districtChoice);
    void persistProfilePatch({ lastDistrict: districtChoice });
    setIsPaused(false);
    setScreen('playing');
  };

  const renderScreen = () => {
    if (screen === 'loading') {
      return <LoadingScreen authReady={authReady} onFinish={() => setScreen('menu')} />;
    }

    if (screen === 'playing') {
      return (
        <div className="relative w-full h-screen overflow-hidden bg-[#0E1116]">
          <PlayableWorld
            profile={profile}
            district={activeRoom ? activeRoom.district : activeDistrict}
            roomId={activeRoom?.roomId ?? null}
            remoteMembers={roomMembers}
            isPaused={isPaused || showInventory}
            onPauseToggle={() => setIsPaused((p) => !p)}
            onMissionReward={(c, r, s) => void handleMissionReward(c, r, s)}
            onSelectRoleFromNpc={(r) => void handleSelectRole(r)}
            onPurchaseBasket={(storeId, basket, cost) =>
              void handlePurchaseBasket(storeId, basket, cost)
            }
            onBuyDirectProduct={(pid, cost, resp) =>
              void handleBuyDirectProduct(pid, cost, resp)
            }
            onCashierSalary={(sal, cust, store) => void handleCashierSalary(sal, cust, store)}
            onBarberService={(cost, resp) => void handleBarberService(cost, resp)}
            onRentVehicle={(vid, rentPrice) => void handleRentVehicle(vid, rentPrice)}
            onPurchaseVehicle={(vid, price) => void handlePurchaseVehicle(vid, price)}
            onCustomizeVehicle={(vid, next, cost) =>
              void handleCustomizeVehicle(vid, next, cost)
            }
            onSelectWeapon={(wid) => void handleSelectWeapon(wid)}
            onPurchaseWeapon={(wid, price) => void handlePurchaseWeapon(wid, price)}
            onBuyAmmo={(wid, cost, amt) => void handleBuyAmmo(wid, cost, amt)}
            onConsumeAmmo={handleConsumeAmmo}
            onSpendCash={(amount, reason) => void handleSpendCash(amount, reason)}
            onSyncLivePosition={handleSyncLivePosition}
            onHudUpdate={setHud}
            energyRef={energyRef}
            healthRef={healthRef}
          />
          <GameHUD
            profile={profile}
            room={activeRoom}
            members={roomMembers}
            events={roomEvents}
            hud={hud}
            isPaused={isPaused}
            onPauseToggle={() => setIsPaused((p) => !p)}
            onToggleRenderMode={handleToggleRenderMode}
            onCycleWeapon={handleCycleWeapon}
            onOpenInventory={() => setShowInventory(true)}
            onExitToMenu={() => void handleExitFromCity()}
          />
          {!isPaused && !showInventory && (
            <GameChat
              profile={profile}
              roomEvents={roomEvents}
              remoteMembers={roomMembers}
              playerPos={{ x: hud.playerX ?? 1120, y: hud.playerY ?? 1220 }}
              onSendRoomMessage={handleSendChatMessage}
            />
          )}
          {showInventory && (
            <InventoryModal
              inventory={profile.inventory ?? {}}
              energy={energyRef.current}
              onConsumeItem={(pid) => void handleConsumeItem(pid)}
              onClose={() => setShowInventory(false)}
            />
          )}
        </div>
      );
    }

    if (screen === 'rooms') {
      return (
        <RoomsBrowser
          profile={profile}
          isAuthenticated={Boolean(user)}
          authLoading={authLoading}
          authError={authError}
          onAnonymousLogin={handleAnonymousLogin}
          onBack={() => setScreen('menu')}
          onEnteredRoom={(room) => {
            setActiveRoom(room);
            setActiveDistrict(room.district);
            setRoomEarnings(0);
            setScreen('lobby');
          }}
        />
      );
    }

    if (screen === 'lobby' && activeRoom) {
      return (
        <RoomLobby
          room={activeRoom}
          members={roomMembers}
          profile={profile}
          onSelectRole={(roleId) => void handleSelectRole(roleId)}
          onLeaveRoom={async () => {
            if (user) {
              await leaveGameRoom(activeRoom.roomId, user.uid);
            }
            setActiveRoom(null);
            setRoomMembers([]);
            setRoomEvents([]);
            setScreen('rooms');
          }}
          onLaunchCity={() => {
            setIsPaused(false);
            setScreen('playing');
          }}
        />
      );
    }

    if (screen === 'characters') {
      return (
        <CharacterSelectScreen
          profile={profile}
          onSelectRole={(roleId) => void handleSelectRole(roleId)}
          onPlayNow={() => launchSoloDistrict('merkez')}
          onBack={() => setScreen('menu')}
        />
      );
    }

    if (screen === 'profile') {
      return (
        <ProfileGarageScreen
          profile={profile}
          isAuthenticated={Boolean(user)}
          onBack={() => setScreen('menu')}
          onSelectRole={(roleId) => void handleSelectRole(roleId)}
          onSelectVehicle={(vehicleId) => void handleSelectVehicle(vehicleId)}
          onRentVehicle={(vehicleId, rentPrice) =>
            void handleRentVehicle(vehicleId, rentPrice)
          }
          onPurchaseVehicle={(vehicleId, price) =>
            void handlePurchaseVehicle(vehicleId, price)
          }
          onOpenCharacterSelect={() => setScreen('characters')}
        />
      );
    }

    if (screen === 'settings') {
      return (
        <SettingsScreen
          profile={profile}
          isAuthenticated={Boolean(user)}
          onBack={() => setScreen('menu')}
          onSaveSettings={async (updates: {
            displayName: string;
            soundEnabled: boolean;
            touchSensitivity: number;
            cameraSensitivity: number;
            graphicsQuality: GraphicsQuality;
            renderMode: RenderMode;
            weatherMode: WeatherMode;
          }) => {
            await persistProfilePatch(updates);
          }}
          onSignOut={handleSignOut}
        />
      );
    }

    return (
      <MainMenu
        profile={profile}
        isAuthenticated={Boolean(user)}
        authLoading={authLoading}
        authError={authError}
        onAnonymousLogin={handleAnonymousLogin}
        onNavigate={(next) => {
          soundEngine.playClick();
          setScreen(next);
        }}
        onStartSolo={(districtOverride) => launchSoloDistrict(districtOverride ?? 'merkez')}
      />
    );
  };

  return (
    <>
      <LandscapeGuard />
      {renderScreen()}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameApp />
    </ErrorBoundary>
  );
}
