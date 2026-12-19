import { Backpack, Sparkles, X } from 'lucide-react';
import { getProductById } from '../data/gameCatalog';
import type { ProductId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface InventoryModalProps {
  inventory: Partial<Record<ProductId, number>>;
  energy: number;
  onConsumeItem: (productId: ProductId) => void;
  onClose: () => void;
}

export function InventoryModal({
  inventory,
  energy,
  onConsumeItem,
  onClose,
}: InventoryModalProps) {
  const owned = Object.entries(inventory).filter(([, qty]) => (qty || 0) > 0) as Array<
    [ProductId, number]
  >;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl border border-slate-700 bg-[#11161F] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0D1118] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <Backpack className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Çanta ve Envanter</h2>
              <p className="text-xs text-slate-400">
                Enerji Durumu: <span className="font-bold text-emerald-400">%{Math.round(energy)}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {owned.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#171E2B] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-200">Çantanda henüz ürün yok</p>
              <p className="text-xs text-slate-400">
                A101, BİM, Muammer Tavukçu veya Tez Ocakbaşı içine girerek yiyecek, içecek ve ev malzemeleri satın alabilirsin.
              </p>
            </div>
          ) : (
            owned.map(([pid, qty]) => {
              const prod = getProductById(pid);
              return (
                <div
                  key={pid}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#171E2B] p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-10 w-10 shrink-0 rounded-lg border border-white/15 flex items-center justify-center text-xs font-bold text-slate-950"
                      style={{ backgroundColor: prod.colorHex }}
                    >
                      x{qty}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{prod.name}</div>
                      <div className="text-xs text-slate-400">
                        {prod.unit}
                        {prod.energyRestore > 0
                          ? ` · Kullanıldığında +${prod.energyRestore} Enerji`
                          : ' · Kişisel / Ev Malzemesi'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onConsumeItem(pid);
                    }}
                    className="shrink-0 flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{prod.energyRestore > 0 ? 'Tüket' : 'Kullan'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
