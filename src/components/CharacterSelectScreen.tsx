import React from 'react';
import { ArrowLeft, Briefcase, Check, Clock, MapPin, Play, Sparkles } from 'lucide-react';
import { ROLE_MISSIONS, ROLES, formatTurkishCash, getJobLevelInfo } from '../data/gameCatalog';
import type { PlayerProfile, RoleId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface CharacterSelectScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onSelectRole: (roleId: RoleId) => void;
  onPlayNow: () => void;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  profile,
  onBack,
  onSelectRole,
  onPlayNow,
}) => {
  const activeRole = ROLES.find((r) => r.id === profile.selectedRole) ?? ROLES[0];
  const activeMission =
    ROLE_MISSIONS.find((m) => m.role === activeRole.id) ?? ROLE_MISSIONS[0];

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#0E1116]/95 border-b border-white/10 pt-safe">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200"
            aria-label="Geri Dön"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-2xl font-bold tracking-wide text-white truncate">
            Karakter ve Meslek Seçimi
          </h1>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onPlayNow();
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Bu Karakterle Başla</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 pb-safe">
        {/* Left: Character Roster Grid */}
        <section className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
          {ROLES.map((role) => {
            const selected = profile.selectedRole === role.id;
            const rankInfo = getJobLevelInfo(profile.jobRanks?.[role.id]?.xp ?? 0);
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectRole(role.id);
                }}
                className={`text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                  selected
                    ? 'bg-[#1E2533] border-[#E5A93C] shadow-lg shadow-[#E5A93C]/10'
                    : 'bg-[#171C26] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={role.portraitUrl}
                    alt={role.characterName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/15"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold text-white truncate">
                      {role.characterName}
                    </div>
                    <div
                      className="text-xs font-bold truncate"
                      style={{ color: role.accentHex }}
                    >
                      {role.profession}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                      {role.workplace}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                  {role.description}
                </p>

                <div className="flex items-center justify-between text-[11px] font-semibold pt-2 border-t border-white/5">
                  <span className="text-amber-300">
                    Sv.{rankInfo.level} {rankInfo.label}
                  </span>
                  <span className={selected ? 'text-[#E5A93C]' : 'text-slate-400 flex items-center gap-1'}>
                    {selected ? (
                      <>
                        Seçili <Check className="w-3.5 h-3.5 inline text-[#E5A93C]" />
                      </>
                    ) : (
                      role.bonusLabel
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Right: Selected Profession & Mission Details */}
        <aside className="lg:col-span-4 bg-[#171C26] border border-white/10 rounded-3xl p-5 flex flex-col justify-between gap-5 h-fit sticky top-20">
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <img
                src={activeRole.portraitUrl}
                alt={activeRole.characterName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#E5A93C]/60"
              />
              <div>
                <div className="text-xs text-slate-400">
                  {activeRole.workplace} · {activeRole.bonusLabel}
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {activeRole.characterName}
                </h2>
                <div className="text-xs font-bold" style={{ color: activeRole.accentHex }}>
                  {activeRole.profession}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>Meslek Faaliyetleri</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeRole.workActivities.map((act) => (
                  <span
                    key={act}
                    className="rounded-lg bg-[#0E1116] border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                  >
                    {act}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0E1116] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#E5A93C] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Özel Meslek Görevi
                </span>
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                  {activeMission.difficulty}
                </span>
              </div>
              <div className="text-sm font-bold text-white">{activeMission.title}</div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeMission.briefing}</p>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                <span className="text-emerald-400 font-mono font-bold">
                  +{formatTurkishCash(Math.round(activeMission.cashReward * activeRole.rewardMultiplier))}
                </span>
                {activeMission.timeLimitSec && (
                  <span className="text-amber-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {activeMission.timeLimitSec} sn
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onPlayNow();
            }}
            className="w-full min-h-[48px] rounded-2xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Şehirde Göreve Başla</span>
          </button>
        </aside>
      </main>
    </div>
  );
};
