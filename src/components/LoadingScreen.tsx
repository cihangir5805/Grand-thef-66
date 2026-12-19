import React, { useEffect, useState } from 'react';
import { ASSET_URLS, GAME_TITLE } from '../data/gameCatalog';

interface LoadingScreenProps {
  authReady: boolean;
  onFinish: () => void;
}

const LOADING_TIPS = [
  'İpucu: Erdem, Lütfi, Battal, Ali Varış, Mustafa, Muammer, Polat, Orhan, Selim ve Muhterem ile farklı meslek görevlerini oyna.',
  'İpucu: 10 kişilik özel odalarda sadece oda kodunu bilen arkadaşlarınla aynı kasabada buluşabilirsin.',
  'İpucu: Erdem Oto Serviste aracını boyatabilir; motor, fren ve yol tutuşu güçlendirebilirsin.',
  'İpucu: Sağ ekrandan parmağını sürükleyerek kamerayı çevir, sol joystick ile karakteri yönlendir.',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  authReady,
  onFinish,
}) => {
  const [progress, setProgress] = useState(14);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const tipTimer = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % LOADING_TIPS.length);
    }, 1800);
    return () => window.clearInterval(tipTimer);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        if (prev >= 84 && !authReady) return 86;
        return Math.min(100, prev + (authReady ? 12 : 6));
      });
    }, 90);
    return () => window.clearInterval(interval);
  }, [authReady]);

  useEffect(() => {
    if (progress >= 100 && authReady) {
      const doneTimer = window.setTimeout(onFinish, 240);
      return () => window.clearTimeout(doneTimer);
    }
  }, [progress, authReady, onFinish]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#0E1116] flex flex-col justify-between px-5 py-4 sm:p-8">
      {/* Background Key Art with Measured Scrim */}
      <img
        src={ASSET_URLS.heroSkyline}
        alt="GRAND THEF MEHMET TEZ kasaba manzarası"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0E1116] via-[#0E1116]/70 to-[#0E1116]/60" />

      {/* Top Brand Lockup */}
      <div className="relative z-10 flex items-center gap-3">
        <img
          src={ASSET_URLS.gameIcon}
          alt="Oyun İkonu"
          referrerPolicy="no-referrer"
          className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl object-cover border border-[#E5A93C]/40 shadow-lg"
        />
        <div>
          <p className="text-[11px] sm:text-xs font-medium text-[#E5A93C] tracking-wide">
            Türk Kasabası Açık Dünya · 3D & 2D
          </p>
          <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-wide text-white">
            {GAME_TITLE}
          </h1>
        </div>
      </div>

      {/* Center Minimal Visual Anchor */}
      <div className="relative z-10 max-w-xl my-auto py-3 sm:py-6 space-y-2">
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-white leading-[1.05] text-balance">
          Kasabanın Sokakları Seni Bekliyor
        </h2>
        <p className="text-xs sm:text-base text-slate-300 leading-relaxed max-w-lg">
          Karakterini seç, silah & havalimanı filolarını keşfet, A101 & BİM alışverişini yap ve 10 kişilik özel odalarda arkadaşlarınla buluş.
        </p>
      </div>

      {/* Bottom Progress & Tip */}
      <div className="relative z-10 max-w-2xl w-full space-y-2 pb-safe">
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-300">
          <span className="line-clamp-2">{LOADING_TIPS[tipIndex]}</span>
          <span className="font-mono-num font-bold text-[#E5A93C] ml-4 shrink-0">
            %{progress}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-[#E5A93C] transition-all duration-150 ease-out"
          />
        </div>
      </div>
    </div>
  );
};
