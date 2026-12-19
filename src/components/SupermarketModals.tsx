import { useEffect, useState } from 'react';
import {
  Barcode,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBasket,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { STORE_PRODUCTS, formatTurkishCash, getProductById } from '../data/gameCatalog';
import type { ProductId, StoreProduct } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

export type BasketState = Partial<Record<ProductId, number>>;

interface ShelfModalProps {
  storeId: 'a101' | 'bim';
  initialCategory?: StoreProduct['category'] | 'all';
  basket: BasketState;
  playerCash: number;
  onUpdateBasket: (productId: ProductId, delta: number) => void;
  onClose: () => void;
}

export function SupermarketShelfModal({
  storeId,
  initialCategory = 'all',
  basket,
  playerCash,
  onUpdateBasket,
  onClose,
}: ShelfModalProps) {
  const [filter, setFilter] = useState<StoreProduct['category'] | 'all'>(initialCategory);
  const isA101 = storeId === 'a101';

  const marketProducts = STORE_PRODUCTS.filter((p) => p.category !== 'yemek');
  const visibleProducts =
    filter === 'all' ? marketProducts : marketProducts.filter((p) => p.category === filter);

  const basketCount = Object.values(basket).reduce((sum, n) => sum + (n || 0), 0);
  const basketTotal = Object.entries(basket).reduce((sum, [pid, qty]) => {
    const prod = getProductById(pid as ProductId);
    const price = isA101 ? prod.a101Price : prod.bimPrice;
    return sum + price * (qty || 0);
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-[#11161F] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b border-white/10 ${
            isA101 ? 'bg-sky-700' : 'bg-red-700'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 font-black text-lg tracking-wider">
              {isA101 ? 'A101' : 'BİM'}
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-wide text-white">
                {isA101 ? 'A101 Süpermarket Reyonu' : 'BİM Süpermarket Reyonu'}
              </h2>
              <p className="text-xs text-white/80">
                Ürünleri sepete ekle, ardından kasada ödemeni tamamla
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-black/25 p-2 text-white hover:bg-black/40"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-slate-800 bg-[#0D1118] px-4 py-2.5">
          {[
            { id: 'all', label: 'Tüm Reyonlar' },
            { id: 'firin', label: 'Fırın & Yumurta' },
            { id: 'soguk', label: 'Soğuk Dolap' },
            { id: 'atistirmalik', label: 'Atıştırmalık' },
            { id: 'ev', label: 'Ev & Temizlik' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as StoreProduct['category'] | 'all')}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? isA101
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-red-500 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleProducts.map((product) => {
            const qty = basket[product.id] || 0;
            const price = isA101 ? product.a101Price : product.bimPrice;
            return (
              <div
                key={product.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#171E2B] p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-10 w-10 shrink-0 rounded-lg border border-white/15 flex items-center justify-center text-xs font-bold text-slate-950"
                    style={{ backgroundColor: product.colorHex }}
                  >
                    {product.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{product.name}</div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-bold text-amber-400">
                        {formatTurkishCash(price)}
                      </span>
                      <span>· {product.unit}</span>
                      {product.energyRestore > 0 && (
                        <span className="text-emerald-400">+{product.energyRestore} Enerji</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 ml-2">
                  <button
                    onClick={() => {
                      if (qty > 0) {
                        soundEngine.playClick();
                        onUpdateBasket(product.id, -1);
                      }
                    }}
                    disabled={qty === 0}
                    className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-200 disabled:opacity-35 hover:bg-slate-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-bold">{qty}</span>
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateBasket(product.id, 1);
                    }}
                    className="h-8 w-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-bold hover:bg-amber-400"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0D1118] px-5 py-3.5">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-amber-400 font-semibold">
              <ShoppingBasket className="h-4 w-4" />
              <span>Sepet: {basketCount} Ürün</span>
              <span className="font-mono text-white">({formatTurkishCash(basketTotal)})</span>
            </div>
            <div className="text-xs text-slate-400">
              Cüzdan: <span className="font-mono text-emerald-400">{formatTurkishCash(playerCash)}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Tamam (Kasaya Yürü)
          </button>
        </div>
      </div>
    </div>
  );
}

interface CheckoutModalProps {
  storeId: 'a101' | 'bim';
  basket: BasketState;
  playerCash: number;
  onConfirmPurchase: () => void;
  onClearBasket: () => void;
  onClose: () => void;
}

export function SupermarketCheckoutModal({
  storeId,
  basket,
  playerCash,
  onConfirmPurchase,
  onClearBasket,
  onClose,
}: CheckoutModalProps) {
  const isA101 = storeId === 'a101';
  const items = Object.entries(basket)
    .filter(([, qty]) => (qty || 0) > 0)
    .map(([pid, qty]) => {
      const product = getProductById(pid as ProductId);
      const unitPrice = isA101 ? product.a101Price : product.bimPrice;
      return {
        product,
        qty: qty || 0,
        unitPrice,
        lineTotal: unitPrice * (qty || 0),
      };
    });

  const totalCost = items.reduce((s, item) => s + item.lineTotal, 0);
  const canAfford = playerCash >= totalCost && items.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#11161F] text-slate-100 shadow-2xl overflow-hidden">
        <div
          className={`flex items-center justify-between px-5 py-4 border-b border-white/10 ${
            isA101 ? 'bg-sky-700' : 'bg-red-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-white" />
            <h2 className="text-base font-bold text-white">
              {isA101 ? 'A101 Kasa Ödemesi' : 'BİM Kasa Ödemesi'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-black/25 p-1.5 text-white hover:bg-black/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {items.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#171E2B] p-6 text-center text-sm text-slate-300">
              Sepetin şu an boş. Önce reyonlardan veya soğuk dolaptan ürün seçmelisin.
            </div>
          ) : (
            <>
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center justify-between rounded-lg bg-[#171E2B] px-3 py-2 text-sm"
                  >
                    <div>
                      <div className="font-medium text-white">{item.product.name}</div>
                      <div className="text-xs text-slate-400">
                        {item.qty} x {formatTurkishCash(item.unitPrice)}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-amber-400">
                      {formatTurkishCash(item.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0D1118] p-3.5 space-y-1.5">
                <div className="flex justify-between text-sm text-slate-300">
                  <span>Mevcut Nakit</span>
                  <span className="font-mono text-emerald-400">{formatTurkishCash(playerCash)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-white border-t border-slate-800 pt-2">
                  <span>Toplam Ödenecek</span>
                  <span className="font-mono text-amber-400">{formatTurkishCash(totalCost)}</span>
                </div>
              </div>

              {!canAfford && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                  Yetersiz bakiye! Kasiyer olarak çalışabilir veya görev yaparak nakit kazanabilirsin.
                </div>
              )}
            </>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            {items.length > 0 && (
              <button
                onClick={onClearBasket}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Sepeti Boşalt
              </button>
            )}
            <button
              onClick={onConfirmPurchase}
              disabled={!canAfford}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40 hover:bg-emerald-400"
            >
              <CreditCard className="h-4 w-4" />
              <span>Satın Al ve Çantaya Ekle</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CashierCustomer {
  customerName: string;
  paymentMethod: 'Nakit' | 'Kredi Kartı';
  items: Array<{
    product: StoreProduct;
    price: number;
    scanned: boolean;
  }>;
}

const CUSTOMER_NAMES = [
  'Ayşe Hanım',
  'Kerem Bey',
  'Zeynep Yılmaz',
  'Hakan Usta',
  'Selin Demir',
  'Murat Kaya',
  'Fatma Teyze',
];

function createCustomerOrder(storeId: 'a101' | 'bim', index: number): CashierCustomer {
  const pool = STORE_PRODUCTS.filter((p) => p.category !== 'yemek');
  const itemCount = 3 + (index % 3);
  const chosen: CashierCustomer['items'] = [];
  for (let i = 0; i < itemCount; i++) {
    const prod = pool[(index * 3 + i * 2) % pool.length];
    chosen.push({
      product: prod,
      price: storeId === 'a101' ? prod.a101Price : prod.bimPrice,
      scanned: false,
    });
  }
  return {
    customerName: CUSTOMER_NAMES[index % CUSTOMER_NAMES.length],
    paymentMethod: index % 2 === 0 ? 'Nakit' : 'Kredi Kartı',
    items: chosen,
  };
}

interface CashierJobModalProps {
  storeId: 'a101' | 'bim';
  onEarnSalary: (salary: number, customerName: string) => void;
  onClose: () => void;
}

export function CashierJobModal({ storeId, onEarnSalary, onClose }: CashierJobModalProps) {
  const isA101 = storeId === 'a101';
  const [customerIdx, setCustomerIdx] = useState(0);
  const [customer, setCustomer] = useState<CashierCustomer>(() => createCustomerOrder(storeId, 0));
  const [shiftEarned, setShiftEarned] = useState(0);
  const [servedCount, setServedCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setCustomer(createCustomerOrder(storeId, customerIdx));
  }, [storeId, customerIdx]);

  const scannedCount = customer.items.filter((i) => i.scanned).length;
  const scannedTotal = customer.items
    .filter((i) => i.scanned)
    .reduce((sum, i) => sum + i.price, 0);
  const allScanned = scannedCount === customer.items.length;

  const handleScanItem = (idx: number) => {
    if (customer.items[idx].scanned) return;
    soundEngine.playScanBeep();
    setCustomer((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, scanned: true } : item)),
    }));
  };

  const handleCompleteTransaction = () => {
    if (!allScanned) return;
    const salary = 320 + customer.items.length * 45;
    soundEngine.playMissionSuccess();
    setShiftEarned((prev) => prev + salary);
    setServedCount((prev) => prev + 1);
    setFeedback(`${customer.customerName} ödemesi alındı (+${formatTurkishCash(salary)} maaş)`);
    onEarnSalary(salary, customer.customerName);
    setCustomerIdx((prev) => prev + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#11161F] text-slate-100 shadow-2xl overflow-hidden">
        <div
          className={`flex items-center justify-between px-5 py-4 border-b border-white/10 ${
            isA101 ? 'bg-sky-700' : 'bg-red-700'
          }`}
        >
          <div className="flex items-center gap-3">
            <Barcode className="h-6 w-6 text-white" />
            <div>
              <h2 className="text-base font-bold text-white">
                {isA101 ? 'A101 Kasiyer Vardiyası' : 'BİM Kasiyer Vardiyası'}
              </h2>
              <p className="text-xs text-white/80">
                Ürünlerin barkodunu okut, ödemeyi onayla ve maaş kazan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-black/25 p-1.5 text-white hover:bg-black/40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Shift Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#171E2B] px-3.5 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Hizmet Edilen Müşteri
              </div>
              <div className="text-lg font-bold text-white">{servedCount} Kişi</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#171E2B] px-3.5 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Vardiya Kazancın
              </div>
              <div className="font-mono text-lg font-bold text-emerald-400">
                {formatTurkishCash(shiftEarned)}
              </div>
            </div>
          </div>

          {feedback && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-medium text-emerald-300">
              {feedback}
            </div>
          )}

          {/* Active Customer */}
          <div className="rounded-xl border border-slate-700 bg-[#0D1118] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-amber-400" />
                <div>
                  <div className="text-sm font-bold text-white">{customer.customerName}</div>
                  <div className="text-xs text-slate-400">
                    Ödeme Türü: {customer.paymentMethod}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Kasa Tutarı</div>
                <div className="font-mono text-lg font-bold text-amber-400">
                  {formatTurkishCash(scannedTotal)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Konveyör Bant ({scannedCount}/{customer.items.length} okutuldu — dokun ve okut)
              </div>
              {customer.items.map((item, idx) => (
                <button
                  key={`${item.product.id}_${idx}`}
                  onClick={() => handleScanItem(idx)}
                  disabled={item.scanned}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    item.scanned
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                      : 'border-slate-700 bg-[#171E2B] text-white hover:border-amber-400 active:scale-[0.99]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {item.scanned ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Barcode className="h-4 w-4 text-amber-400 shrink-0" />
                    )}
                    <span className="text-sm font-medium">{item.product.name}</span>
                  </div>
                  <span className="font-mono text-sm font-bold">
                    {formatTurkishCash(item.price)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Vardiyayı Bitir
            </button>
            <button
              onClick={handleCompleteTransaction}
              disabled={!allScanned}
              className="flex-1 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 disabled:opacity-35 hover:bg-amber-400"
            >
              {allScanned
                ? `${customer.paymentMethod} Ödemeyi Onayla`
                : 'Tüm Ürünleri Okutun'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
