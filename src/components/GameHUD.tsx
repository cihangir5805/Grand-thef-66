import React, { useState } from 'react';
import {
  Backpack,
  Box,
  Clock,
  Crosshair,
  Heart,
  Layers,
  LogOut,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  Star,
  Users,
  X,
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

  return (
    <>
      {/* Top-Left Corner: Pause & 2D/3D Mode Switch (transparent up to 20%, above minimap) */}
      <div className="fixed top-2 left-2 sm:left-3 z-30 pt-safe flex items-center gap-1 pointer-events-auto">
        <button
          type="button"
          onClick={onPauseToggle}
          title="Duraklat (ESC / P)"
          aria-label="Duraklat"
          className="h-7 w-7 rounded-lg bg-black/20 hover:bg-black/40 active:scale-95 backdrop-blur-[2px] border border-white/10 text-slate-100 flex items-center justify-center transition-all shadow-sm"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleRenderMode}
          title="2D / 3D Mod Değiştir"
          aria-label="2D / 3D Değiştir"
          className="h-7 px-2 rounded-lg bg-black/20 hover:bg-black/40 active:scale-95 backdrop-blur-[2px] border border-white/10 text-[10px] font-bold text-[#E5A93C] flex items-center gap-1 transition-all shadow-sm whitespace-nowrap"
        >
          {currentMode === '3d' ? <Box className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
          <span>{currentMode === '3d' ? '3D' : '2D'}</span>
        </button>
      </div>

      {/* Subtle Mini Mission Badge beneath Minimap on Left (transparent up to 20%) */}
      {(hud.activeMission || hud.activeInteriorName) && (
        <aside
          aria-label="Görev Bilgisi"
          className="fixed top-[138px] sm:top-[148px] left-2 sm:left-3 z-20 pointer-events-auto max-w-[140px] sm:max-w-[180px] rounded-lg bg-black/20 backdrop-blur-[2px] border border-white/10 px-2 py-0.5 shadow-sm"
        >
          <div className="flex items-center gap-1 text-[9px] font-semibold text-slate-200 truncate">
            <MapPin className="w-2.5 h-2.5 text-[#E5A93C] shrink-0" />
            <span className="truncate">
              {hud.activeInteriorName
                ? hud.activeInteriorName
                : activeStep
                  ? activeStep.label
                  : hud.districtName}
            </span>
            {hud.activeMission && !hud.activeInteriorName && hud.missionTimeLeft > 0 && (
              <span className="font-mono-num text-[8px] text-amber-300 ml-auto shrink-0 flex items-center gap-0.5">
                <Clock className="w-2 h-2" />
                {formatTimer(hud.missionTimeLeft)}
              </span>
            )}
          </div>
        </aside>
      )}

      {/* Top-Right Corner: Ultra-Compact Glassmorphic Stats, Weapon Switching, 2D/3D & Pause (transparent up to 20%) */}
      <div className="fixed top-2 right-2 sm:right-3 z-30 pt-safe flex flex-col items-end gap-1 pointer-events-none">
        <div className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-white/10 bg-black/20 backdrop-blur-[2px] px-2 py-1 pointer-events-auto shadow-sm">
          {/* Money in Top-Right Corner */}
          <span className="font-mono-num text-[11px] sm:text-xs font-black text-[#E5A93C] whitespace-nowrap pr-0.5">
            {formatTurkishCash(profile.cash)}
          </span>

          {/* Micro Health Bar in Top-Right Corner */}
          <div
            className="flex items-center gap-1 rounded bg-rose-950/30 border border-rose-500/20 px-1.5 py-0.5"
            title={`Can: %${Math.round(hud.health)}`}
          >
            <Heart className="w-2.5 h-2.5 text-rose-400 shrink-0" />
            <div className="w-7 sm:w-10 h-1 rounded-full bg-black/50 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
              />
            </div>
            <span className="font-mono-num text-[8px] sm:text-[9px] font-bold text-rose-200">
              {Math.round(hud.health)}
            </span>
          </div>

          {/* Wanted Stars */}
          {hud.wantedLevel > 0 && (
            <div
              aria-label={`Aranma ${hud.wantedLevel} yıldız`}
              className="flex items-center gap-0.5 rounded bg-blue-950/40 border border-red-500/30 px-1 py-0.5 animate-pulse"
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

          {/* Weapon Switching in Top-Right Corner */}
          <button
            type="button"
            onClick={onCycleWeapon}
            title="Silah Değiştir (Q)"
            aria-label="Silah Değiştir"
            className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10px] font-bold text-slate-100 flex items-center gap-1 whitespace-nowrap border border-white/10 transition-transform"
          >
            <Crosshair className="w-2.5 h-2.5 text-amber-400 shrink-0" />
            <span className="truncate max-w-[56px] sm:max-w-none">{weaponDef.name.split(' ')[0]}</span>
            {!weaponDef.isMelee && (
              <span className="font-mono-num text-amber-300 text-[9px]">·{hud.weaponAmmo}</span>
            )}
          </button>

          {/* 2D / 3D Mode Switch in Top-Right Corner */}
          <button
            type="button"
            onClick={onToggleRenderMode}
            title="2D / 3D Mod Değiştir"
            aria-label="2D / 3D Değiştir"
            className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10px] font-bold text-[#E5A93C] flex items-center gap-0.5 whitespace-nowrap border border-white/10 transition-transform"
          >
            {currentMode === '3d' ? <Box className="w-2.5 h-2.5" /> : <Layers className="w-2.5 h-2.5" />}
            <span>{currentMode === '3d' ? '3D' : '2D'}</span>
          </button>

          {/* Inventory Bag */}
          <button
            type="button"
            onClick={onOpenInventory}
            aria-label="Çanta"
            className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10px] font-semibold text-slate-100 flex items-center gap-0.5 border border-white/10 transition-transform"
          >
            <Backpack className="w-2.5 h-2.5 text-amber-400" />
            <span className="font-mono-num text-[9px]">{inventoryTotal}</span>
          </button>

          {/* Online Room Crew (if room active) */}
          {room && (
            <button
              type="button"
              onClick={() => setShowCrewDrawer(true)}
              className="h-7 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10px] font-medium text-slate-200 flex items-center gap-0.5 whitespace-nowrap border border-white/10"
            >
              <Users className="w-2.5 h-2.5 text-[#E5A93C]" />
              <span className="font-mono-num text-[9px]">{members.length}/10</span>
            </button>
          )}

          {/* Pause Button in Top-Right Corner */}
          <button
            type="button"
            onClick={onPauseToggle}
            aria-label="Duraklat"
            className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-slate-100 flex items-center justify-center border border-white/10 transition-transform"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact Vehicle Speedometer (under top-right stats, transparent up to 20%) */}
        {hud.inVehicle && !hud.activeInteriorName && (
          <aside
            aria-label="Araç Bilgisi"
            className="pointer-events-none max-w-[150px] sm:max-w-[170px] rounded-xl border border-white/10 bg-black/20 backdrop-blur-[2px] px-2 py-1 shadow-sm"
          >
            <div className="flex items-baseline justify-between gap-1.5">
              <div className="flex items-baseline gap-1 min-w-0">
                <span className="font-mono-num text-sm sm:text-base font-black leading-none text-[#E5A93C]">
                  {hud.speedKmh}
                </span>
                <span className="text-[8px] font-bold text-slate-300 uppercase">km/h</span>
              </div>
              {hud.vehiclePower && (
                <span className="rounded bg-white/10 px-1 py-0.5 font-mono-num text-[8px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                  {hud.vehiclePower}
                </span>
              )}
            </div>
            <div className="text-[9px] font-bold text-white leading-tight truncate">
              {hud.vehicleName}
            </div>
            <div className="mt-0.5 flex items-center gap-1">
              <div className="flex-1 h-1 rounded-full bg-black/50 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.vehicleHealth > 60
                      ? 'bg-emerald-400'
                      : hud.vehicleHealth > 30
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, hud.vehicleHealth))}%` }}
                />
              </div>
              <span className="font-mono-num text-[8px] text-slate-300 shrink-0">
                {hud.isAircraft
                  ? `${hud.altitudeM}m`
                  : `%${Math.round(hud.vehicleHealth)}`}
              </span>
            </div>
          </aside>
        )}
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
