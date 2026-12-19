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
      {/* Ultra-Compact Transparent Floating HUD (leaves screen wide open on phones) */}
      <div className="fixed top-2 left-[100px] sm:left-[122px] right-2 sm:right-3 z-30 pt-safe flex items-start justify-between gap-2 pointer-events-none">
        {/* Top-Center-Left: Slim Translucent Mission Pill */}
        <div className="min-w-0 max-w-[42vw] sm:max-w-[340px] rounded-xl border border-white/15 bg-[#0E1116]/55 px-2.5 py-1 pointer-events-auto shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-slate-100 truncate">
            <span className="truncate">
              {hud.activeInteriorName
                ? hud.activeInteriorName
                : activeStep
                  ? activeStep.label
                  : hud.districtName}
            </span>
            {hud.activeMission && !hud.activeInteriorName && (
              <span
                className={`font-mono-num text-[9px] sm:text-[10px] px-1 py-0.5 rounded bg-black/40 shrink-0 flex items-center gap-0.5 ${
                  hud.missionTimeLeft > 0 ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                <Clock className="w-2.5 h-2.5" />
                {hud.missionTimeLeft > 0 ? formatTimer(hud.missionTimeLeft) : 'Ek'}
              </span>
            )}
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-[9px] text-slate-300 truncate">
            <span>
              {hud.isAircraft
                ? `${hud.altitudeM}m · Takım ${hud.gearDown ? 'Açık' : 'Kapalı'}`
                : `${roleDef.characterName} · ${hud.districtName}`}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              {hud.weather === 'yagmurlu' ? <CloudRain className="w-2.5 h-2.5 text-sky-400" /> : <Sun className="w-2.5 h-2.5 text-amber-300" />}
              {clockLabel} {weatherLabel}
            </span>
          </div>
        </div>

        {/* Top-Right: Slim Transparent Stats + Action Icons */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-white/15 bg-[#0E1116]/58 px-2 py-1 pointer-events-auto shadow-sm">
            <span className="font-mono-num text-[11px] sm:text-xs font-bold text-[#E5A93C] whitespace-nowrap pr-0.5">
              {formatTurkishCash(profile.cash)}
            </span>

            {/* Micro Health Bar */}
            <div className="flex items-center gap-1 rounded bg-rose-950/55 border border-rose-500/30 px-1 py-0.5">
              <Heart className="w-2.5 h-2.5 text-rose-400 shrink-0" />
              <div className="w-7 sm:w-11 h-1 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
                />
              </div>
            </div>

            {/* Micro Stamina Bar */}
            <div className="hidden sm:flex items-center gap-1 rounded bg-emerald-950/55 border border-emerald-500/25 px-1 py-0.5">
              <Zap className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
              <div className="w-8 h-1 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, hud.stamina))}%` }}
                />
              </div>
            </div>

            {/* Wanted Stars */}
            {hud.wantedLevel > 0 && (
              <div
                aria-label={`Aranma ${hud.wantedLevel} yıldız`}
                className="flex items-center gap-0.5 rounded bg-blue-950/75 border border-red-500/50 px-1 py-0.5 animate-pulse"
              >
                {[1, 2, 3, 4, 5].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className={`w-2.5 h-2.5 ${
                      starIdx <= hud.wantedLevel
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onCycleWeapon}
              title="Silah Değiştir (Q)"
              className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-100 hidden md:flex items-center gap-1 whitespace-nowrap"
            >
              <Crosshair className="w-3 h-3 text-amber-400" />
              <span>{weaponDef.name.split(' ')[0]}</span>
              {!weaponDef.isMelee && (
                <span className="font-mono-num text-amber-300">·{hud.weaponAmmo}</span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleRenderMode}
              title="2D / 3D Mod Değiştir"
              className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-[#E5A93C] flex items-center gap-0.5 whitespace-nowrap"
            >
              {currentMode === '3d' ? <Box className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
              <span>{currentMode === '3d' ? '3D' : '2D'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              aria-label="Çanta"
              className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-100 flex items-center gap-0.5"
            >
              <Backpack className="w-3 h-3 text-amber-400" />
              <span className="font-mono-num">{inventoryTotal}</span>
            </button>

            {room && (
              <button
                type="button"
                onClick={() => setShowCrewDrawer(true)}
                className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-medium text-slate-200 flex items-center gap-0.5 whitespace-nowrap"
              >
                <Users className="w-3 h-3 text-[#E5A93C]" />
                <span className="font-mono-num">{members.length}/10</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPauseToggle}
              aria-label="Duraklat"
              className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 flex items-center justify-center"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Compact Upper-Right Vehicle Name, Power & km/h Speedometer (transparent) */}
          {hud.inVehicle && !hud.activeInteriorName && (
            <aside
              aria-label="Araç Bilgisi"
              className="pointer-events-none max-w-[180px] sm:max-w-[210px] rounded-xl border border-white/15 bg-[#0E1116]/60 px-2.5 py-1 shadow-sm"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="font-mono-num text-base sm:text-lg font-black leading-none text-[#E5A93C]">
                    {hud.speedKmh}
                  </span>
                  <span className="text-[9px] font-bold text-slate-300 uppercase">km/h</span>
                </div>
                {hud.vehiclePower && (
                  <span className="rounded bg-white/10 px-1 py-0.5 font-mono-num text-[9px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                    {hud.vehiclePower}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[10px] font-bold text-white leading-tight truncate">
                {hud.vehicleName}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <div className="flex-1 h-1 rounded-full bg-slate-800/80 overflow-hidden">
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
                <span className="font-mono-num text-[9px] text-slate-300 shrink-0">
                  {hud.isAircraft
                    ? `${hud.altitudeM}m · ${hud.gearDown ? 'Açık' : 'Kapalı'}`
                    : `%${Math.round(hud.vehicleHealth)}`}
                </span>
              </div>
            </aside>
          )}
        </div>
      </div>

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
                GRAND THEFT 66 · {roleDef.characterName} ({roleDef.profession})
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
