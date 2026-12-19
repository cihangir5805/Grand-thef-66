import { useEffect, useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';
import { GAME_TITLE } from '../data/gameCatalog';
import { isPortraitMobile, lockLandscapeAndFullscreen } from '../utils/orientation';

export function LandscapeGuard() {
  const [portraitBlocked, setPortraitBlocked] = useState<boolean>(() => isPortraitMobile());
  const [lockAttempted, setLockAttempted] = useState(false);

  useEffect(() => {
    const syncOrientation = () => {
      setPortraitBlocked(isPortraitMobile());
    };

    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    screen.orientation?.addEventListener?.('change', syncOrientation);

    // Attempt native landscape lock on startup when supported (e.g. Android TWA / installed PWA)
    void lockLandscapeAndFullscreen();

    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      screen.orientation?.removeEventListener?.('change', syncOrientation);
    };
  }, []);

  if (!portraitBlocked) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Yatay ekran uyarısı"
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#090C11] px-6 py-8 text-center text-slate-100 select-none"
    >
      <div className="max-w-sm w-full space-y-6 rounded-3xl border border-[#E5A93C]/35 bg-[#121721] p-7 shadow-2xl">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border border-[#E5A93C]/35 bg-[#E5A93C]/10">
          <div className="relative flex items-center justify-center">
            <div className="h-14 w-9 rounded-lg border-2 border-[#E5A93C] bg-[#0E1116] shadow-inner animate-[spin_2.4s_ease-in-out_infinite] flex items-center justify-center">
              <div className="h-1 w-4 rounded-full bg-[#E5A93C]/60" />
            </div>
            <RotateCw className="absolute -right-4 -top-3 h-6 w-6 text-amber-300" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E5A93C]">
            {GAME_TITLE}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-white leading-tight">
            Telefonunu Yan Çevir
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Oyun başlangıçtan itibaren <strong className="text-white">yatay (landscape)</strong> modda oynanır. Devam etmek için cihazını yan yatır.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            setLockAttempted(true);
            await lockLandscapeAndFullscreen();
            setPortraitBlocked(isPortraitMobile());
          }}
          className="w-full min-h-[48px] rounded-2xl bg-[#E5A93C] hover:bg-[#f0b954] px-4 py-3 text-sm font-bold text-[#0E1116] flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Yatay Tam Ekranı Aç</span>
        </button>

        {lockAttempted && (
          <p className="text-xs text-amber-200/90 leading-relaxed">
            Tarayıcın otomatik döndürmeyi engellediyse telefonunun ekran döndürme kilidini açıp cihazı fiziksel olarak yan çevir.
          </p>
        )}
      </div>
    </div>
  );
}
