import React, { useMemo, useState } from 'react';
import {
  ShoppingBasket,
  Plus,
  TrendingUp,
  Store,
  ListChecks,
  Receipt,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildGroceryComparisons,
  DEFAULT_GROCERY_CATALOG,
  PAKISTAN_STORES,
} from '../services/phase2Analytics';
import { formatPaisaAsPkr, paisaToPkr, pkrToPaisa, sumPaisa } from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type {
  GroceryCategory,
  GroceryPriceRecord,
  GroceryProduct,
  GroceryPurchase,
  GroceryUnit,
  ShoppingList,
} from '../types/domainV2';

type SubTab = 'prices' | 'purchases' | 'lists';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const GroceryView: React.FC = () => {
  const { state, updateDomainV2, addTransaction, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();
  const currentMonth = today.slice(0, 7);

  const [tab, setTab] = useState<SubTab>('prices');
  const [search, setSearch] = useState('');

  // Add Product
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<GroceryCategory>('food');
  const [pUnit, setPUnit] = useState<GroceryUnit>('kg');

  // Record Price
  const [prProductId, setPrProductId] = useState('');
  const [prStore, setPrStore] = useState<string>(PAKISTAN_STORES[0]);
  const [prQty, setPrQty] = useState('1');
  const [prPrice, setPrPrice] = useState('');
  const [prDate, setPrDate] = useState(today);

  // Record Purchase
  const [buyStore, setBuyStore] = useState<string>(PAKISTAN_STORES[0]);
  const [buyTotal, setBuyTotal] = useState('');
  const [buyDate, setBuyDate] = useState(today);
  const [buyWalletId, setBuyWalletId] = useState(state.wallets[0]?.id || '');
  const [buyShared, setBuyShared] = useState(true);

  // Shopping List
  const [listTitle, setListTitle] = useState('');
  const [listRecurring, setListRecurring] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [activeListId, setActiveListId] = useState(domain.shoppingLists[0]?.id || '');

  const activeProducts = useMemo(
    () => domain.groceryProducts.filter((p) => !p.archivedAt),
    [domain.groceryProducts]
  );

  const comparisons = useMemo(
    () => buildGroceryComparisons(activeProducts, domain.groceryPrices),
    [activeProducts, domain.groceryPrices]
  );

  const filteredComparisons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return comparisons;
    return comparisons.filter((c) => c.productName.toLowerCase().includes(q));
  }, [comparisons, search]);

  const priceIncreasesCount = useMemo(
    () => comparisons.filter((c) => c.hasIncreased).length,
    [comparisons]
  );

  const monthlyGroceryLedgerPaisa = useMemo(() => {
    const txSum = state.transactions
      .filter((tx) => tx.date.startsWith(currentMonth) && tx.type === 'expense' && tx.category === 'kiryana')
      .reduce((s, tx) => s + pkrToPaisa(tx.amountPkr), 0);
    return txSum;
  }, [state.transactions, currentMonth]);

  const groceryBudgetPaisa = useMemo(
    () => pkrToPaisa(Math.round((state.settings.monthlyBudgetPkr || 0) * 0.3)),
    [state.settings.monthlyBudgetPkr]
  );

  const activeList =
    domain.shoppingLists.find((l) => !l.archivedAt && l.id === activeListId) ||
    domain.shoppingLists.find((l) => !l.archivedAt) ||
    null;

  const handleLoadStarterCatalog = () => {
    const existingNames = new Set(activeProducts.map((p) => p.name.toLowerCase()));
    const now = new Date().toISOString();
    const toAdd: GroceryProduct[] = DEFAULT_GROCERY_CATALOG.filter(
      (seed) => !existingNames.has(seed.name.toLowerCase())
    ).map((seed) => ({
      id: makeId('gp'),
      name: seed.name,
      urduName: seed.urduName,
      category: seed.category,
      defaultUnit: seed.defaultUnit,
      isEssentialBasketItem: seed.isEssentialBasketItem,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    }));
    if (toAdd.length === 0) {
      notify(isUr ? 'تمام بنیادی اشیاء پہلے سے شامل ہیں۔' : 'All Pakistani starter items are already loaded.');
      return;
    }
    updateDomainV2(
      (prev) => ({ ...prev, groceryProducts: [...prev.groceryProducts, ...toAdd] }),
      {
        entityTable: 'grocery_products',
        entityId: 'starter-catalog',
        action: 'create',
        summary: `Loaded ${toAdd.length} Pakistani grocery catalog items (no invented prices)`,
      }
    );
    if (!prProductId && toAdd[0]) setPrProductId(toAdd[0].id);
    notify(
      isUr
        ? `${toAdd.length} اشیاء شامل ہو گئیں — اب اپنی اصل قیمتیں درج کریں۔`
        : `Loaded ${toAdd.length} items — record your real store prices (no fake prices added).`
    );
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const now = new Date().toISOString();
    const item: GroceryProduct = {
      id: makeId('gp'),
      name: pName.trim(),
      category: pCat,
      defaultUnit: pUnit,
      isEssentialBasketItem: false,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, groceryProducts: [item, ...prev.groceryProducts] }),
      { entityTable: 'grocery_products', entityId: item.id, action: 'create', summary: `Added product ${item.name}` }
    );
    setPrProductId(item.id);
    setPName('');
    notify(isUr ? 'پروڈکٹ شامل ہو گئی۔' : `Added "${item.name}".`);
  };

  const handleRecordPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = prProductId || activeProducts[0]?.id;
    const product = activeProducts.find((p) => p.id === targetId);
    const qty = Number(prQty) || 0;
    const totalPkr = Number(prPrice) || 0;
    if (!product || qty <= 0 || totalPkr <= 0) {
      notify(isUr ? 'پروڈکٹ، مقدار اور اصل قیمت درج کریں۔' : 'Select a product and enter valid quantity & price.');
      return;
    }
    const pricePaisa = pkrToPaisa(totalPkr);
    const unitPricePaisa = Math.round(pricePaisa / qty);
    const now = new Date().toISOString();
    const rec: GroceryPriceRecord = {
      id: makeId('gpr'),
      productId: product.id,
      storeName: prStore.trim() || PAKISTAN_STORES[0],
      pricePaisa,
      quantity: qty,
      unit: product.defaultUnit,
      unitPricePaisa,
      recordedDate: prDate,
      source: 'manual',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, groceryPrices: [rec, ...prev.groceryPrices] }),
      {
        entityTable: 'grocery_prices',
        entityId: rec.id,
        action: 'create',
        summary: `Recorded ${product.name} @ ${formatPaisaAsPkr(unitPricePaisa)}/${product.defaultUnit} (${rec.storeName})`,
      }
    );
    setPrPrice('');
    notify(isUr ? 'قیمت محفوظ ہو گئی اور موازنہ اپڈیٹ ہوا۔' : `Saved price at ${rec.storeName}.`);
  };

  const handleLogPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const amountPkr = Math.round(Number(buyTotal) || 0);
    if (amountPkr <= 0) return;
    const walletId = buyWalletId || state.wallets[0]?.id || '';
    const store = buyStore.trim() || PAKISTAN_STORES[0];
    const now = new Date().toISOString();

    if (walletId) {
      addTransaction({
        type: 'expense',
        amountPkr,
        merchant: store,
        category: 'kiryana',
        walletId,
        date: buyDate,
        source: 'manual',
        notes: buyShared ? 'Shared household grocery purchase' : 'Personal grocery purchase',
      });
    }

    const purchase: GroceryPurchase = {
      id: makeId('gbuy'),
      storeName: store,
      purchaseDate: buyDate,
      totalPaisa: pkrToPaisa(amountPkr),
      walletId,
      isSharedHousehold: buyShared,
      items: [],
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, groceryPurchases: [purchase, ...prev.groceryPurchases] }),
      {
        entityTable: 'grocery_purchases',
        entityId: purchase.id,
        action: 'create',
        summary: `Logged grocery trip ${store} (${formatPaisaAsPkr(purchase.totalPaisa)})`,
      }
    );
    setBuyTotal('');
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!listTitle.trim()) return;
    const now = new Date().toISOString();
    const list: ShoppingList = {
      id: makeId('sl'),
      title: listTitle.trim(),
      isRecurring: listRecurring,
      recurrenceRule: listRecurring ? 'monthly' : undefined,
      items: [],
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({ ...prev, shoppingLists: [list, ...prev.shoppingLists] }));
    setActiveListId(list.id);
    setListTitle('');
  };

  const handleAddListItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList || !newItemName.trim()) return;
    const qty = Math.max(0.5, Number(newItemQty) || 1);
    const comp = comparisons.find((c) => c.productName.toLowerCase().includes(newItemName.trim().toLowerCase()));
    const now = new Date().toISOString();
    updateDomainV2((prev) => ({
      ...prev,
      shoppingLists: prev.shoppingLists.map((l) =>
        l.id === activeList.id
          ? {
              ...l,
              updatedAt: now,
              items: [
                ...l.items,
                {
                  productId: comp?.productId,
                  name: newItemName.trim(),
                  quantity: qty,
                  unit: comp?.unit || 'unit',
                  estimatedUnitPricePaisa: comp?.cheapestUnitPricePaisa ?? undefined,
                  checked: false,
                },
              ],
            }
          : l
      ),
    }));
    setNewItemName('');
    setNewItemQty('1');
  };

  const budgetPct =
    groceryBudgetPaisa > 0 ? Math.min(100, Math.round((monthlyGroceryLedgerPaisa / groceryBudgetPaisa) * 100)) : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header KPI Strip */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <ShoppingBasket className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-headline font-bold text-xl text-on-surface">
                {isUr ? 'کریانہ اور گروسری انٹیلی جنس' : 'Kiryana & Grocery Intelligence'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {isUr
                  ? 'امتیاز، کیریفور، میٹرو، الفتح، چیس اور مقامی کریانہ میں اصل قیمتوں کا موازنہ۔'
                  : 'Compare real recorded prices across Imtiaz, Carrefour, Metro, Al-Fatah, Chase & local kiryana (no invented prices).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLoadStarterCatalog}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isUr ? 'پاکستانی لسٹ لوڈ کریں' : 'Load PK Starter Items'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'اس ماہ گروسری خرچ' : 'This Month Grocery Spend'}</div>
            <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
              {formatPaisaAsPkr(monthlyGroceryLedgerPaisa)}
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-high mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${budgetPct}%` }} />
            </div>
            <div className="text-[11px] text-on-surface-variant mt-1 tabular-nums" dir="ltr">
              {budgetPct}% of est. {formatPaisaAsPkr(groceryBudgetPaisa)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'ٹریک شدہ اشیاء' : 'Tracked Products'}</div>
            <div className="font-headline font-bold text-base text-primary tabular-nums mt-0.5">
              {activeProducts.length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'مہنگی ہونے والی اشیاء' : 'Price Increases Detected'}</div>
            <div className={`font-headline font-bold text-base tabular-nums mt-0.5 ${priceIncreasesCount > 0 ? 'text-error' : 'text-primary'}`}>
              {priceIncreasesCount}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap self-start p-1 rounded-full bg-surface-container gap-1">
        {(
          [
            { id: 'prices', label: isUr ? 'قیمتیں و موازنہ' : 'Prices & Compare', icon: Store },
            { id: 'purchases', label: isUr ? 'خریداری ریکارڈ' : 'Purchases', icon: Receipt },
            { id: 'lists', label: isUr ? 'شاپنگ لسٹ' : 'Shopping Lists', icon: ListChecks },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                tab === item.id ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRICES & STORE COMPARISON */}
      {tab === 'prices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <form onSubmit={handleRecordPrice} className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-headline font-bold text-base text-on-surface">
                {isUr ? 'اسٹور قیمت درج کریں' : 'Record Store Price'}
              </h3>
              <select
                value={prProductId || activeProducts[0]?.id || ''}
                onChange={(e) => setPrProductId(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              >
                {activeProducts.length === 0 && <option value="">{isUr ? 'پہلے پروڈکٹ شامل کریں' : 'Add a product first'}</option>}
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isUr && p.urduName ? `${p.urduName} (${p.name})` : p.name} ({p.defaultUnit})
                  </option>
                ))}
              </select>
              <input
                list="pk-stores"
                value={prStore}
                onChange={(e) => setPrStore(e.target.value)}
                placeholder={isUr ? 'اسٹور کا نام' : 'Store name'}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              />
              <datalist id="pk-stores">
                {PAKISTAN_STORES.map((s) => <option key={s} value={s} />)}
              </datalist>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.1" min="0.1" required dir="ltr" placeholder="Qty" value={prQty} onChange={(e) => setPrQty(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm tabular-nums" />
                <input type="number" step="1" min="1" required dir="ltr" placeholder="Total PKR" value={prPrice} onChange={(e) => setPrPrice(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm tabular-nums" />
                <input type="date" dir="ltr" value={prDate} onChange={(e) => setPrDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs" />
              </div>
              <button type="submit" disabled={activeProducts.length === 0} className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-50">
                {isUr ? 'قیمت محفوظ کریں' : 'Save Price'}
              </button>
            </form>

            <form onSubmit={handleAddProduct} className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-headline font-bold text-sm text-on-surface flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-primary" /> {isUr ? 'نئی پروڈکٹ شامل کریں' : 'Add Custom Product'}
              </h3>
              <input required placeholder={isUr ? 'مثلاً کھجور / بیسن' : 'e.g. Dates / Besan'} value={pName} onChange={(e) => setPName(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <select value={pCat} onChange={(e) => setPCat(e.target.value as GroceryCategory)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs">
                  <option value="food">Food</option>
                  <option value="household">Household</option>
                  <option value="gas_cylinder">Gas Cylinder</option>
                </select>
                <select value={pUnit} onChange={(e) => setPUnit(e.target.value as GroceryUnit)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs">
                  <option value="kg">kg</option>
                  <option value="litre">litre</option>
                  <option value="dozen">dozen</option>
                  <option value="packet">packet</option>
                  <option value="unit">unit</option>
                  <option value="cylinder">cylinder</option>
                </select>
              </div>
              <button type="submit" className="py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-semibold">
                {isUr ? 'پروڈکٹ شامل کریں' : 'Add Product'}
              </button>
            </form>
          </div>

          <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline font-bold text-base text-on-surface">
                {isUr ? 'اسٹور بمقابلہ اسٹور موازنہ' : 'Store-by-Store Price Comparison'}
              </h3>
              <input
                type="search"
                placeholder={isUr ? 'تلاش کریں...' : 'Search item...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs"
              />
            </div>

            {filteredComparisons.length === 0 ? (
              <div className="py-8 text-center text-sm text-on-surface-variant">
                {isUr
                  ? 'اوپر سے "پاکستانی لسٹ لوڈ کریں" دبائیں یا اپنی اشیاء شامل کریں۔'
                  : 'Click "Load PK Starter Items" above or add your own products to compare prices.'}
              </div>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {filteredComparisons.map((c) => (
                  <li key={c.productId} className="py-3 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-on-surface">
                        {c.productName} <span className="text-xs font-normal text-on-surface-variant">/ {c.unit}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {c.hasIncreased && c.priceChangePct !== null && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-semibold tabular-nums" dir="ltr">
                            <TrendingUp className="w-3 h-3" /> +{c.priceChangePct}%
                          </span>
                        )}
                        {c.cheapestUnitPricePaisa ? (
                          <span className="font-headline font-bold text-sm text-primary tabular-nums" dir="ltr">
                            {formatPaisaAsPkr(c.cheapestUnitPricePaisa)}
                          </span>
                        ) : (
                          <span className="text-xs text-on-surface-variant">{isUr ? 'قیمت درج نہیں' : 'No price yet'}</span>
                        )}
                      </div>
                    </div>
                    {c.latestByStore.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {c.latestByStore.map((st, idx) => (
                          <span
                            key={st.storeName}
                            className={`px-2 py-0.5 rounded-lg tabular-nums ${
                              idx === 0 ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'bg-surface-low text-on-surface-variant'
                            }`}
                            dir="ltr"
                          >
                            {st.storeName}: {formatPaisaAsPkr(st.unitPricePaisa)}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PURCHASES */}
      {tab === 'purchases' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleLogPurchase} className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'خریداری بل درج کریں' : 'Log Grocery Trip'}
            </h3>
            <input list="pk-stores" required value={buyStore} onChange={(e) => setBuyStore(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="1" required dir="ltr" placeholder="Total PKR" value={buyTotal} onChange={(e) => setBuyTotal(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
              <input type="date" dir="ltr" value={buyDate} onChange={(e) => setBuyDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm" />
            </div>
            <select value={buyWalletId} onChange={(e) => setBuyWalletId(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
              {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-on-surface">
              <input type="checkbox" checked={buyShared} onChange={(e) => setBuyShared(e.target.checked)} />
              {isUr ? 'مشترکہ گھریلو خریداری' : 'Shared household grocery purchase'}
            </label>
            <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
              {isUr ? 'کھاتے میں محفوظ کریں' : 'Save & Deduct from Wallet'}
            </button>
          </form>

          <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5">
            <h3 className="font-headline font-bold text-base text-on-surface mb-3">
              {isUr ? 'حالیہ گروسری خریداریاں' : 'Recent Grocery Trips'} ({domain.groceryPurchases.length})
            </h3>
            {domain.groceryPurchases.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">{isUr ? 'کوئی خریداری درج نہیں۔' : 'No grocery trips logged yet.'}</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {domain.groceryPurchases.map((p) => (
                  <li key={p.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-semibold text-on-surface">{p.storeName}</div>
                      <div className="text-xs text-on-surface-variant">
                        {formatShortDate(p.purchaseDate)} · {p.isSharedHousehold ? 'Shared' : 'Personal'}
                      </div>
                    </div>
                    <span className="font-headline font-bold tabular-nums" dir="ltr">
                      {formatPaisaAsPkr(p.totalPaisa)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: SHOPPING LISTS */}
      {tab === 'lists' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleCreateList} className="lg:col-span-4 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'نئی شاپنگ لسٹ' : 'Create Shopping List'}</h3>
            <input required placeholder={isUr ? 'مثلاً ماہانہ راشن' : 'e.g. Monthly Ration'} value={listTitle} onChange={(e) => setListTitle(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
            <label className="inline-flex items-center gap-2 text-xs text-on-surface">
              <input type="checkbox" checked={listRecurring} onChange={(e) => setListRecurring(e.target.checked)} />
              {isUr ? 'ماہانہ دہرانے والی لسٹ' : 'Recurring monthly list'}
            </label>
            <button type="submit" className="py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
              {isUr ? 'لسٹ بنائیں' : 'Create List'}
            </button>

            <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
              {domain.shoppingLists.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setActiveListId(l.id)}
                  className={`px-3 py-2 rounded-xl text-start text-xs font-semibold ${
                    activeList?.id === l.id ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-low text-on-surface'
                  }`}
                >
                  {l.title} ({l.items.length}) {l.isRecurring ? '· Recurring' : ''}
                </button>
              ))}
            </div>
          </form>

          <section className="lg:col-span-8 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            {!activeList ? (
              <p className="text-sm text-on-surface-variant py-8 text-center">{isUr ? 'پہلے ایک شاپنگ لسٹ بنائیں۔' : 'Create a shopping list on the left to start adding items.'}</p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="font-headline font-bold text-base text-on-surface">{activeList.title}</h3>
                  <span className="text-xs font-semibold text-primary tabular-nums" dir="ltr">
                    Est. {formatPaisaAsPkr(sumPaisa(activeList.items.map((it) => Math.round((it.estimatedUnitPricePaisa || 0) * it.quantity))))}
                  </span>
                </div>
                <form onSubmit={handleAddListItem} className="flex gap-2">
                  <input required placeholder={isUr ? 'شے کا نام' : 'Item name'} value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="flex-1 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
                  <input type="number" step="0.5" min="0.5" dir="ltr" value={newItemQty} onChange={(e) => setNewItemQty(e.target.value)} className="w-20 rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-sm tabular-nums" />
                  <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">{isUr ? 'شامل' : 'Add'}</button>
                </form>
                <ul className="divide-y divide-outline-variant">
                  {activeList.items.map((it, idx) => (
                    <li key={`${it.name}-${idx}`} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          updateDomainV2((prev) => ({
                            ...prev,
                            shoppingLists: prev.shoppingLists.map((l) =>
                              l.id === activeList.id
                                ? { ...l, items: l.items.map((x, xi) => (xi === idx ? { ...x, checked: !x.checked } : x)) }
                                : l
                            ),
                          }));
                        }}
                        className="flex items-center gap-2.5 text-start"
                      >
                        {it.checked ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Circle className="w-4 h-4 text-on-surface-variant" />}
                        <span className={it.checked ? 'line-through text-on-surface-variant' : 'text-on-surface font-medium'}>
                          {it.name} × {it.quantity} {it.unit}
                        </span>
                      </button>
                      {it.estimatedUnitPricePaisa ? (
                        <span className="text-xs text-on-surface-variant tabular-nums" dir="ltr">
                          ~PKR {Math.round(paisaToPkr(it.estimatedUnitPricePaisa) * it.quantity).toLocaleString()}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
