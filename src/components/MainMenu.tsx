import React, { useState } from 'react';
import {
  CarFront,
  Download,
  Github,
  Globe,
  LogIn,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  UserCheck,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  ASSET_URLS,
  DISTRICTS,
  GAME_TITLE,
  formatTurkishCash,
  getRankTitle,
  getRoleById,
  getVehicleById,
} from '../data/gameCatalog';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { lockLandscapeAndFullscreen } from '../utils/orientation';
import type { DistrictId, GameScreen, PlayerProfile } from '../types/game';

interface MainMenuProps {
  profile: PlayerProfile;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  onAnonymousLogin: (nickname: string) => Promise<void> | void;
  onNavigate: (screen: GameScreen) => void;
  onStartSolo: (districtOverride?: DistrictId) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  isAuthenticated,
  authLoading,
  authError,
  onAnonymousLogin,
  onNavigate,
  onStartSolo,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showNickModal, setShowNickModal] = useState(false);
  const [showApkModal, setShowApkModal] = useState(false);
  const [nicknameInput, setNicknameInput] = useState(profile.displayName || 'Kasaba Üyesi');

  const roleDef = getRoleById(profile.selectedRole);
  const vehDef = getVehicleById(profile.selectedVehicle);
  const rankTitle = getRankTitle(profile.respect);

  const hasSavedProgress =
    profile.completedMissions > 0 ||
    profile.cash !== 2500 ||
    (profile.lastDistrict && profile.lastDistrict !== 'merkez');
  const lastDistrictInfo =
    DISTRICTS.find((d) => d.id === (profile.lastDistrict ?? 'merkez')) ?? DISTRICTS[0];

  const handleNickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nicknameInput.trim().length < 2) return;
    await onAnonymousLogin(nicknameInput.trim());
    setShowNickModal(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#090D16] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-slate-950">
      {/* Neon Cyberpunk Top Bar */}
      <header className="sticky top-0 z-30 bg-[#090D16]/95 backdrop-blur-md border-b border-emerald-500/20 pt-safe shadow-lg shadow-emerald-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="font-display text-lg sm:text-2xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Zap className="w-5 h-5 text-emerald-400" />
            <span>{GAME_TITLE}</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => {
                void lockLandscapeAndFullscreen();
                onStartSolo('merkez');
              }}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Kasaba
            </button>
            <button
              type="button"
              onClick={() => onNavigate('characters')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Karakterler
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              ONLINE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Garaj
            </button>
            <button
              type="button"
              onClick={() => setShowApkModal(true)}
              className="text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Github className="w-4 h-4" />
              <span>APK & Actions</span>
            </button>
          </nav>

          <div className="shrink-0 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowApkModal(true)}
              className="md:hidden min-h-[40px] px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1"
            >
              <Github className="w-3.5 h-3.5" />
              <span>APK</span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#111827] border border-emerald-500/40 hover:border-emerald-400 text-xs sm:text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-sm shadow-emerald-950"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="truncate max-w-[120px]">{profile.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowNickModal(true)}
                disabled={authLoading}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-lg shadow-emerald-500/20 disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{authLoading ? 'Bağlanıyor...' : 'Rumuz Belirle'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-24 md:pb-10">
        {!isOnline && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-xs sm:text-sm text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              Çevrimdışı moddasın. Tek oyunculu serbest mod oynanabilir, özel online odalar için internet bağlantısı gerekir.
            </span>
          </div>
        )}

        {authError && (
          <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-xs sm:text-sm text-red-200">
            {authError}
          </div>
        )}

        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Visual & Play Actions */}
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-emerald-500/30 min-h-[280px] sm:min-h-[360px] flex flex-col justify-end p-5 sm:p-8 shadow-2xl shadow-emerald-950/40">
            <img
              src={ASSET_URLS.heroSkyline}
              alt="GRAND THEF MEHMET TEZ kasaba"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover brightness-90 contrast-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/80 to-transparent" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <div className="flex items-center gap-3">
                  <img
                    src={ASSET_URLS.gameIcon}
                    alt="GRAND THEF MEHMET TEZ ikon"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-lg shadow-emerald-500/30"
                  />
                  <div className="text-xs text-emerald-300 flex items-center gap-2 font-mono">
                    <span className="font-bold text-emerald-400">{rankTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {roleDef.characterName} ({roleDef.profession})
                    </span>
                  </div>
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-wide text-white text-balance leading-[1.05]">
                  Türk Kasabasında Neon Açık Dünya Özgürlüğü
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  10 özgün karakter, Erdem Oto Servis modifiyesi, A101 & BİM süpermarketleri, 15 uçaklık havalimanı ve 10 kişilik şifreli online odalar.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 shrink-0 w-full sm:w-auto min-w-[245px]">
                {hasSavedProgress && (
                  <button
                    type="button"
                    onClick={() => {
                      void lockLandscapeAndFullscreen();
                      onStartSolo(profile.lastDistrict ?? 'merkez');
                    }}
                    className="min-h-[50px] px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Devam Et ({lastDistrictInfo.name.split(' ')[0]})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void lockLandscapeAndFullscreen();
                    onStartSolo('merkez');
                  }}
                  className="min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm sm:text-base shadow-xl shadow-emerald-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Tek Oyunculu Başla</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('rooms')}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#111827] hover:bg-[#1F2937] border border-emerald-500/40 text-emerald-300 font-bold text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <span>ONLINE (Özel Oda & Kod)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowApkModal(true)}
                  className="min-h-[44px] px-5 py-2 rounded-2xl bg-teal-950/60 hover:bg-teal-900/60 border border-teal-500/40 text-teal-200 font-semibold text-xs sm:text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Github className="w-4 h-4 text-emerald-400" />
                  <span>GitHub Actions & APK İndir</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Player Status Card */}
          <div className="lg:col-span-4 bg-[#111827] border border-emerald-500/20 rounded-3xl p-6 flex flex-col justify-between gap-6 shadow-xl">
            <div className="flex items-center gap-4">
              <img
                src={roleDef.portraitUrl}
                alt={roleDef.characterName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/60 shrink-0 shadow-md"
              />
              <div className="min-w-0">
                <div className="text-xs text-slate-400 font-mono">Aktif Karakter</div>
                <h2 className="font-display text-2xl font-bold text-white truncate">
                  {roleDef.characterName}
                </h2>
                <div className="text-xs text-emerald-400 font-semibold truncate">
                  {roleDef.profession}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/10">
              <div>
                <div className="text-xs text-slate-400 font-mono">Nakit Bakiye</div>
                <div className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">
                  {formatTurkishCash(profile.cash)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-mono">İtibar Puanı</div>
                <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                  {profile.respect.toLocaleString('tr-TR')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-mono">Görevler</div>
                <div className="font-mono-num text-base font-semibold text-slate-200 mt-0.5">
                  {profile.completedMissions}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-mono">Seçili Araç</div>
                <div className="text-sm font-semibold text-slate-200 mt-1 truncate">
                  {vehDef.name}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('characters')}
                className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-sm font-semibold text-emerald-300 flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  Karakter ve Mesleği Değiştir
                </span>
                <span className="text-xs text-emerald-400 font-bold">Seç</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#090D16] hover:bg-[#161F33] border border-white/10 text-sm font-semibold text-white flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  <CarFront className="w-4 h-4 text-emerald-400" />
                  Garaj ve Çantayı Yönet
                </span>
                <span className="text-xs text-slate-400">Aç</span>
              </button>

              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    if (isInstallable) {
                      void install();
                    } else {
                      setShowIOSGuide(true);
                    }
                  }}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-sm font-bold text-emerald-300 flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Cihaza Uygulama Olarak Yükle</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Secondary Feature Row */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('rooms')}
            className="text-left p-5 rounded-2xl bg-[#111827] hover:bg-[#1F2937] border border-emerald-500/20 transition-colors space-y-2 group"
          >
            <Users className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-display text-xl font-bold text-white">
              ONLINE Özel Odalar (Kodlu)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              6 haneli oda kodu ile arkadaşlarınla buluş. 10 kişilik odalarda özel roller ve serbest şehir turu.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowApkModal(true)}
            className="text-left p-5 rounded-2xl bg-[#111827] hover:bg-[#1F2937] border border-emerald-500/20 transition-colors space-y-2 group"
          >
            <Github className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-display text-xl font-bold text-white">
              GitHub Actions APK İndir
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Depoyu GitHub'a senkronize edin, Actions sekmesinden otomatik derlenen APK ve PWA paketlerini indirin.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-left p-5 rounded-2xl bg-[#111827] hover:bg-[#1F2937] border border-emerald-500/20 transition-colors space-y-2 group"
          >
            <Settings className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-display text-xl font-bold text-white">
              Ayarlar ve Kontroller
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              3D ve 2D grafik modları, dokunmatik kamera hassasiyeti ve sese dayalı efekt ayarları.
            </p>
          </button>
        </section>
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#090D16]/95 backdrop-blur-md border-t border-emerald-500/20 pb-safe">
        <div className="grid grid-cols-5 h-16 items-center">
          <button
            type="button"
            onClick={() => {
              void lockLandscapeAndFullscreen();
              onStartSolo(hasSavedProgress ? profile.lastDistrict : 'merkez');
            }}
            className="flex flex-col items-center justify-center gap-1 text-emerald-400 min-h-[44px]"
          >
            <Play className="w-5 h-5" />
            <span className="text-[11px] font-bold">Oyna</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('characters')}
            className="flex flex-col items-center justify-center gap-1 text-slate-300 min-h-[44px]"
          >
            <UserCheck className="w-5 h-5" />
            <span className="text-[11px] font-medium">Meslek</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('rooms')}
            className="flex flex-col items-center justify-center gap-1 text-emerald-300 min-h-[44px]"
          >
            <Globe className="w-5 h-5" />
            <span className="text-[11px] font-semibold">ONLINE</span>
          </button>
          <button
            type="button"
            onClick={() => setShowApkModal(true)}
            className="flex flex-col items-center justify-center gap-1 text-teal-300 min-h-[44px]"
          >
            <Github className="w-5 h-5" />
            <span className="text-[11px] font-medium">APK</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex flex-col items-center justify-center gap-1 text-slate-300 min-h-[44px]"
          >
            <Settings className="w-5 h-5" />
            <span className="text-[11px] font-medium">Ayarlar</span>
          </button>
        </div>
      </nav>

      {/* GitHub Actions / APK Download Modal */}
      {showApkModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111827] border border-emerald-500/40 rounded-3xl p-6 space-y-5 relative shadow-2xl shadow-emerald-950">
            <button
              type="button"
              onClick={() => setShowApkModal(false)}
              className="absolute right-4 top-4 rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Github className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  GitHub Actions & APK İndir
                </h3>
                <p className="text-xs text-emerald-400 font-mono">Otomatik CI/CD Derleme</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed bg-[#090D16] p-4 rounded-2xl border border-white/10">
              <p className="font-bold text-white">Adım Adım APK Alma Rehberi:</p>
              <ol className="list-decimal list-inside space-y-2 text-slate-300">
                <li>Projeyi GitHub deponuza senkronize edin (sağ üstteki GitHub butonunu kullanın).</li>
                <li>Deponuzda <strong>Actions</strong> sekmesine gidin.</li>
                <li><strong>Build and Release APK / PWA Bundle</strong> iş akışının tamamlanmasını bekleyin.</li>
                <li>İş akışı detayından <strong>Artifacts</strong> bölümüne inerek <code className="text-emerald-400">android-pwa-apk-bundle</code> dosyasını indirin.</li>
              </ol>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowApkModal(false)}
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
              >
                Anladım, Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Anonymous Nickname Sign-In Modal */}
      {showNickModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleNickSubmit(e)}
            className="w-full max-w-sm bg-[#111827] border border-emerald-500/40 rounded-3xl p-6 space-y-4 relative shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowNickModal(false)}
              className="absolute right-4 top-4 rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-2xl font-bold text-white">
              Oyuncu Rumuzu Belirle
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Google hesabı gerekmeden kendi rumuzunla bulut kaydı açabilir ve özel online odalara katılabilirsin.
            </p>
            <input
              type="text"
              minLength={2}
              maxLength={32}
              required
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              placeholder="Örn. YozgatlıMehmet"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#090D16] border border-emerald-500/30 text-sm text-white focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={authLoading || nicknameInput.trim().length < 2}
              className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm disabled:opacity-50"
            >
              {authLoading ? 'Bağlanıyor...' : 'Bağlan ve Kaydet'}
            </button>
          </form>
        </div>
      )}

      {/* iOS Safari Install Guide */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111827] border border-emerald-500/40 rounded-3xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-white">
              iPhone / iPad Kurulumu
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              1. Safari alt çubuğundaki <strong>Paylaş</strong> simgesine dokunun.<br />
              2. Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
