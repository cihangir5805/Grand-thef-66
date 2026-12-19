import React, { useState } from 'react';
import {
  ArrowLeft,
  Box,
  Camera,
  Check,
  CloudRain,
  Download,
  Layers,
  LogOut,
  Maximize2,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { lockLandscapeAndFullscreen } from '../utils/orientation';
import type { GraphicsQuality, PlayerProfile, RenderMode, WeatherMode } from '../types/game';

interface SettingsScreenProps {
  profile: PlayerProfile;
  isAuthenticated: boolean;
  onBack: () => void;
  onSaveSettings: (updates: {
    displayName: string;
    soundEnabled: boolean;
    touchSensitivity: number;
    cameraSensitivity: number;
    graphicsQuality: GraphicsQuality;
    renderMode: RenderMode;
    weatherMode: WeatherMode;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  isAuthenticated,
  onBack,
  onSaveSettings,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [soundEnabled, setSoundEnabled] = useState(profile.soundEnabled);
  const [touchSensitivity, setTouchSensitivity] = useState(profile.touchSensitivity);
  const [cameraSensitivity, setCameraSensitivity] = useState(profile.cameraSensitivity ?? 1.0);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(
    profile.graphicsQuality
  );
  const [renderMode, setRenderMode] = useState<RenderMode>(profile.renderMode ?? '3d');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(profile.weatherMode ?? 'auto');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const { isInstallable, isInstalled, install } = usePWAInstall();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        displayName,
        soundEnabled,
        touchSensitivity,
        cameraSensitivity,
        graphicsQuality,
        renderMode,
        weatherMode,
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#0E1116]/95 border-b border-white/10 pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200"
            aria-label="Geri Dön"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-2xl font-bold tracking-wide text-white">
            Oyun Ayarları
          </h1>
          <div className="w-11" />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 pb-safe">
        <form onSubmit={handleSave} className="space-y-6">
          {/* 2D / 3D Mode Switcher */}
          <section className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Oyun Görünüm Modu (2D / 3D)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                İstediğin zaman oyun sıfırlanmadan 2D İzometrik ve 3D Üçüncü Şahıs modları arasında geçiş yapabilirsin.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRenderMode('2d')}
                className={`min-h-[64px] p-3 rounded-2xl border text-left transition-colors flex items-center gap-3 ${
                  renderMode === '2d'
                    ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#0E1116] border-white/10 text-slate-300'
                }`}
              >
                <Layers className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-sm font-bold">2D Modu</div>
                  <div className="text-[11px] opacity-80">İzometrik & İç Mekan</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setRenderMode('3d')}
                className={`min-h-[64px] p-3 rounded-2xl border text-left transition-colors flex items-center gap-3 ${
                  renderMode === '3d'
                    ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#0E1116] border-white/10 text-slate-300'
                }`}
              >
                <Box className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-sm font-bold">3D Modu</div>
                  <div className="text-[11px] opacity-80">Üçüncü Şahıs Kamera</div>
                </div>
              </button>
            </div>
          </section>

          {/* Player Identity */}
          <section className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Oyuncu Kimliği
            </h2>
            <div>
              <label
                htmlFor="displayNameInput"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Görünen Oyuncu Adı (2–32 karakter)
              </label>
              <input
                id="displayNameInput"
                type="text"
                minLength={2}
                maxLength={32}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0E1116] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
                placeholder="Örn. Mehmet Tez"
              />
            </div>
          </section>

          {/* Controls & Audio */}
          <section className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-5">
            <h2 className="font-display text-xl font-bold text-white">
              Ses, Kamera ve Grafikler
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {soundEnabled ? (
                  <Volume2 className="w-5 h-5 text-[#E5A93C]" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <div className="text-sm font-semibold text-white">
                    Oyun İçi Ses Efektleri
                  </div>
                  <div className="text-xs text-slate-400">
                    Çarpışma, siren, yumruk, barkod ve ödül sesleri
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-bold transition-colors ${
                  soundEnabled
                    ? 'bg-[#E5A93C] text-[#0E1116]'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {soundEnabled ? 'Açık' : 'Kapalı'}
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-white">
                  Dokunmatik Joystick Hassasiyeti
                </span>
                <span className="font-mono-num text-[#E5A93C] font-bold">
                  {touchSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={touchSensitivity}
                onChange={(e) => setTouchSensitivity(Number(e.target.value))}
                className="w-full accent-[#E5A93C] h-2 bg-[#0E1116] rounded-lg cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#E5A93C]" />
                  Dokunmatik Kamera Dönüş Hassasiyeti
                </span>
                <span className="font-mono-num text-[#E5A93C] font-bold">
                  {cameraSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.5}
                step={0.1}
                value={cameraSensitivity}
                onChange={(e) => setCameraSensitivity(Number(e.target.value))}
                className="w-full accent-[#E5A93C] h-2 bg-[#0E1116] rounded-lg cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <CloudRain className="w-4 h-4 text-[#E5A93C]" />
                Hava Durumu Modu
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Otomatik' },
                    { id: 'gunesli', label: 'Güneşli' },
                    { id: 'yagmurlu', label: 'Yağmurlu' },
                    { id: 'sisli', label: 'Sisli' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWeatherMode(w.id)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                      weatherMode === w.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0E1116] border-white/10 text-slate-300'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-sm font-semibold text-white">
                Grafik Kalitesi
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGraphicsQuality('yuksek')}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                    graphicsQuality === 'yuksek'
                      ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                      : 'bg-[#0E1116] border-white/10 text-slate-300'
                  }`}
                >
                  Yüksek (Gölgeler & Farlar)
                </button>
                <button
                  type="button"
                  onClick={() => setGraphicsQuality('orta')}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                    graphicsQuality === 'orta'
                      ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                      : 'bg-[#0E1116] border-white/10 text-slate-300'
                  }`}
                >
                  Orta (Android Pil Tasarrufu)
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Yatay Tam Ekran Kilidi</div>
                <div className="text-xs text-slate-400">
                  Android cihazlarda yatay moda ve tam ekrana geç
                </div>
              </div>
              <button
                type="button"
                onClick={() => void lockLandscapeAndFullscreen()}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#E5A93C] flex items-center gap-1.5 shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Yatay Aç
              </button>
            </div>
          </section>

          {/* App Installation & Account */}
          <section className="bg-[#171C26] border border-white/10 rounded-3xl p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Cihaz ve Hesap
            </h2>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-[#E5A93C]" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Mobil Uygulama Durumu
                  </div>
                  <div className="text-xs text-slate-400">
                    {isInstalled
                      ? 'Tam ekran uygulama olarak yüklü.'
                      : 'Android ve iOS ana ekranına kurulabilir.'}
                  </div>
                </div>
              </div>
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#E5A93C] text-[#0E1116] text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Yükle
                </button>
              )}
            </div>

            {isAuthenticated && (
              <div className="pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="w-full min-h-[44px] rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Çevrimiçi Oturumu Kapat</span>
                </button>
              </div>
            )}
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[50px] rounded-2xl bg-[#E5A93C] hover:bg-[#f0b954] text-[#0E1116] font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Check className="w-5 h-5" />
            <span>
              {saving
                ? 'Kaydediliyor...'
                : savedToast
                  ? 'Ayarlar Kaydedildi'
                  : 'Ayarları Kaydet'}
            </span>
          </button>
        </form>
      </main>
    </div>
  );
};
