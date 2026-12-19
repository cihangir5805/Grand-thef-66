import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { DISTRICTS } from '../data/gameCatalog';
import {
  createGameRoom,
  fetchHostActiveRooms,
  joinGameRoom,
  joinRoomByCode,
} from '../services/firebaseService';
import type { DistrictId, GameRoom, PlayerProfile } from '../types/game';

interface RoomsBrowserProps {
  profile: PlayerProfile;
  isAuthenticated: boolean;
  authLoading?: boolean;
  authError?: string | null;
  onAnonymousLogin: (nickname: string) => Promise<void> | void;
  onBack: () => void;
  onEnteredRoom: (room: GameRoom) => void;
}

export const RoomsBrowser: React.FC<RoomsBrowserProps> = ({
  profile,
  isAuthenticated,
  authLoading = false,
  authError = null,
  onAnonymousLogin,
  onBack,
  onEnteredRoom,
}) => {
  const [myRooms, setMyRooms] = useState<GameRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [nicknameInput, setNicknameInput] = useState(profile.displayName || 'Kasaba Üyesi');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState(`${profile.displayName} Özel Odası`);
  const [newDistrict, setNewDistrict] = useState<DistrictId>('merkez');

  const loadMyRooms = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchHostActiveRooms(profile.uid);
      setMyRooms(list);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Odalar kontrol edilirken hata oluştu.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMyRooms();
  }, [isAuthenticated, profile.uid]);

  const handleAnonymousJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nicknameInput.trim().length < 2) return;
    setErrorMsg(null);
    await onAnonymousLogin(nicknameInput.trim());
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const room = await createGameRoom(profile, newRoomName, newDistrict);
      onEnteredRoom(room);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Özel oda oluşturulamadı.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinOwnRoom = async (roomId: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const room = await joinGameRoom(roomId, profile);
      onEnteredRoom(room);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Odaya katılınamadı.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const room = await joinRoomByCode(roomCodeInput, profile);
      onEnteredRoom(room);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Oda kodu ile katılınamadı.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async (room: GameRoom) => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopiedId(room.roomId);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#0E1116]/90 backdrop-blur-md border-b border-white/10 pt-safe">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200"
            aria-label="Geri Dön"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-2xl font-bold tracking-wide text-white truncate">
            ONLINE Özel Odalar (10 Kişilik)
          </h1>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => void loadMyRooms()}
              disabled={loading}
              aria-label="Yenile"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          ) : (
            <div className="w-11" />
          )}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6 pb-safe">
        {!isAuthenticated ? (
          <form
            onSubmit={(e) => void handleAnonymousJoin(e)}
            className="bg-[#171C26] border border-white/10 rounded-3xl p-7 text-center space-y-4 max-w-lg mx-auto my-8"
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 flex items-center justify-center text-[#E5A93C]">
              <UserPlus className="w-7 h-7" />
            </div>
            <h2 className="font-display text-3xl font-bold text-white">
              Online Bağlantı — Rumuzunu Gir
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Google hesabı veya şifre gerekmez. Sadece kasabada görünecek adını yaz, özel oda oluştur ya da arkadaşının oda koduyla katıl.
            </p>
            {(authError || errorMsg) && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200 text-left">
                {authError || errorMsg}
              </div>
            )}
            <input
              type="text"
              minLength={2}
              maxLength={32}
              required
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              placeholder="Oyuncu Rumuzu (Örn. MehmetTez)"
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#0E1116] border border-white/15 text-sm text-white text-center font-semibold focus:outline-none focus:border-[#E5A93C]"
            />
            <button
              type="submit"
              disabled={authLoading || nicknameInput.trim().length < 2}
              className="w-full min-h-[48px] rounded-xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <span>{authLoading ? 'Bağlanıyor...' : 'Çevrimiçi Bağlan'}</span>
            </button>
          </form>
        ) : (
          <>
            {(errorMsg || authError) && (
              <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-xs sm:text-sm text-red-200">
                {errorMsg || authError}
              </div>
            )}

            {/* Privacy Notice */}
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs sm:text-sm text-sky-200">
              <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
              <span>
                Tüm odalar özeldir. Herkese açık oda listesi yayınlanmaz; yalnızca <strong>6 haneli oda kodunu</strong> paylaştığın arkadaşların odana katılabilir.
              </span>
            </div>

            {/* Join by Exact Code + Create Private Room */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <form
                onSubmit={(e) => void handleJoinByCode(e)}
                className="md:col-span-7 bg-[#171C26] border border-white/10 rounded-2xl p-4 flex items-center gap-3"
              >
                <KeyRound className="w-5 h-5 text-[#E5A93C] shrink-0" />
                <input
                  type="text"
                  maxLength={10}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="Arkadaşının Oda Kodu (Örn. A7K9P2)"
                  className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none font-mono-num uppercase"
                />
                <button
                  type="submit"
                  disabled={busy || roomCodeInput.trim().length < 4}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs sm:text-sm font-bold text-white whitespace-nowrap disabled:opacity-50"
                >
                  Koda Katıl
                </button>
              </form>

              <button
                type="button"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="md:col-span-5 min-h-[56px] px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Yeni Özel Oda Oluştur (10 Kişilik)</span>
              </button>
            </section>

            {/* Create Room Panel */}
            {showCreateForm && (
              <form
                onSubmit={(e) => void handleCreateRoom(e)}
                className="bg-[#171C26] border border-[#E5A93C]/40 rounded-3xl p-5 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-white">
                  Özel Oda Bilgileri
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Oda Adı
                    </label>
                    <input
                      type="text"
                      minLength={2}
                      maxLength={40}
                      required
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#0E1116] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Başlangıç Bölgesi
                    </label>
                    <select
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value as DistrictId)}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#0E1116] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-white/5 text-sm font-medium text-slate-300"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[44px] px-6 rounded-xl bg-[#E5A93C] text-[#0E1116] font-bold text-sm disabled:opacity-60"
                  >
                    {busy ? 'Kuruluyor...' : 'Özel Odayı Oluştur ve Gir'}
                  </button>
                </div>
              </form>
            )}

            {/* Host's Own Active Private Rooms */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#E5A93C]" />
                  <span>Kurduğum Aktif Odalar</span>
                </h2>
                <span className="text-xs text-slate-400">
                  {myRooms.length} aktif odan var
                </span>
              </div>

              {loading ? (
                <div className="p-8 text-center text-sm text-slate-400 bg-[#171C26] rounded-3xl border border-white/10">
                  Odaların kontrol ediliyor...
                </div>
              ) : myRooms.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400 bg-[#171C26] rounded-3xl border border-white/10 space-y-2">
                  <p>Şu anda kurduğun aktif bir özel oda yok.</p>
                  <p className="text-xs text-slate-500">
                    Arkadaşlarının odasına girmek için yukarıya oda kodunu yaz veya kendi özel odanı kur.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {myRooms.map((room) => {
                    const dist =
                      DISTRICTS.find((d) => d.id === room.district)?.name ?? 'Merkez';
                    const isFull = room.memberCount >= 10;
                    return (
                      <div
                        key={room.roomId}
                        className="p-5 rounded-2xl bg-[#171C26] border border-white/10 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-display text-2xl font-bold text-white truncate">
                              {room.name}
                            </h3>
                            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#E5A93C]" />
                                {dist}
                              </span>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => void handleCopyCode(room)}
                                className="font-mono-num text-[#E5A93C] inline-flex items-center gap-1 hover:underline"
                              >
                                <span>Kod: {room.roomCode}</span>
                                {copiedId === room.roomId ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>
                          <div className="font-mono-num text-sm font-bold text-[#E5A93C] shrink-0">
                            {room.memberCount}/10
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busy || isFull}
                          onClick={() => void handleJoinOwnRoom(room.roomId)}
                          className={`w-full min-h-[44px] rounded-xl font-bold text-sm transition-colors ${
                            isFull
                              ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                              : 'bg-[#1E2533] hover:bg-[#E5A93C] hover:text-[#0E1116] text-white border border-white/10'
                          }`}
                        >
                          {isFull ? 'Oda Dolu (10/10)' : 'Odana Gir'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};
