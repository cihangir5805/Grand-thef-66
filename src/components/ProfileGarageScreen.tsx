import React, { useEffect, useState } from 'react';
import { ArrowLeft, Backpack, CarFront, Check, Lock, Trophy } from 'lucide-react';
import {
  ROLES,
  VEHICLES,
  formatTurkishCash,
  getJobLevelInfo,
  getProductById,
  getRankTitle,
  getRoleById,
} from '../data/gameCatalog';
import { fetchLeaderboard } from '../services/firebaseService';
import type {
  LeaderboardEntry,
  PlayerProfile,
  ProductId,
  RoleId,
  VehicleId,
} from '../types/game';

interface ProfileGarageScreenProps {
  profile: PlayerProfile;
  isAuthenticated: boolean;
  onBack: () => void;
  onSelectRole: (roleId: RoleId) => void;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onRentVehicle?: (vehicleId: VehicleId, rentPrice: number) => void;
  onPurchaseVehicle: (vehicleId: VehicleId, price: number) => void;
  onOpenCharacterSelect?: () => void;
}

export const ProfileGarageScreen: React.FC<ProfileGarageScreenProps> = ({
  profile,
  isAuthenticated,
  onBack,
  onSelectRole,
  onSelectVehicle,
  onRentVehicle,
  onPurchaseVehicle,
  onOpenCharacterSelect,
}) => {
  const [tab, setTab] = useState<'roller' | 'garaj' | 'envanter' | 'siralama'>('roller');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  useEffect(() => {
    if (tab !== 'siralama' || !isAuthenticated) return;
    let active = true;
    setLoadingBoard(true);
    fetchLeaderboard()
      .then((rows) => {
        if (active) setLeaderboard(rows);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoadingBoard(false);
      });
    return () => {
      active = false;
    };
  }, [tab, isAuthenticated]);

  const activeRole = getRoleById(profile.selectedRole);
  const ownedItems = Object.entries(profile.inventory ?? {}).filter(
    ([, qty]) => (qty || 0) > 0
  ) as Array<[ProductId, number]>;

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#0E1116]/95 border-b border-white/10 pt-safe">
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
            Profil, Garaj ve Çanta
          </h1>
          <div className="font-mono-num text-sm font-bold text-[#E5A93C] whitespace-nowrap">
            {formatTurkishCash(profile.cash)}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6 pb-safe">
        {/* Player Summary Banner */}
        <section className="bg-[#171C26] border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={activeRole.portraitUrl}
              alt={activeRole.title}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-[#E5A93C]/40"
            />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {profile.displayName}
              </h2>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span className="text-[#E5A93C] font-semibold">
                  {getRankTitle(profile.respect)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{profile.completedMissions} Görev</span>
                <span aria-hidden="true">·</span>
                <span>{profile.cashierJobsCompleted ?? 0} Kasiyer İşlemi</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-400">İtibar</div>
              <div className="font-mono-num text-lg font-bold text-white">
                {profile.respect.toLocaleString('tr-TR')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Karakter / Meslek</div>
              <div className="text-base font-semibold text-[#E5A93C]">
                {activeRole.characterName} · {activeRole.profession}
              </div>
            </div>
            {onOpenCharacterSelect && (
              <button
                type="button"
                onClick={onOpenCharacterSelect}
                className="min-h-[38px] px-3 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] hover:bg-[#E5A93C]/25"
              >
                Değiştir
              </button>
            )}
          </div>
        </section>

        {/* Segmented Control Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1.5 bg-[#171C26] border border-white/10 rounded-2xl">
          <button
            type="button"
            onClick={() => setTab('roller')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'roller' ? 'bg-[#E5A93C] text-[#0E1116]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Roller
          </button>
          <button
            type="button"
            onClick={() => setTab('garaj')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'garaj' ? 'bg-[#E5A93C] text-[#0E1116]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Garaj
          </button>
          <button
            type="button"
            onClick={() => setTab('envanter')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'envanter'
                ? 'bg-[#E5A93C] text-[#0E1116]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Çanta ({ownedItems.reduce((s, [, q]) => s + q, 0)})
          </button>
          <button
            type="button"
            onClick={() => setTab('siralama')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'siralama'
                ? 'bg-[#E5A93C] text-[#0E1116]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Sıralama
          </button>
        </div>

        {/* Roles Tab */}
        {tab === 'roller' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROLES.map((role) => {
              const selected = profile.selectedRole === role.id;
              const rankInfo = getJobLevelInfo(profile.jobRanks?.[role.id]?.xp ?? 0);
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectRole(role.id)}
                  className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                    selected
                      ? 'bg-[#1E2533] border-[#E5A93C]'
                      : 'bg-[#171C26] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={role.portraitUrl}
                      alt={role.characterName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold text-white">
                        {role.characterName}
                      </h3>
                      <div className="text-xs text-slate-400">
                        {role.profession} ·{' '}
                        <span className="text-[#E5A93C]">
                          Sv.{rankInfo.level} {rankInfo.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{role.workplace}</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{role.description}</p>
                  <div className="flex items-center justify-between text-xs font-semibold pt-2 border-t border-white/5">
                    <span className={selected ? 'text-[#E5A93C]' : 'text-slate-400'}>
                      {selected ? 'Seçili Karakter' : 'Seç'}
                    </span>
                    {selected && <Check className="w-4 h-4 text-[#E5A93C]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Garage Tab */}
        {tab === 'garaj' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <strong>5 otomobil</strong>, <strong>3 motosiklet</strong> ve önce kiralayıp sonra satın alabileceğin <strong>New Holland / Massey Ferguson traktör &amp; biçerdöverler</strong> garajda! Sahip olduğun araçları <strong>Erdem Oto Servis</strong>&apos;te boyayıp modifiye edebilirsin.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {VEHICLES.filter((v) => v.showroomVisible || profile.unlockedVehicles.includes(v.id)).map((v) => {
                const owned = profile.unlockedVehicles.includes(v.id);
                const rented = (profile.rentedVehicles ?? []).includes(v.id);
                const isFarm = Boolean(v.farmMachine);
                const rentPrice = v.rentPrice ?? 500;
                const selected = profile.selectedVehicle === v.id;
                const canAfford = profile.cash >= v.price;
                const canAffordRent = profile.cash >= rentPrice;
                const cust = profile.vehicleCustomizations?.[v.id];
                const swatch = cust?.color || v.colorPrimary;

                return (
                  <div
                    key={v.id}
                    className={`p-5 rounded-2xl border space-y-4 ${
                      selected ? 'bg-[#1E2533] border-[#E5A93C]' : 'bg-[#171C26] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-bold text-white">{v.name}</h3>
                        <div className="text-xs text-slate-400 flex items-center gap-2">
                          <span>
                            {v.category} · Azami Hız {Math.round(v.maxSpeed * 0.42)} km/s
                          </span>
                          <span
                            className="inline-block w-3 h-3 rounded-full border border-white/30"
                            style={{ backgroundColor: swatch }}
                          />
                        </div>
                        {cust && (
                          <div className="text-[11px] text-amber-300 mt-1">
                            Motor Sv.{cust.engineLevel} · Fren Sv.{cust.brakeLevel} · Yol Tutuş Sv.{cust.handlingLevel}
                          </div>
                        )}
                      </div>
                      <CarFront className="w-7 h-7 text-[#E5A93C] shrink-0" />
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{v.description}</p>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onSelectVehicle(v.id)}
                        className={`w-full min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                          selected
                            ? 'bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/40'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Aktif Araç</span>
                          </>
                        ) : (
                          <span>Varsayılan Yap</span>
                        )}
                      </button>
                    ) : isFarm && !rented ? (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled={!canAffordRent || !onRentVehicle}
                          onClick={() => onRentVehicle?.(v.id, rentPrice)}
                          className={`w-full min-h-[44px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                            canAffordRent && onRentVehicle
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-4 h-4" />
                          <span>Önce Kirala ({formatTurkishCash(rentPrice)})</span>
                        </button>
                        <div className="text-[11px] text-center text-slate-400">
                          Satın alma kiraladıktan sonra açılır ({formatTurkishCash(v.price)})
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {isFarm && rented && (
                          <div className="text-[11px] text-center text-emerald-300 font-semibold">
                            Kiralandı — artık satın alabilirsin!
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseVehicle(v.id, v.price)}
                          className={`w-full min-h-[44px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                            canAfford
                              ? 'bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116]'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-4 h-4" />
                          <span>Satın Al ({formatTurkishCash(v.price)})</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Inventory Tab */}
        {tab === 'envanter' && (
          <div className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <Backpack className="w-5 h-5 text-[#E5A93C]" />
              Satın Alınan Ürünler
            </h3>
            {ownedItems.length === 0 ? (
              <p className="text-sm text-slate-400">
                Çantan boş. Şehirde A101, BİM veya Tez Ocakbaşı içine girerek alışveriş yapabilirsin.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ownedItems.map(([pid, qty]) => {
                  const prod = getProductById(pid);
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1E2533] p-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{prod.name}</div>
                        <div className="text-xs text-slate-400">{prod.unit}</div>
                      </div>
                      <span className="font-mono-num text-base font-bold text-[#E5A93C]">
                        x{qty}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Leaderboard Tab */}
        {tab === 'siralama' && (
          <div className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E5A93C]" />
                Şehrin En Güçlü Patronları
              </h3>
            </div>

            {!isAuthenticated ? (
              <p className="text-sm text-slate-400 py-4">
                Çevrimiçi liderlik tablosunu görmek için ana menüden rumuz belirleyerek bağlan.
              </p>
            ) : loadingBoard ? (
              <p className="text-sm text-slate-400 py-4">Sıralama yükleniyor...</p>
            ) : leaderboard.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">
                Henüz sıralama kaydı bulunmuyor. Görev tamamlayarak ilk sıraya yerleş.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {leaderboard.map((row, idx) => {
                  const r = getRoleById(row.selectedRole);
                  return (
                    <div key={row.uid} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-sm font-bold text-[#E5A93C] w-6">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {row.displayName}
                          </div>
                          <div className="text-xs text-slate-400">
                            {r.title} · {row.completedMissions} görev
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-bold text-white">
                          {row.respect.toLocaleString('tr-TR')} İtibar
                        </div>
                        <div className="font-mono-num text-xs text-[#E5A93C]">
                          {formatTurkishCash(row.cash)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
