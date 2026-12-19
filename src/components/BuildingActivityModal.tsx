import { useState } from 'react';
import {
  BedDouble,
  Car,
  Crosshair,
  HeartPulse,
  Paintbrush,
  Scissors,
  ShoppingBag,
  Sparkles,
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
  onClose,
}: BuildingActivityModalProps) {
  const [garageTab, setGarageTab] = useState<'repair' | 'customize' | 'fleet'>('repair');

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
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-emerald-400">
            <Sparkles className="h-7 w-7" />
            <div>
              <h3 className="text-base font-bold text-white">Merkez Camii — İmam Lütfi</h3>
              <p className="text-xs text-slate-400">
                Merkez Camii avlusunda dinlen, kitaplıktan faydalan ve mahalle dayanışmasına katıl (+15 İtibar).
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playMissionSuccess();
              onBarberService(0, 15);
              onRestAtHome();
              onClose();
            }}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500"
          >
            Avluda Dinlen & Dayanışmaya Katıl (+15 İtibar)
          </button>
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
            <strong>5 otomobil</strong>, <strong>3 motosiklet</strong> ve kiralandıktan sonra satın alınabilen <strong>New Holland / Massey Ferguson traktör &amp; biçerdöverler</strong> galeride!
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
