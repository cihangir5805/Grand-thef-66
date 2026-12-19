import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  MapPin,
  Play,
  Users,
} from 'lucide-react';
import {
  DISTRICTS,
  ROLES,
  formatTurkishCash,
  getRoleById,
} from '../data/gameCatalog';
import {
  updateRoomMemberState,
  updateRoomStatus,
} from '../services/firebaseService';
import type {
  GameRoom,
  PlayerProfile,
  RoleId,
  RoomMember,
} from '../types/game';

interface RoomLobbyProps {
  room: GameRoom;
  members: RoomMember[];
  profile: PlayerProfile;
  onSelectRole: (roleId: RoleId) => void;
  onLeaveRoom: () => Promise<void>;
  onLaunchCity: () => void;
}

export const RoomLobby: React.FC<RoomLobbyProps> = ({
  room,
  members,
  profile,
  onSelectRole,
  onLeaveRoom,
  onLaunchCity,
}) => {
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const districtInfo =
    DISTRICTS.find((d) => d.id === room.district) ?? DISTRICTS[0];
  const isHost = room.hostUid === profile.uid;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored safely
    }
  };

  const handleRoleSwitch = async (roleId: RoleId) => {
    const takenBy = members.find((m) => m.role === roleId && m.uid !== profile.uid);
    if (takenBy) {
      alert(`Bu karakter (${getRoleById(roleId).characterName}) bu odada ${takenBy.displayName} tarafından seçilmiş! Lütfen boş olan başka bir karakter seçin.`);
      return;
    }
    onSelectRole(roleId);
    await updateRoomMemberState(room.roomId, profile.uid, { role: roleId });
  };

  const handleLaunch = async () => {
    if (isHost && room.status === 'open') {
      await updateRoomStatus(room.roomId, 'in_progress');
    }
    onLaunchCity();
  };

  const handleLeave = async () => {
    setLeaving(true);
    await onLeaveRoom();
  };

  const emptySlotsCount = Math.max(0, 10 - members.length);

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#0E1116]/90 backdrop-blur-md border-b border-white/10 pt-safe">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={leaving}
            onClick={() => void handleLeave()}
            className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-red-500/15 text-slate-200 hover:text-red-300 text-xs sm:text-sm font-medium flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ayrıl</span>
          </button>

          <div className="text-center min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
              {room.name}
            </h1>
            <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <MapPin className="w-3 h-3 text-[#E5A93C]" />
              <span>{districtInfo.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{members.length}/10 Oyuncu</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="min-h-[42px] px-3 rounded-xl bg-[#171C26] border border-[#E5A93C]/40 text-xs font-mono-num font-bold text-[#E5A93C] flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{room.roomCode}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 pb-28 lg:pb-8">
        {/* Left: 10-Slot Crew Grid */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#E5A93C]" />
              Oda Ekibi ({members.length} / 10)
            </h2>
            <span className="text-xs text-slate-400">
              {room.status === 'in_progress' ? 'Şehir Oturumu Açık' : 'Lobi Bekleniyor'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {members.map((m) => {
              const r = getRoleById(m.role);
              const isMe = m.uid === profile.uid;
              return (
                <div
                  key={m.uid}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    isMe
                      ? 'bg-[#1E2533] border-[#E5A93C]/60'
                      : 'bg-[#171C26] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={r.portraitUrl}
                      alt={r.characterName}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {m.displayName} {m.uid === room.hostUid ? '· Kurucu' : ''}
                      </div>
                      <div className="text-xs truncate" style={{ color: r.accentHex }}>
                        {r.characterName} · {r.profession}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num text-xs text-slate-300 shrink-0">
                    {formatTurkishCash(m.earningsInRoom)}
                  </div>
                </div>
              );
            })}

            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
              <div
                key={`empty_${idx}`}
                className="p-3.5 rounded-2xl border border-dashed border-white/10 bg-[#171C26]/40 flex items-center justify-center text-xs text-slate-500 min-h-[70px]"
              >
                Boş Oyuncu Yuvası (Kod: {room.roomCode})
              </div>
            ))}
          </div>
        </section>

        {/* Right: Role Selector & Launch */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">
              Karakter Seçimi (Oda İçi Benzersiz)
            </h2>
            <span className="text-[11px] text-[#E5A93C]">Her karakter odada 1 kez seçilebilir</span>
          </div>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {ROLES.map((r) => {
              const selected = profile.selectedRole === r.id;
              const takenBy = members.find((m) => m.role === r.id && m.uid !== profile.uid);
              const isTaken = !!takenBy;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => void handleRoleSwitch(r.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                    selected
                      ? 'bg-[#1E2533] border-[#E5A93C]'
                      : isTaken
                      ? 'bg-[#171C26]/60 border-white/5 opacity-60'
                      : 'bg-[#171C26] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <img
                      src={r.portraitUrl}
                      alt={r.characterName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{r.characterName}</span>
                        <span className="text-xs font-normal text-slate-400">· {r.profession}</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {r.workplace}
                        {isTaken && (
                          <span className="ml-2 text-red-400 font-bold">
                            (Alındı: {takenBy.displayName})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {selected && <Check className="w-4 h-4 text-[#E5A93C] shrink-0" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void handleLaunch()}
            className="hidden lg:flex w-full min-h-[54px] rounded-2xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-base items-center justify-center gap-2 shadow-lg shadow-[#E5A93C]/20 transition-colors"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Kasabaya İn ve Oyna</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={() => void updateRoomStatus(room.roomId, 'closed')}
              className="w-full min-h-[42px] rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs font-bold text-red-300"
            >
              Odayı Kapat (Tüm Üyeleri Çıkar)
            </button>
          )}
        </section>
      </main>

      {/* Mobile Sticky Launch CTA */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 pb-safe bg-gradient-to-t from-[#0E1116] via-[#0E1116] to-transparent">
        <button
          type="button"
          onClick={() => void handleLaunch()}
          className="w-full min-h-[52px] rounded-2xl bg-[#E5A93C] text-[#0E1116] font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#E5A93C]/20 active:scale-[0.98] transition-transform"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>Kasabaya İn ve Oyna</span>
        </button>
      </div>
    </div>
  );
};
