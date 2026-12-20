import { useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Hammer,
  HardHat,
  HeartHandshake,
  Package,
  Scissors,
  Sprout,
  Wrench,
  X,
} from 'lucide-react';
import type { MissionWorkType } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface MissionWorkModalProps {
  workType: MissionWorkType;
  workTitle: string;
  onComplete: () => void;
  onClose: () => void;
}

const WORK_STEPS_BY_TYPE: Record<Exclude<MissionWorkType, 'none'>, string[]> = {
  engine_tune: [
    'Motor kapağını aç ve arıza tespit cihazını bağla',
    'Subap, buji ve egzoz geri basınç ayarını dengele',
    'Dinamometrede motor devrini test edip onayla',
  ],
  mosque_community: [
    'Merkez Camii avlu ve şadırvan alanını düzenle',
    'Kitaplık raflarını ve mahalle duyuru panosunu tertiple',
    'İhtiyaç sahipleri için erzak destek kolilerini hazırla',
  ],
  farm_harvest: [
    'Olgunlaşan tarla mahsullerini sırayla biçip topla',
    'Taze sebze ve tahılları ahşap kasalara ayır',
    'Pazar sevkiyatı için kasa tartımını tamamla',
  ],
  livestock_feed: [
    'Ahırdaki inek ve koyunların yemliklerini doldur',
    'Temiz su teknelerini tazele ve kümesleri kontrol et',
    'Taze süt güğümlerini soğuk zincir aracına yükle',
  ],
  concrete_mix: [
    'Agrega, kum ve çimento silolarının kapaklarını aç',
    'Su-çimento oranını mikser tamburunda ideal kıvama getir',
    'Slump kalite testini onaylayıp sevkiyat fişini kes',
  ],
  poultry_order: [
    'Soğuk dolap sıcaklığını kontrol edip taze ürünleri diz',
    'Tavuk kanat, but ve bütün tavuk siparişlerini tart',
    'Hijyenik teslimat paketlerini etiketleyip hazırla',
  ],
  marble_cut: [
    'Ham mermer bloğunu kesim tezgahına lazerle hizala',
    'Elmas testere ve su jeti ile ölçülü kesimi yap',
    'Yüzey cilası ile ayna parlaklığı kazandır',
  ],
  forklift_cargo: [
    'Sarı forklift çatallarını palet yuvasına hizala',
    'Ağır kargo paletlerini kaldırma direğiyle rafa yerleştir',
    'Sevkiyat irsaliyesi ve yük güvenliğini onayla',
  ],
  city_maintenance: [
    'Belediye Meydanı ve park yürüyüş yollarını temizle',
    'Arızalı sokak aydınlatma sigortalarını yenile',
    'Okul önü yaya geçidi tabelasını sabitleyip onayla',
  ],
  boiler_inspect: [
    'Kombi genleşme tankı ve tesisat basıncını 1.5 bara ayarla',
    'Kalorifer peteklerinin havasını alıp devirdaimi aç',
    'Doğalgaz ve sıcak su sızdırmazlık testini tamamla',
  ],
};

export function MissionWorkModal({
  workType,
  workTitle,
  onComplete,
  onClose,
}: MissionWorkModalProps) {
  const [doneSteps, setDoneSteps] = useState<boolean[]>([false, false, false]);
  const [calibrationValue, setCalibrationValue] = useState(35);
  const [targetCode] = useState(() => String(1000 + Math.floor(Math.random() * 8999)));
  const [enteredCode, setEnteredCode] = useState('');

  const tasks =
    workType === 'none'
      ? ['Bilgisayarı aç ve iş emrini yükle', 'İşlemi sırayla uygula', 'Sistem kaydını doğrula']
      : WORK_STEPS_BY_TYPE[workType];

  const completedCount = doneSteps.filter(Boolean).length;
  const calibrationRequired = workType !== 'none';
  const calibrationValid = !calibrationRequired || (calibrationValue >= 70 && calibrationValue <= 82);
  const codeValid = enteredCode.trim() === targetCode;
  const allDone = completedCount === tasks.length && calibrationValid && codeValid;

  const renderIcon = () => {
    switch (workType) {
      case 'engine_tune':
        return <Wrench className="h-6 w-6 text-amber-400" />;
      case 'mosque_community':
        return <HeartHandshake className="h-6 w-6 text-emerald-400" />;
      case 'farm_harvest':
      case 'livestock_feed':
        return <Sprout className="h-6 w-6 text-lime-400" />;
      case 'concrete_mix':
        return <HardHat className="h-6 w-6 text-orange-400" />;
      case 'poultry_order':
      case 'forklift_cargo':
        return <Package className="h-6 w-6 text-amber-400" />;
      case 'boiler_inspect':
        return <Flame className="h-6 w-6 text-rose-400" />;
      case 'city_maintenance':
        return <Scissors className="h-6 w-6 text-sky-400" />;
      default:
        return <Hammer className="h-6 w-6 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#11161F] p-5 text-slate-100 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            {renderIcon()}
            <div>
              <h3 className="text-base font-bold text-white">{workTitle}</h3>
              <p className="text-xs text-slate-400">
                PC Terminali • Adım {completedCount}/{tasks.length} • Kalibrasyon & Onay Kodu Gerekli
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          {tasks.map((taskLabel, idx) => {
            const isDone = doneSteps[idx];
            const isUnlocked = idx === 0 || doneSteps[idx - 1];
            return (
              <button
                key={taskLabel}
                type="button"
                disabled={isDone || !isUnlocked}
                onClick={() => {
                  soundEngine.playToolWork();
                  setDoneSteps((prev) => prev.map((v, i) => (i === idx ? true : v)));
                }}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${
                  isDone
                    ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                    : isUnlocked
                      ? 'border-amber-500/60 bg-[#171E2B] text-white hover:bg-[#1E2636]'
                      : 'border-slate-800 bg-[#0D1118] text-slate-500 opacity-60'
                }`}
              >
                <span className="font-medium pr-2">
                  {idx + 1}. {taskLabel}
                </span>
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                ) : (
                  <span className="shrink-0 rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    {isUnlocked ? 'Uygula' : 'Bekle'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {calibrationRequired && (
          <div className="rounded-xl border border-slate-700 bg-[#0D1118] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                {workType === 'concrete_mix'
                  ? 'Harç Kıvam Ayarı (Hedef: %70 - %82)'
                  : workType === 'boiler_inspect'
                    ? 'Kombi Basınç Dengesi (Hedef: 70 - 82)'
                    : 'PC Sistem Kalibrasyonu (Hedef: 70 - 82)'}
              </span>
              <span
                className={`font-mono font-bold ${
                  calibrationValid ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {calibrationValue}
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={calibrationValue}
              onChange={(e) => setCalibrationValue(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>
        )}

        <div className="rounded-xl border border-sky-500/35 bg-[#0B121D] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-sky-300">
              Bilgisayar Doğrulama Kodu
            </span>
            <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-sm font-black tracking-widest text-sky-200">
              {targetCode}
            </span>
          </div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={enteredCode}
            onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Yukarıdaki 4 haneli kodu gir"
            className={`w-full rounded-lg border bg-[#070B12] px-3 py-2 text-center font-mono text-base font-bold tracking-widest outline-none ${
              codeValid
                ? 'border-emerald-500/70 text-emerald-300'
                : 'border-slate-700 text-white focus:border-sky-400'
            }`}
          />
        </div>

        <button
          type="button"
          disabled={!allDone}
          onClick={() => {
            soundEngine.playMissionSuccess();
            onComplete();
          }}
          className="w-full min-h-[46px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm disabled:opacity-35 hover:bg-emerald-400"
        >
          {allDone
            ? 'PC Kaydını Onayla ve Devam Et'
            : completedCount < tasks.length
              ? 'Önce Tüm İş Adımlarını Tamamla'
              : !calibrationValid
                ? 'Kalibrasyonu 70 - 82 Aralığına Getir'
                : 'Doğrulama Kodunu Doğru Gir'}
        </button>
      </div>
    </div>
  );
}
