import { useState } from 'react';
import {
  BedDouble,
  BookOpen,
  Building2,
  Car,
  CheckCircle2,
  Crosshair,
  Factory,
  HardHat,
  HeartPulse,
  Monitor,
  Paintbrush,
  Scissors,
  ShoppingBag,
  Sparkles,
  Truck,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import {
  CUSTOMIZATION_COLORS,
  STORE_PRODUCTS,
  VEHICLES,
  WEAPONS,
  formatTurkishCash,
} from '../data/gameCatalog';
import type {
  InteriorId,
  ProductId,
  RoleId,
  VehicleCustomization,
  VehicleCustomizationMap,
  VehicleId,
  WeaponId,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface BuildingActivityModalProps {
  interiorId: InteriorId;
  playerCash: number;
  unlockedVehicles: VehicleId[];
  rentedVehicles?: VehicleId[];
  selectedVehicle: VehicleId;
  unlockedWeapons?: WeaponId[];
  selectedWeapon?: WeaponId;
  weaponAmmo?: Partial<Record<WeaponId, number>>;
  vehicleCustomizations?: VehicleCustomizationMap;
  activeVehicleHealth?: number;
  isMechanic?: boolean;
  onRestAtHome: () => void;
  onBarberService: (cost: number, respectGain: number) => void;
  onBuyDirectProduct: (productId: ProductId, cost: number, respectGain: number) => void;
  onSpawnGarageVehicle: (vehicleId: VehicleId) => void;
  onRentVehicle?: (vehicleId: VehicleId, rentPrice: number) => void;
  onPurchaseVehicle?: (vehicleId: VehicleId, price: number) => void;
  onCustomizeVehicle?: (vehicleId: VehicleId, next: VehicleCustomization, cost: number) => void;
  onRepairVehicle?: (cost: number) => void;
  onSelectWeapon?: (weaponId: WeaponId) => void;
  onPurchaseWeapon?: (weaponId: WeaponId, price: number) => void;
  onBuyAmmo?: (weaponId: WeaponId, cost: number, amount: number) => void;
  playerRole?: RoleId;
  onSalaryReward?: (salary: number, customer: string, store: string) => void;
  onClose: () => void;
}

export function BuildingActivityModal({
  interiorId,
  playerCash,
  unlockedVehicles,
  rentedVehicles = [],
  selectedVehicle,
  unlockedWeapons = ['yumruk'],
  selectedWeapon = 'yumruk',
  weaponAmmo = {},
  vehicleCustomizations = {},
  activeVehicleHealth = 100,
  isMechanic = false,
  onRestAtHome,
  onBarberService,
  onBuyDirectProduct,
  onSpawnGarageVehicle,
  onRentVehicle,
  onPurchaseVehicle,
  onCustomizeVehicle,
  onRepairVehicle,
  onSelectWeapon,
  onPurchaseWeapon,
  onBuyAmmo,
  playerRole = 'polat',
  onSalaryReward,
  onClose,
}: BuildingActivityModalProps) {
  const [garageTab, setGarageTab] = useState<'repair' | 'customize' | 'fleet'>('repair');

  // Concrete Plant PC & Apartment Construction States
  const [concreteTab, setConcreteTab] = useState<'batch' | 'apartment' | 'fleet'>('batch');
  const [selectedRecipe, setSelectedRecipe] = useState<'c25' | 'c30' | 'c35'>('c30');
  const [isMixing, setIsMixing] = useState(false);
  const [mixerLoaded, setMixerLoaded] = useState(false);
  const [apartmentPhase, setApartmentPhase] = useState(1);
  const [concreteNotice, setConcreteNotice] = useState<string | null>(null);

  // Mosque 2-Prayer States (Öğle ve İkindi, 2'şer rekat)
  const [prayerVakit, setPrayerVakit] = useState<'ogle' | 'ikindi' | null>(null);
  const [prayerStep, setPrayerStep] = useState(0);
  const [prayerDone, setPrayerDone] = useState(false);

  const PRAYER_STEPS = [
    {
      rakat: 1,
      title: '1. Rekat — Niyet & İftitah Tekbiri',
      arabic: 'Allâhu Ekber',
      desc: 'Eller kulak hizasına kaldırılır, kalben 2 rekat farz namaza niyet edilip iftitah tekbiri alınır.',
      roleNote: playerRole === 'lutfi'
        ? 'İmam Lütfi olarak cemaate yüksek sesle tekbir getiriyorsun: "Allâhu Ekber!"'
        : 'İmam Lütfi tekbir getirir, cemaatle birlikte iftitah tekbiri alıp kıyama durursun.',
    },
    {
      rakat: 1,
      title: '1. Rekat — Kıyam, Fatiha & Zammı Sure',
      arabic: 'Bismillâhirrahmânirrahîm. Elhamdü lillâhi rabbil\'âlemîn...',
      desc: 'Kıyamda huşu ve sükunetle durulur, Fatiha ve ardından zammı sure okunur.',
      roleNote: playerRole === 'lutfi'
        ? 'İmam Lütfi olarak Fatiha ve zammı sureyi cehren (sesli) tilavet ediyorsun.'
        : 'İmam Lütfi Fatiha ve sureyi okur, cemaat huşu ile dinler ve "Âmîn" der.',
    },
    {
      rakat: 1,
      title: '1. Rekat — Rükû & Kavme (Doğrulma)',
      arabic: 'Subhâne Rabbiye\'l-Azîm (3x) — Semiallâhu limen hamideh',
      desc: 'Rükûya eğilinir, 3 kez Azim olan Allah tesbih edilir ve doğrulunur.',
      roleNote: playerRole === 'lutfi'
        ? 'Rükûdan doğrulurken "Semiallâhu limen hamideh" dersin, cemaat "Rabbenâ leke\'l-hamd" der.'
        : 'İmam Lütfi ile birlikte rükûya varırsın ve "Rabbenâ leke\'l-hamd" diyerek doğrulursun.',
    },
    {
      rakat: 1,
      title: '1. Rekat — İki Secde & 2. Rekata Doğrulma',
      arabic: 'Subhâne Rabbiye\'l-A\'lâ (3x)',
      desc: 'Alın secdeye konur, Yüceler Yücesi Allah tesbih edilir. İki secde tamamlanır.',
      roleNote: playerRole === 'lutfi'
        ? 'Tekbirle secdeye varırsın, cemaat secdeye iner ve ardından 2. rekata kalkılır.'
        : 'İmam Lütfi\'ye uyarak iki secdeyi tamamlayıp 2. rekata kıyama doğrulursun.',
    },
    {
      rakat: 2,
      title: '2. Rekat — Kıyam & İhlas Suresi',
      arabic: 'Kul hüvallâhü ehad. Allâhüssamed. Lem yelid ve lem yûled...',
      desc: '2. rekatta kıyama durulur, Fatiha ve İhlas suresi okunur.',
      roleNote: playerRole === 'lutfi'
        ? 'İmam Lütfi olarak 2. rekat kıraatini tamamlarsın; camide huşu hakimdir.'
        : 'İmam Lütfi\'nin tilavetiyle kalpler sükun bulur, huşuyla dinlenir.',
    },
    {
      rakat: 2,
      title: '2. Rekat — Rükû & Doğrulma',
      arabic: 'Subhâne Rabbiye\'l-Azîm (3x) — Rabbenâ leke\'l-hamd',
      desc: '2. rekat rükûsu eda edilir ve huşu içinde doğrulunur.',
      roleNote: playerRole === 'lutfi'
        ? 'Cemaatle birlikte rükûya varır ve secdelere geçmek üzere doğrulursun.'
        : 'İmam Lütfi ile birlikte rükûdan doğrulursun.',
    },
    {
      rakat: 2,
      title: '2. Rekat — Secdeler & Ka\'de-i Âhire (Son Oturuş)',
      arabic: 'Ettehiyyâtü lillâhi ve\'s-salavâtü ve\'t-tayyibât...',
      desc: 'Diz çöküp Tahiyyat, Salli-Barik ve Rabbena duaları okunur.',
      roleNote: playerRole === 'lutfi'
        ? 'İmam Lütfi olarak cemaatle son oturuşta teşehhüt ve salavat dualarını okursun.'
        : 'İmam Lütfi\'nin arkasında diz çöküp dualarını huşu ile okursun.',
    },
    {
      rakat: 2,
      title: '2. Rekat — Selam & Dua',
      arabic: 'Es-selâmu aleykum ve rahmetullâh',
      desc: 'Önce sağa, sonra sola selam verilerek iki rekatlık namaz ikmal edilir.',
      roleNote: playerRole === 'lutfi'
        ? 'Sağa ve sola selam vererek namazı tamamlarsın: "Es-selâmu aleykum ve rahmetullâh". Cemaat de selam verir.'
        : 'İmam Lütfi selam verir, sen de sağa ve sola selam vererek namazı tamamlarsın.',
    },
  ];

  const renderContent = () => {
    if (interiorId === 'ev_1') {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <BedDouble className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Konut Dairesi — Dinlenme</h3>
              <p className="text-xs text-slate-400">
                Kısa bir mola vererek tüm yorgunluğunu at, can ve enerjini %100 seviyesine çıkar.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playMissionSuccess();
              onRestAtHome();
              onClose();
            }}
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Dinlen ve Can / Enerjiyi Yenile (%100)
          </button>
        </div>
      );
    }

    if (interiorId === 'saglik_ocagi') {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-red-400">
            <HeartPulse className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Sağlık Ocağı — Acil Tedavi</h3>
              <p className="text-xs text-slate-400">
                Doktor Zeynep tarafından muayene edil ve can değerini anında %100 seviyesine yükselt.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playMissionSuccess();
              onRestAtHome();
              onClose();
            }}
            className="w-full rounded-xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-400"
          >
            Ücretsiz Tedavi Ol (+100 Can & Enerji)
          </button>
        </div>
      );
    }

    if (interiorId === 'cami') {
      const isLutfi = playerRole === 'lutfi';
      const curStep = PRAYER_STEPS[prayerStep];

      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-emerald-400">
            <BookOpen className="h-7 w-7 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-white">Merkez Ulu Camii — İmam Lütfi</h3>
              <p className="text-xs text-slate-300">
                Günde iki vakit namaz (Öğle & İkindi) — İkişer rekat farz namazı cemaatle eda et.
              </p>
            </div>
          </div>

          {!prayerVakit && !prayerDone && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-emerald-200">1. Vakit: Öğle Namazı</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    2 Rekat Farz
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  {isLutfi
                    ? 'İmam Lütfi olarak mihrapta saf tutan cemaatin önüne geç ve 2 rekatlık öğle farzını kıldır.'
                    : 'İmam Lütfi mihrapta cemaatin önüne geçer. Tekbir getirip 2 rekatlık farz namaza dur.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPrayerVakit('ogle');
                    setPrayerStep(0);
                    soundEngine.playCashReward();
                  }}
                  className="w-full mt-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isLutfi ? 'Öğle Namazını Kıldır (2 Rekat)' : 'Öğle Namazına Dur (2 Rekat)'}
                </button>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-amber-200">2. Vakit: İkindi Namazı</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    2 Rekat Farz
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  {isLutfi
                    ? 'İkindi vakti camide toplanan mahalle cemaatine mihraptan 2 rekatlık farzı kıldır.'
                    : 'İkindi ezanı sonrası İmam Lütfi\'nin arkasında saf tut ve 2 rekat namazı huşu ile kıl.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPrayerVakit('ikindi');
                    setPrayerStep(0);
                    soundEngine.playCashReward();
                  }}
                  className="w-full mt-1 rounded-lg bg-amber-600 hover:bg-amber-500 py-2 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isLutfi ? 'İkindi Namazını Kıldır (2 Rekat)' : 'İkindi Namazına Dur (2 Rekat)'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playMissionSuccess();
                  onBarberService(0, 15);
                  onRestAtHome();
                  onClose();
                }}
                className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 text-xs font-semibold text-slate-300 transition-colors"
              >
                Avluda Dinlen & Kitaplıktan Faydalan (+15 İtibar)
              </button>
            </div>
          )}

          {prayerVakit && !prayerDone && (
            <div className="space-y-3">
              {/* Vakit & Progress Bar */}
              <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                <span>
                  {prayerVakit === 'ogle' ? 'Öğle Namazı' : 'İkindi Namazı'} · {curStep.rakat}. Rekat
                </span>
                <span className="font-mono-num text-[11px] text-slate-300">
                  Adım {prayerStep + 1} / {PRAYER_STEPS.length}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${((prayerStep + 1) / PRAYER_STEPS.length) * 100}%` }}
                />
              </div>

              {/* Rakat Prayer Step Card */}
              <div className="rounded-2xl border border-emerald-500/35 bg-[#17202C] p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {curStep.title}
                </div>
                <div className="text-sm font-semibold text-amber-200 font-mono italic">
                  "{curStep.arabic}"
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {curStep.desc}
                </p>
                <div className="pt-1 text-[11px] text-emerald-300/90 font-medium border-t border-white/5">
                  🕌 {curStep.roleNote}
                </div>
              </div>

              {/* Step Navigation Buttons for Imam Lütfi & Cemaat */}
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: 'Tekbir', idx: 0 },
                    { label: 'Kıraat', idx: 1 },
                    { label: 'Rükû', idx: 2 },
                    { label: 'Secde', idx: 3 },
                    { label: '2. Kıraat', idx: 4 },
                    { label: '2. Rükû', idx: 5 },
                    { label: 'Oturuş', idx: 6 },
                    { label: 'Selam', idx: 7 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPrayerStep(btn.idx);
                      }}
                      className={`rounded-lg py-1.5 text-[10px] font-bold border transition-all ${
                        prayerStep === btn.idx
                          ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                          : prayerStep > btn.idx
                            ? 'bg-emerald-950/60 border-emerald-600/40 text-emerald-300'
                            : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {prayerStep < PRAYER_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPrayerStep((s) => s + 1);
                    }}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all"
                  >
                    <span>
                      {isLutfi ? 'Tuşa Bas: Sonraki Rükne Geç' : 'Allâhu Ekber — Sonraki Rükne Geç'}
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMissionSuccess();
                      setPrayerDone(true);
                      onBarberService(0, 35);
                      onRestAtHome();
                    }}
                    className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 py-3 text-xs font-bold text-slate-950 flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-950" />
                    <span>Selam Ver & Namazı İkmal Et</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {prayerDone && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 space-y-3 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <div>
                <h4 className="text-base font-bold text-white">
                  Allah Kabul Etsin!
                </h4>
                <p className="text-xs text-emerald-200 mt-1">
                  İmam Lütfi riyasetinde 2 rekatlık {prayerVakit === 'ogle' ? 'Öğle' : 'İkindi'} farz namazı huşu ile eda edildi.
                </p>
              </div>
              <div className="py-2 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-amber-300 font-semibold space-y-0.5">
                <div>❤️ Can ve Enerji %100 Yenilendi</div>
                <div>⭐ +35 Mahalle Dayanışma & İtibar Puanı</div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-bold text-white transition-colors"
              >
                Camiden Çık
              </button>
            </div>
          )}
        </div>
      );
    }

    if (interiorId === 'berber') {
      const cost = 180;
      const canAfford = playerCash >= cost;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-sky-400">
            <Scissors className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Yozgat Berber — Klasik Bakım</h3>
              <p className="text-xs text-slate-400">
                Saç & sakal tıraşı yaptır. Anında +18 İtibar ve +30 Enerji kazan.
              </p>
            </div>
          </div>
          <button
            disabled={!canAfford}
            onClick={() => {
              soundEngine.playMissionSuccess();
              onBarberService(cost, 18);
              onClose();
            }}
            className="w-full rounded-xl bg-sky-500 py-3 text-sm font-bold text-slate-950 disabled:opacity-40 hover:bg-sky-400"
          >
            Bakım Yaptır ({formatTurkishCash(cost)})
          </button>
        </div>
      );
    }

    if (interiorId === 'restoran') {
      const cost = 240;
      const canAfford = playerCash >= cost;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-orange-400">
            <UtensilsCrossed className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Tez Ocakbaşı — Sıcak Menü</h3>
              <p className="text-xs text-slate-400">
                Özel İskender Menü paketini çantana ekle (tüketildiğinde +60 Enerji ve can yeniler).
              </p>
            </div>
          </div>
          <button
            disabled={!canAfford}
            onClick={() => {
              soundEngine.playClick();
              onBuyDirectProduct('doner', cost, 5);
              onClose();
            }}
            className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-slate-950 disabled:opacity-40 hover:bg-orange-400"
          >
            İskender Menü Al ({formatTurkishCash(cost)})
          </button>
        </div>
      );
    }

    if (interiorId === 'tavukcu') {
      const poultryItems = STORE_PRODUCTS.filter((p) => p.category === 'tavuk');
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-amber-400">
            <ShoppingBag className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Pazar — Muammer Tavukçu</h3>
              <p className="text-xs text-slate-400">
                Üstü kel, yanları saçlı Muammer Ustanın tezgahından taze köy tavuğu al!
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {poultryItems.map((item) => (
              <button
                key={item.id}
                disabled={playerCash < item.basePrice}
                onClick={() => {
                  soundEngine.playCashReward();
                  onBuyDirectProduct(item.id, item.basePrice, 4);
                }}
                className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#171E2B] px-3.5 py-2.5 text-left hover:border-amber-400 disabled:opacity-40"
              >
                <div>
                  <div className="text-sm font-bold text-white">{item.name}</div>
                  <div className="text-xs text-emerald-400">
                    +{item.energyRestore} Enerji · {item.unit}
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-amber-400">
                  {formatTurkishCash(item.basePrice)}
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (interiorId === 'oto_galeri') {
      const catalog = VEHICLES.filter((v) => v.showroomVisible);
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sky-400">
            <Car className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Tez Oto Galeri</h3>
              <p className="text-xs text-slate-400">
                Cüzdan: <span className="text-emerald-400 font-mono">{formatTurkishCash(playerCash)}</span> ·
                Yeni araç satın al veya garajdan çıkar.
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-200">
            <strong>5 otomobil</strong>, <strong>3 motosiklet</strong> ve kiralanıp satın alınabilen <strong>traktör &amp; biçerdöverler</strong>! Satın aldığın araç başka araç olmadan <strong>doğrudan Oto Galeri önünde</strong> teslim edilir.
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {catalog.map((veh) => {
              const owned = unlockedVehicles.includes(veh.id);
              const rented = rentedVehicles.includes(veh.id);
              const isFarm = Boolean(veh.farmMachine);
              const rentPrice = veh.rentPrice ?? 500;
              const canAfford = playerCash >= veh.price;
              const canAffordRent = playerCash >= rentPrice;
              return (
                <div
                  key={veh.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-[#171E2B] px-3.5 py-2.5"
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-sm font-bold text-white truncate">{veh.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {veh.category}
                      {isFarm && !owned && !rented && (
                        <span className="ml-1.5 text-amber-300">· Önce kirala</span>
                      )}
                      {isFarm && !owned && rented && (
                        <span className="ml-1.5 text-emerald-300">· Kiralandı</span>
                      )}
                    </div>
                  </div>
                  {owned ? (
                    <button
                      onClick={() => {
                        soundEngine.playMissionSuccess();
                        onSpawnGarageVehicle(veh.id);
                        onClose();
                      }}
                      className="shrink-0 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30"
                    >
                      Kapıda Çıkar
                    </button>
                  ) : isFarm && !rented ? (
                    <button
                      disabled={!canAffordRent || !onRentVehicle}
                      onClick={() => {
                        soundEngine.playCashReward();
                        onRentVehicle?.(veh.id, rentPrice);
                      }}
                      className="shrink-0 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-35 hover:bg-sky-400"
                    >
                      Kirala ({formatTurkishCash(rentPrice)})
                    </button>
                  ) : isFarm && rented ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          soundEngine.playMissionSuccess();
                          onSpawnGarageVehicle(veh.id);
                          onClose();
                        }}
                        className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Kapıda Çıkar
                      </button>
                      <button
                        disabled={!canAfford || !onPurchaseVehicle}
                        onClick={() => {
                          soundEngine.playCashReward();
                          onPurchaseVehicle?.(veh.id, veh.price);
                          onClose();
                        }}
                        className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 disabled:opacity-35 hover:bg-amber-400"
                      >
                        Satın Al ({formatTurkishCash(veh.price)})
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={!canAfford || !onPurchaseVehicle}
                      onClick={() => {
                        soundEngine.playCashReward();
                        onPurchaseVehicle?.(veh.id, veh.price);
                        onClose();
                      }}
                      className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-35 hover:bg-amber-400"
                    >
                      {formatTurkishCash(veh.price)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (interiorId === 'butik') {
      const cost = 190;
      const canAfford = playerCash >= cost;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-violet-400">
            <ShoppingBag className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Köşe Butik — Aksesuar & Bakım</h3>
              <p className="text-xs text-slate-400">
                Özel bakım & stil setini satın al, çantana ekle ve +12 İtibar kazan.
              </p>
            </div>
          </div>
          <button
            disabled={!canAfford}
            onClick={() => {
              soundEngine.playClick();
              onBuyDirectProduct('bakim_paketi', cost, 12);
              onClose();
            }}
            className="w-full rounded-xl bg-violet-500 py-3 text-sm font-bold text-white disabled:opacity-40 hover:bg-violet-400"
          >
            Bakım Seti Satın Al ({formatTurkishCash(cost)})
          </button>
        </div>
      );
    }

    if (interiorId === 'garaj') {
      const roundedHealth = Math.round(activeVehicleHealth);
      const needsRepair = roundedHealth < 98;
      const rawCost = Math.max(120, Math.round((100 - roundedHealth) * 6));
      const repairCost = isMechanic ? 0 : rawCost;
      const canRepair = needsRepair && playerCash >= repairCost;

      const activeDef = VEHICLES.find((v) => v.id === selectedVehicle) ?? VEHICLES[0];
      const isCarOrSuv = activeDef.vehicleClass === 'car' || activeDef.vehicleClass === 'suv';
      const currentCust: VehicleCustomization = vehicleCustomizations[selectedVehicle] ?? {
        color: activeDef.colorPrimary,
        engineLevel: 1,
        brakeLevel: 1,
        handlingLevel: 1,
        bodyKit: 0,
      };
      const paintCost = isMechanic ? 150 : 450;
      const bodyKitCost = isMechanic ? 250 : 650;
      const upgradeCost = isMechanic ? 400 : 950;

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-amber-400">
            <Wrench className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Erdem Oto Servis & Modifiye</h3>
              <p className="text-xs text-slate-400">
                {activeDef.name} · Bakiye:{' '}
                <span className="font-mono text-emerald-400">{formatTurkishCash(playerCash)}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#0D1118] p-1 border border-slate-800">
            {[
              { id: 'repair', label: 'Tamir' },
              { id: 'customize', label: 'Boya & Modifiye' },
              { id: 'fleet', label: 'Garaj Filosu' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGarageTab(t.id as 'repair' | 'customize' | 'fleet')}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  garageTab === t.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {garageTab === 'repair' && (
            <div className="rounded-xl border border-slate-700 bg-[#171E2B] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-semibold">Aktif Araç Dayanıklılığı</span>
                <span
                  className={`font-mono font-bold ${
                    roundedHealth > 60
                      ? 'text-emerald-400'
                      : roundedHealth > 30
                        ? 'text-amber-400'
                        : 'text-red-400'
                  }`}
                >
                  %{roundedHealth}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    roundedHealth > 60
                      ? 'bg-emerald-500'
                      : roundedHealth > 30
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.max(4, roundedHealth)}%` }}
                />
              </div>
              {onRepairVehicle && (
                <button
                  type="button"
                  disabled={!canRepair}
                  onClick={() => {
                    soundEngine.playMissionSuccess();
                    onRepairVehicle(repairCost);
                  }}
                  className="w-full rounded-lg bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-40 hover:bg-emerald-400"
                >
                  {needsRepair
                    ? isMechanic
                      ? 'Erdem Oto Servis Onarımı (Ücretsiz)'
                      : `Hasarı Tamir Et (${formatTurkishCash(repairCost)})`
                    : 'Araç Durumu Mükemmel (%100)'}
                </button>
              )}
            </div>
          )}

          {garageTab === 'customize' && onCustomizeVehicle && (
            !isCarOrSuv ? (
              <div className="rounded-xl border border-amber-500/40 bg-[#171E2B] p-4 space-y-2 text-center">
                <div className="text-sm font-bold text-amber-300">{activeDef.name}</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Hız, motor ve görünüm modifiyesi sadece <span className="font-bold text-white">otomobil ve SUV</span> araçlara uygulanır.
                </p>
                <p className="text-[11px] text-slate-400">
                  Modifiye yapmak için <span className="text-amber-400 font-semibold">Garaj Filosu</span> sekmesinden bir otomobil veya SUV seç.
                </p>
              </div>
            ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              <div className="rounded-xl border border-slate-700 bg-[#171E2B] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Paintbrush className="h-3.5 w-3.5 text-amber-400" />
                    Kaporta Boyası
                  </span>
                  <span className="font-mono text-amber-400">{formatTurkishCash(paintCost)}</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {CUSTOMIZATION_COLORS.map((col) => {
                    const isSelected = currentCust.color.toUpperCase() === col.hex.toUpperCase();
                    return (
                      <button
                        key={col.hex}
                        type="button"
                        disabled={playerCash < paintCost || isSelected}
                        onClick={() => {
                          soundEngine.playToolWork();
                          onCustomizeVehicle(
                            selectedVehicle,
                            { ...currentCust, color: col.hex },
                            paintCost
                          );
                        }}
                        title={col.name}
                        className={`h-8 rounded-lg border-2 transition ${
                          isSelected ? 'border-amber-400 scale-105' : 'border-slate-600'
                        }`}
                        style={{ backgroundColor: col.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#171E2B] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span>Dış Görünüm / Bodykit</span>
                  <span className="font-mono text-amber-400">{formatTurkishCash(bodyKitCost)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { kit: 0, label: 'Standart', desc: 'Fabrika' },
                    { kit: 1, label: 'Spor Aero', desc: 'Splitter & Ek' },
                    { kit: 2, label: 'Yarış GT', desc: 'Kanat & 4 Egzoz' },
                  ].map((opt) => {
                    const activeKit = (currentCust.bodyKit ?? 0) === opt.kit;
                    const cost = opt.kit === 0 ? 0 : bodyKitCost;
                    return (
                      <button
                        key={opt.kit}
                        type="button"
                        disabled={activeKit || playerCash < cost}
                        onClick={() => {
                          soundEngine.playToolWork();
                          onCustomizeVehicle(
                            selectedVehicle,
                            { ...currentCust, bodyKit: opt.kit },
                            cost
                          );
                        }}
                        className={`rounded-lg border px-2 py-2 text-center transition disabled:opacity-50 ${
                          activeKit
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-600 bg-slate-900/60 text-slate-200 hover:border-amber-400/60'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{opt.label}</div>
                        <div className="text-[10px] text-slate-400">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                {[
                  {
                    key: 'engineLevel' as const,
                    label: 'Motor & Egzoz Gücü',
                    sub: (lvl: number) =>
                      lvl === 1
                        ? 'Sv.1 Standart · Normal Egzoz'
                        : lvl === 2
                          ? 'Sv.2 Turbo Spor · +%20 Hız & Çatırtı'
                          : 'Sv.3 Süper / W16 · +%40 Hız & Patlama Sesi',
                  },
                  {
                    key: 'brakeLevel' as const,
                    label: 'Spor Fren Balatası',
                    sub: (lvl: number) => `Seviye ${lvl}/3`,
                  },
                  {
                    key: 'handlingLevel' as const,
                    label: 'Süspansiyon & Yol Tutuş',
                    sub: (lvl: number) => `Seviye ${lvl}/3`,
                  },
                ].map((upg) => {
                  const lvl = currentCust[upg.key];
                  const isMax = lvl >= 3;
                  return (
                    <div
                      key={upg.key}
                      className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#171E2B] px-3 py-2"
                    >
                      <div className="pr-2">
                        <div className="text-xs font-bold text-white">{upg.label}</div>
                        <div className="text-[11px] text-amber-400">{upg.sub(lvl)}</div>
                      </div>
                      <button
                        type="button"
                        disabled={isMax || playerCash < upgradeCost}
                        onClick={() => {
                          soundEngine.playMissionSuccess();
                          onCustomizeVehicle(
                            selectedVehicle,
                            { ...currentCust, [upg.key]: Math.min(3, lvl + 1) },
                            upgradeCost
                          );
                        }}
                        className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-35 hover:bg-amber-400"
                      >
                        {isMax ? 'Maksimum' : `Yükselt (${formatTurkishCash(upgradeCost)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            )
          )}

          {garageTab === 'fleet' && (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {VEHICLES.filter((v) => unlockedVehicles.includes(v.id)).map((veh) => (
                <button
                  key={veh.id}
                  onClick={() => {
                    soundEngine.playMissionSuccess();
                    onSpawnGarageVehicle(veh.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                    selectedVehicle === veh.id
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-[#171E2B] text-white hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold">{veh.name}</div>
                    <div className="text-xs text-slate-400">{veh.category}</div>
                  </div>
                  <span className="text-xs font-bold text-amber-400">Servis Önüne Çıkar</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (interiorId === 'silahci') {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-amber-400">
            <Crosshair className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Tez Av & Silah Bayii</h3>
              <p className="text-xs text-slate-400">
                Cüzdan: <span className="font-mono text-emerald-400">{formatTurkishCash(playerCash)}</span>{' '}
                · Ruhsatlı ekipman ve mühimmat satın al.
              </p>
            </div>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {WEAPONS.filter((w) => w.id !== 'yumruk').map((weapon) => {
              const owned = unlockedWeapons.includes(weapon.id);
              const isEquipped = selectedWeapon === weapon.id;
              const ammo = weaponAmmo[weapon.id] ?? 0;
              const canBuyWeapon = playerCash >= weapon.price;
              const canBuyAmmo = playerCash >= weapon.ammoPrice;

              return (
                <div
                  key={weapon.id}
                  className={`rounded-xl border p-3 ${
                    isEquipped
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-slate-700 bg-[#171E2B]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{weapon.name}</span>
                        {isEquipped && (
                          <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                            KUŞANILDI
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {weapon.category} · Hasar {weapon.damage}
                        {!weapon.isMelee && ` · Mermi: ${ammo}`}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{weapon.description}</div>
                    </div>

                    {!owned ? (
                      <button
                        type="button"
                        disabled={!canBuyWeapon || !onPurchaseWeapon}
                        onClick={() => {
                          soundEngine.playCashReward();
                          onPurchaseWeapon?.(weapon.id, weapon.price);
                        }}
                        className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-35 hover:bg-amber-400"
                      >
                        {formatTurkishCash(weapon.price)}
                      </button>
                    ) : (
                      <div className="flex flex-col gap-1.5 shrink-0 items-end">
                        {!isEquipped && onSelectWeapon && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playReload();
                              onSelectWeapon(weapon.id);
                            }}
                            className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                          >
                            Kuşan
                          </button>
                        )}
                        {!weapon.isMelee && onBuyAmmo && (
                          <button
                            type="button"
                            disabled={!canBuyAmmo}
                            onClick={() => {
                              soundEngine.playReload();
                              onBuyAmmo(weapon.id, weapon.ammoPrice, weapon.magSize);
                            }}
                            className="rounded-lg bg-sky-500/20 border border-sky-400/40 px-2.5 py-1 text-[11px] font-bold text-sky-200 disabled:opacity-35 hover:bg-sky-500/30"
                          >
                            +{weapon.magSize} Mermi ({formatTurkishCash(weapon.ammoPrice)})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (interiorId === 'beton_santrali') {
      const APARTMENT_STAGES = [
        {
          stage: 1,
          name: '1. Aşama: Temel Kazısı & Radye Beton Dökümü',
          desc: 'Ekskavatör ile açılan temel çukuruna C35 radye temel betonu dökülür, demir donatılar bağlanır.',
          reward: 18500,
          progress: 25,
        },
        {
          stage: 2,
          name: '2. Aşama: Zemin & 1. Kat Taşıyıcı Kolonlar',
          desc: 'Hazır beton mikseri ile zemin kat dükkanları ve 1. kat dairelerinin taşıyıcı kolon/perde betonu basılır.',
          reward: 22000,
          progress: 50,
        },
        {
          stage: 3,
          name: '3. Aşama: 2. ve 3. Kat Tabliyeleri & Merdivenler',
          desc: '3+1 lüks daire tabliyeleri döşenir, mikserin pompası ile kat betonu dökülüp mastarlanır.',
          reward: 26500,
          progress: 75,
        },
        {
          stage: 4,
          name: '4. Aşama: 4. Kat Dubleks & Çatı Terası',
          desc: 'Apartmanın son kat betonu, çatı terası ve dış cephe sıva aşaması başarıyla tamamlanır.',
          reward: 35000,
          progress: 100,
        },
      ];

      const curStage = APARTMENT_STAGES[Math.min(apartmentPhase - 1, 3)];

      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <Factory className="h-7 w-7 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-white">Hazır Beton Santrali & Şantiye Konteyneri</h3>
              <p className="text-xs text-slate-300">
                Santral PC Terminali — Çimento siloları, mikser dolumu ve 4 katlı apartman inşaatı.
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900/90 p-1 border border-slate-700/60">
            <button
              type="button"
              onClick={() => setConcreteTab('batch')}
              className={`rounded-lg py-1.5 text-[11px] font-bold transition-all flex items-center justify-center gap-1 ${
                concreteTab === 'batch'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>PC Karışım</span>
            </button>
            <button
              type="button"
              onClick={() => setConcreteTab('apartment')}
              className={`rounded-lg py-1.5 text-[11px] font-bold transition-all flex items-center justify-center gap-1 ${
                concreteTab === 'apartment'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Apartman İnşaatı</span>
            </button>
            <button
              type="button"
              onClick={() => setConcreteTab('fleet')}
              className={`rounded-lg py-1.5 text-[11px] font-bold transition-all flex items-center justify-center gap-1 ${
                concreteTab === 'fleet'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Şantiye Filosu</span>
            </button>
          </div>

          {concreteNotice && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{concreteNotice}</span>
            </div>
          )}

          {/* Tab 1: PC Silo Karışım & Mikser Dolumu */}
          {concreteTab === 'batch' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-700 bg-[#161D29] p-3 space-y-2.5">
                <div className="text-xs font-bold text-amber-300 flex items-center justify-between">
                  <span>Beton Reçetesi Seçimi (PC Konsolu)</span>
                  <span className="text-[10px] text-slate-400">9 m³ Mikser Kapasitesi</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'c25', label: 'C25 Konut', mix: '%30 Çim. / %45 Agr.', cost: 650 },
                    { id: 'c30', label: 'C30 Apartman', mix: '%35 Çim. / %40 Agr.', cost: 1100 },
                    { id: 'c35', label: 'C35 Radye', mix: '%40 Çim. / %35 Agr.', cost: 1650 },
                  ].map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedRecipe(rec.id as 'c25' | 'c30' | 'c35')}
                      className={`rounded-xl border p-2 text-left transition-all ${
                        selectedRecipe === rec.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-bold">{rec.label}</div>
                      <div className="text-[10px] text-slate-400">{rec.mix}</div>
                      <div className="text-[11px] font-mono-num font-bold text-amber-300 mt-1">
                        {formatTurkishCash(rec.cost)}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-slate-300 pt-1 border-t border-white/5">
                  <div className="rounded-lg bg-black/40 p-1.5">
                    <div className="text-slate-400 font-medium">Çimento Silosu</div>
                    <div className="font-mono-num font-bold text-emerald-400 mt-0.5">%94 Dolu</div>
                  </div>
                  <div className="rounded-lg bg-black/40 p-1.5">
                    <div className="text-slate-400 font-medium">Agrega Bunkeri</div>
                    <div className="font-mono-num font-bold text-emerald-400 mt-0.5">%88 Dolu</div>
                  </div>
                  <div className="rounded-lg bg-black/40 p-1.5">
                    <div className="text-slate-400 font-medium">Su & Katkı Tankı</div>
                    <div className="font-mono-num font-bold text-emerald-400 mt-0.5">%96 Dolu</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMixing}
                  onClick={() => {
                    setIsMixing(true);
                    soundEngine.playCashReward();
                    setTimeout(() => {
                      setIsMixing(false);
                      setMixerLoaded(true);
                      setConcreteNotice('Taze harç hazır! Mercedes-Benz Arocs mikser kazanına 9 m³ beton yüklendi.');
                      soundEngine.playMissionSuccess();
                    }, 1800);
                  }}
                  className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 py-3 text-xs font-bold text-slate-950 flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 transition-all"
                >
                  <Monitor className="w-4 h-4" />
                  <span>
                    {isMixing
                      ? 'Silo Konveyörü Çalışıyor & Mikser Dolduruluyor...'
                      : mixerLoaded
                        ? 'Mikser Dolu (%100) — Tekrar Doldur'
                        : 'PC ile Mikser Kazanını Doldur (9 m³)'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 2: 4 Katlı Apartman İnşaatı */}
          {concreteTab === 'apartment' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/35 bg-[#161D29] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-amber-300">Yenişehir 4 Katlı Apartman Projesi</div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    Aşama {apartmentPhase} / 4
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>İnşaat İlerlemesi</span>
                    <span className="font-mono-num text-amber-300">%{curStage.progress}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{ width: `${curStage.progress}%` }}
                    />
                  </div>
                </div>

                {/* Current Stage Card */}
                <div className="rounded-xl bg-black/40 border border-white/5 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <HardHat className="w-4 h-4 text-amber-400" />
                    <span>{curStage.name}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {curStage.desc}
                  </p>
                  <div className="text-[11px] font-bold text-emerald-300 pt-1">
                    Hakediş Ödülü: +{formatTurkishCash(curStage.reward)} & +40 İtibar
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMissionSuccess();
                    onSalaryReward?.(curStage.reward, 'Şantiye Müteahhidi', 'Beton Santrali');
                    onBarberService(0, 40);
                    const nextPhase = apartmentPhase >= 4 ? 1 : apartmentPhase + 1;
                    setApartmentPhase(nextPhase);
                    setConcreteNotice(
                      apartmentPhase >= 4
                        ? 'Tebrikler! 4 Katlı Lüks Apartman İnşaatı başarıyla tamamlandı. +35.000 ₺ büyük prim ödendi!'
                        : `${curStage.name} başarıyla tamamlandı! Kat yükseltildi.`
                    );
                  }}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-3 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <Building2 className="w-4 h-4" />
                  <span>
                    {apartmentPhase >= 4
                      ? 'Çatıyı Tamamla & Apartmanı Teslim Et'
                      : 'Şantiyeye Beton Dök & Katı İnşa Et'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 3: Şantiye Araç Filosu */}
          {concreteTab === 'fleet' && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300 mb-1">
                Beton Santral Operatörü Makine Parkı (Sahaya Çıkart):
              </div>
              {[
                {
                  id: 'beton_mikseri' as VehicleId,
                  name: 'Mercedes-Benz Arocs Hazır Beton Mikseri',
                  desc: '4 dingilli ağır hizmet şantiyeler arası beton döküm aracı',
                  badge: '9 m³ Dönen Kazan',
                },
                {
                  id: 'ekskavator' as VehicleId,
                  name: 'Paletli Ağır Ekskavatör (Kepçe)',
                  desc: 'Hafriyat, temel kazısı ve toprak yükleme makinesi',
                  badge: 'Hidrolik Kova',
                },
                {
                  id: 'damperli_kamyon' as VehicleId,
                  name: 'BMC / Mercedes Damperli Ağır Kamyon',
                  desc: 'Agrega, çakıl, kum ve moloz hafriyat nakliyesi',
                  badge: 'Ağır Damper',
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playMissionSuccess();
                    onSpawnGarageVehicle(m.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#161D29] hover:border-amber-400 p-3 text-left transition-all"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-amber-400" />
                      <span>{m.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{m.desc}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      {m.badge}
                    </span>
                    <div className="text-[10px] text-amber-400 font-bold mt-1">Sahaya Sür →</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#11161F] p-5 text-slate-100 shadow-2xl relative">
        <button
          onClick={onClose}
          className="sticky float-right rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
        {renderContent()}
      </div>
    </div>
  );
}
