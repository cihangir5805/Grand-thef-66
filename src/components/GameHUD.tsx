import React, { useState } from 'react';
import {
  Backpack,
  Box,
  Clock,
  CloudRain,
  Crosshair,
  Heart,
  Layers,
  LogOut,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  Star,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { formatTurkishCash, getRoleById, getWeaponById } from '../data/gameCatalog';
import type { PlayableHudSnapshot } from './PlayableWorld';
import type { GameRoom, PlayerProfile, RoomEvent, RoomMember } from '../types/game';

interface GameHUDProps {
  profile: PlayerProfile;
  room: GameRoom | null;
  members: RoomMember[];
  events: RoomEvent[];
  hud: PlayableHudSnapshot;
  isPaused: boolean;
  onPauseToggle: () => void;
  onToggleRenderMode: () => void;
  onCycleWeapon?: () => void;
  onOpenInventory: () => void;
  onExitToMenu: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  profile,
  room,
  members,
  events,
  hud,
  isPaused,
  onPauseToggle,
  onToggleRenderMode,
  onCycleWeapon,
  onOpenInventory,
  onExitToMenu,
}) => {
  const [showCrewDrawer, setShowCrewDrawer] = useState(false);
  const roleDef = getRoleById(profile.selectedRole);
  const activeStep = hud.activeMission?.steps[hud.stepIndex] ?? null;
  const currentMode = profile.renderMode ?? '3d';
  const weaponDef = getWeaponById(hud.selectedWeapon ?? profile.selectedWeapon);
  const inventoryTotal = Object.values(profile.inventory ?? {}).reduce(
    (s, n) => s + (n || 0),
    0
  );

  const hourInt = Math.floor(hud.timeOfDay);
  const minInt = Math.floor((hud.timeOfDay - hourInt) * 60);
  const clockLabel = `${hourInt < 10 ? '0' : ''}${hourInt}:${minInt < 10 ? '0' : ''}${minInt}`;
  const weatherLabel =
    hud.weather === 'yagmurlu' ? 'Yağmurlu' : hud.weather === 'sisli' ? 'Sisli' : 'Açık';

  return (
    <>
      {/* Top GTA-Style Landscape HUD Bar (no backdrop-blur over WebGL) */}
      <header className="fixed top-0 left-0 right-0 z-30 pt-safe px-2 sm:px-4 pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 bg-[#0E1116]/94 border border-white/15 rounded-2xl px-2.5 sm:px-3.5 py-1.5 pointer-events-auto shadow-lg">
          {/* Left: Cash, Health Bar, Stamina, Wanted Stars */}
          <div className="min-w-0 flex items-center gap-2 sm:gap-3">
            <div className="font-mono-num text-xs sm:text-sm font-bold text-[#E5A93C] whitespace-nowrap">
              {formatTurkishCash(profile.cash)}
            </div>

            {/* Player Health Bar */}
            <div className="flex items-center gap-1 rounded-lg bg-rose-950/70 border border-rose-500/35 px-1.5 py-0.5">
              <Heart className="w-3 h-3 text-rose-400 shrink-0" />
              <div className="w-10 sm:w-14 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] font-bold text-rose-200 hidden sm:inline">
                {Math.round(hud.health)}
              </span>
            </div>

            {/* Stamina / Energy */}
            <div className="hidden sm:flex items-center gap-1 rounded-lg bg-emerald-950/70 border border-emerald-500/30 px-1.5 py-0.5">
              <Zap className="w-3 h-3 text-emerald-400 shrink-0" />
              <div className="w-10 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, hud.stamina))}%` }}
                />
              </div>
            </div>

            {/* 5-Star Police Wanted Meter */}
            {hud.wantedLevel > 0 && (
              <div
                aria-label={`Aranma ${hud.wantedLevel} yıldız`}
                className="flex items-center gap-0.5 rounded-lg bg-blue-950/80 border border-red-500/50 px-1.5 py-0.5 animate-pulse"
              >
                {[1, 2, 3, 4, 5].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className={`w-3 h-3 ${
                      starIdx <= hud.wantedLevel
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Center: Mission Objective + Timer + Vehicle Telemetry + Time/Weather */}
          <div className="min-w-0 flex-1 text-center px-1">
            <div className="text-[11px] sm:text-xs font-semibold text-slate-100 truncate flex items-center justify-center gap-1.5">
              <span className="truncate">
                {hud.activeInteriorName
                  ? hud.activeInteriorName
                  : activeStep
                    ? activeStep.label
                    : 'Serbest Dolaşım'}
              </span>
              {hud.activeMission && !hud.activeInteriorName && (
                <span
                  className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/50 shrink-0 flex items-center gap-0.5 ${
                    hud.missionTimeLeft > 0 ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  <Clock className="w-2.5 h-2.5" />
                  {hud.missionTimeLeft > 0 ? formatTimer(hud.missionTimeLeft) : 'Ek Süre'}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-400 truncate flex items-center justify-center gap-1.5">
              <span>
                {hud.isAircraft
                  ? `${hud.altitudeM}m · Takım ${hud.gearDown ? 'Açık' : 'Kapalı'}`
                  : hud.inVehicle
                    ? `${hud.districtName}`
                    : `${roleDef.characterName} (${roleDef.profession}) · ${hud.districtName}`}
              </span>
              <span className="hidden md:inline-flex items-center gap-1 text-slate-300">
                · {hud.weather === 'yagmurlu' ? <CloudRain className="w-3 h-3 text-sky-400" /> : <Sun className="w-3 h-3 text-amber-300" />}
                {clockLabel} {weatherLabel}
              </span>
            </div>
          </div>

          {/* Right: Active Weapon, Quick 2D/3D Toggle, Backpack, Crew & Pause */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onCycleWeapon}
              title="Silah Değiştir (Q)"
              className="min-h-[36px] px-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-slate-100 hidden sm:flex items-center gap-1 whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span>{weaponDef.name.split(' ')[0]}</span>
              {!weaponDef.isMelee && (
                <span className="font-mono-num text-amber-300">· {hud.weaponAmmo}</span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleRenderMode}
              title="2D / 3D Mod Değiştir"
              className="min-h-[36px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#E5A93C] flex items-center gap-1 whitespace-nowrap"
            >
              {currentMode === '3d' ? (
                <>
                  <Box className="w-3.5 h-3.5" />
                  <span>3D</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5" />
                  <span>2D</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              aria-label="Çanta"
              className="min-h-[36px] px-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-100 flex items-center gap-1"
            >
              <Backpack className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num">{inventoryTotal}</span>
            </button>

            {room && (
              <button
                type="button"
                onClick={() => setShowCrewDrawer(true)}
                className="min-h-[36px] px-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-slate-200 flex items-center gap-1 whitespace-nowrap"
              >
                <Users className="w-4 h-4 text-[#E5A93C]" />
                <span className="font-mono-num">{members.length}/10</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPauseToggle}
              aria-label="Duraklat"
              className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 flex items-center justify-center"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact Upper-Right Vehicle Name, Power & km/h Speedometer (never obscures screen) */}
      {hud.inVehicle && !hud.activeInteriorName && (
        <aside
          aria-label="Araç Bilgisi"
          className="fixed top-14 right-3 sm:right-4 z-20 pointer-events-none max-w-[196px] sm:max-w-[224px] rounded-xl border border-white/15 bg-[#0E1116]/86 px-2.5 py-1.5 shadow-lg"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1 min-w-0">
              <span className="font-mono-num text-lg sm:text-xl font-black leading-none text-[#E5A93C]">
                {hud.speedKmh}
              </span>
              <span className="text-[10px] font-bold text-slate-300 uppercase">km/h</span>
            </div>
            {hud.vehiclePower && (
              <span className="rounded bg-white/10 border border-white/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                {hud.vehiclePower}
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] font-bold text-white leading-tight truncate">
            {hud.vehicleName}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  hud.vehicleHealth > 60
                    ? 'bg-emerald-400'
                    : hud.vehicleHealth > 30
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, hud.vehicleHealth))}%` }}
              />
            </div>
            <span className="font-mono-num text-[9px] text-slate-400 shrink-0">
              {hud.isAircraft ? `${hud.altitudeM} m` : `%${Math.round(hud.vehicleHealth)}`}
            </span>
          </div>
        </aside>
      )}

      {/* Live 10-Player Room Crew & Events Drawer */}
      {showCrewDrawer && room && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[82vh] bg-[#171C26] border border-white/10 rounded-3xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-white">{room.name}</h3>
                <p className="text-xs text-slate-400">
                  Oda Kodu: <span className="font-mono-num text-[#E5A93C]">{room.roomCode}</span> ·{' '}
                  {members.length}/10 Oyuncu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCrewDrawer(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 flex items-center justify-center text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2">Odadaki Oyuncular</h4>
                <div className="space-y-2">
                  {members.map((m) => {
                    const r = getRoleById(m.role);
                    return (
                      <div
                        key={m.uid}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#1E2533] border border-white/5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {m.displayName}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            <span style={{ color: r.accentHex }}>{r.characterName} · {r.profession}</span>
                            <span className="mx-1.5">·</span>
                            <span>{m.activeTaskTitle}</span>
                          </div>
                        </div>
                        <div className="font-mono-num text-xs font-semibold text-[#E5A93C] shrink-0">
                          {formatTurkishCash(m.earningsInRoom)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Oda Hareketleri
                </h4>
                {events.length === 0 ? (
                  <p className="text-xs text-slate-500">Henüz olay kaydı yok.</p>
                ) : (
                  <div className="space-y-1.5">
                    {events.map((ev) => (
                      <div
                        key={ev.eventId}
                        className="text-xs text-slate-300 py-1.5 border-b border-white/5 last:border-0"
                      >
                        <span className="font-semibold text-white">{ev.authorName}</span>{' '}
                        <span>{ev.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pause & Mode Switch Modal */}
      {isPaused && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="text-center space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Oyun Duraklatıldı
              </h2>
              <p className="text-xs text-slate-400">
                GRAND THEF MEHMET TEZ · {roleDef.characterName} ({roleDef.profession})
              </p>
            </div>

            {hud.activeMission && (
              <div className="p-3.5 rounded-2xl bg-[#1E2533] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#E5A93C] font-semibold">
                  <span>
                    {hud.activeMission.difficulty} Görev · {roleDef.profession}
                  </span>
                  <span className="font-mono-num">
                    +
                    {formatTurkishCash(
                      Math.round(hud.activeMission.cashReward * roleDef.rewardMultiplier)
                    )}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">{hud.activeMission.title}</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {hud.activeMission.briefing}
                </p>
                {activeStep && (
                  <div className="pt-1 flex items-center gap-1.5 text-xs text-amber-200">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Hedef: {activeStep.locationName}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleRenderMode}
              className="w-full min-h-[44px] rounded-xl bg-[#1E2533] border border-[#E5A93C]/40 text-amber-200 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#252E3F]"
            >
              {currentMode === '3d' ? (
                <>
                  <Layers className="w-4 h-4 text-[#E5A93C]" />
                  <span>2D İzometrik Moda Geç (Kaldığın Yerden)</span>
                </>
              ) : (
                <>
                  <Box className="w-4 h-4 text-[#E5A93C]" />
                  <span>3D Üçüncü Şahıs Moduna Geç (Kaldığın Yerden)</span>
                </>
              )}
            </button>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onPauseToggle}
                className="w-full min-h-[46px] rounded-xl bg-[#E5A93C] text-[#0E1116] font-bold text-sm hover:bg-[#f0b954] transition-colors flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" />
                Oyuna Devam Et
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full min-h-[44px] rounded-xl bg-white/5 hover:bg-red-500/15 border border-white/10 hover:border-red-500/35 text-slate-200 hover:text-red-300 font-semibold text-sm transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                {room ? 'Odadan ve Şehirden Çık' : 'Ana Menüye Dön'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
