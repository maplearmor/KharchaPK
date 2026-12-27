/**
 * Phase 2 deterministic analytics helpers:
 * - Default Pakistani grocery catalog (names & units ONLY — zero invented prices)
 * - Cross-store grocery price comparison & historical price-increase detection
 * - Salary allocation calculation across 9 household buckets
 * - Payday cash-flow forecast identifying potential negative-balance days
 * - Duplicate utility bill detection
 */

import type {
  AllocationBucket,
  ElectricityBill,
  GroceryCategory,
  GroceryPriceRecord,
  GroceryProduct,
  GroceryUnit,
  IncomeRecord,
  SalaryAllocation,
} from '../types/domainV2';
import type { RecurringBill } from '../types/kharcha';
import { addPaisa, pctOfPaisa, pkrToPaisa, sumPaisa, type Paisa } from '../utils/money';

export const PAKISTAN_STORES = [
  'Imtiaz Super Market',
  'Carrefour',
  'Metro Cash & Carry',
  'Al-Fatah',
  'Chase Up',
  'Local Kiryana Shop',
  'Utility Stores Corp',
] as const;

export const PAKISTAN_ISP_PROVIDERS = [
  'PTCL',
  'Nayatel',
  'StormFiber',
  'Transworld',
  'Local ISP',
] as const;

export interface GroceryCatalogSeed {
  name: string;
  urduName: string;
  category: GroceryCategory;
  defaultUnit: GroceryUnit;
  isEssentialBasketItem: boolean;
}

/** Authentic Pakistani household product list (no hardcoded prices). */
export const DEFAULT_GROCERY_CATALOG: ReadonlyArray<GroceryCatalogSeed> = [
  // Food
  { name: 'Atta (Wheat Flour)', urduName: 'آٹا', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Basmati Rice', urduName: 'چاول (باسمتی)', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Sugar', urduName: 'چینی', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Ghee', urduName: 'گھی', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Cooking Oil', urduName: 'کوکنگ آئل', category: 'food', defaultUnit: 'litre', isEssentialBasketItem: true },
  { name: 'Milk (Fresh / Packed)', urduName: 'دودھ', category: 'food', defaultUnit: 'litre', isEssentialBasketItem: true },
  { name: 'Yogurt (Dahi)', urduName: 'دہی', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: false },
  { name: 'Eggs', urduName: 'انڈے', category: 'food', defaultUnit: 'dozen', isEssentialBasketItem: true },
  { name: 'Chicken', urduName: 'مرغی', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Beef', urduName: 'گائے کا گوشت', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: false },
  { name: 'Vegetables (Seasonal)', urduName: 'سبزیاں', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: false },
  { name: 'Fruits (Seasonal)', urduName: 'پھل', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: false },
  { name: 'Daal (Lentils)', urduName: 'دالیں', category: 'food', defaultUnit: 'kg', isEssentialBasketItem: true },
  { name: 'Tea (Patti)', urduName: 'چائے کی پتی', category: 'food', defaultUnit: 'packet', isEssentialBasketItem: true },
  // Household
  { name: 'Detergent', urduName: 'سرف / ڈٹرجنٹ', category: 'household', defaultUnit: 'packet', isEssentialBasketItem: false },
  { name: 'Dishwashing Liquid', urduName: 'برتن دھونے کا مائع', category: 'household', defaultUnit: 'unit', isEssentialBasketItem: false },
  { name: 'Tissue Paper', urduName: 'ٹشو پیپر', category: 'household', defaultUnit: 'packet', isEssentialBasketItem: false },
  { name: 'Shampoo', urduName: 'شیمپو', category: 'household', defaultUnit: 'unit', isEssentialBasketItem: false },
  { name: 'Soap', urduName: 'صابن', category: 'household', defaultUnit: 'unit', isEssentialBasketItem: false },
  { name: 'Cleaning Products', urduName: 'صفائی کا سامان', category: 'household', defaultUnit: 'unit', isEssentialBasketItem: false },
  { name: 'Cooking Gas Cylinder (LPG)', urduName: 'ایل پی جی سلنڈر', category: 'gas_cylinder', defaultUnit: 'cylinder', isEssentialBasketItem: true },
];

export interface StorePriceComparison {
  productId: string;
  productName: string;
  unit: GroceryUnit;
  latestByStore: Array<{
    storeName: string;
    unitPricePaisa: Paisa;
    recordedDate: string;
    source: GroceryPriceRecord['source'];
  }>;
  cheapestStore: string | null;
  cheapestUnitPricePaisa: Paisa | null;
  highestUnitPricePaisa: Paisa | null;
  savingsSpreadPaisa: Paisa;
  previousUnitPricePaisa: Paisa | null;
  latestUnitPricePaisa: Paisa | null;
  priceChangePct: number | null;
  hasIncreased: boolean;
}

/**
 * Compares recorded grocery unit prices across stores and detects
 * price increases versus the prior chronological entry for each product.
 */
export function buildGroceryComparisons(
  products: ReadonlyArray<GroceryProduct>,
  prices: ReadonlyArray<GroceryPriceRecord>
): StorePriceComparison[] {
  return products
    .filter((p) => !p.archivedAt)
    .map((product) => {
      const relevant = prices
        .filter((r) => !r.archivedAt && r.productId === product.id && r.unitPricePaisa > 0)
        .sort((a, b) => {
          if (a.recordedDate !== b.recordedDate) return b.recordedDate.localeCompare(a.recordedDate);
          return b.createdAt.localeCompare(a.createdAt);
        });

      const storeMap = new Map<string, GroceryPriceRecord>();
      for (const rec of relevant) {
        const key = rec.storeName.trim().toLowerCase();
        if (!storeMap.has(key)) storeMap.set(key, rec);
      }

      const latestByStore = Array.from(storeMap.values())
        .map((r) => ({
          storeName: r.storeName,
          unitPricePaisa: r.unitPricePaisa,
          recordedDate: r.recordedDate,
          source: r.source,
        }))
        .sort((a, b) => a.unitPricePaisa - b.unitPricePaisa);

      const cheapest = latestByStore[0] ?? null;
      const highest = latestByStore[latestByStore.length - 1] ?? null;
      const latestOverall = relevant[0] ?? null;
      const prevOverall = relevant[1] ?? null;

      let priceChangePct: number | null = null;
      if (latestOverall && prevOverall && prevOverall.unitPricePaisa > 0) {
        priceChangePct =
          Math.round(
            ((latestOverall.unitPricePaisa - prevOverall.unitPricePaisa) /
              prevOverall.unitPricePaisa) *
              1000
          ) / 10;
      }

      return {
        productId: product.id,
        productName: product.name,
        unit: product.defaultUnit,
        latestByStore,
        cheapestStore: cheapest?.storeName ?? null,
        cheapestUnitPricePaisa: cheapest?.unitPricePaisa ?? null,
        highestUnitPricePaisa: highest?.unitPricePaisa ?? null,
        savingsSpreadPaisa:
          cheapest && highest ? Math.max(0, highest.unitPricePaisa - cheapest.unitPricePaisa) : 0,
        previousUnitPricePaisa: prevOverall?.unitPricePaisa ?? null,
        latestUnitPricePaisa: latestOverall?.unitPricePaisa ?? null,
        priceChangePct,
        hasIncreased: priceChangePct !== null && priceChangePct > 0,
      };
    });
}

// ---------------------------------------------------------------------------
// Salary Allocation & Payday Cash Flow Forecast
// ---------------------------------------------------------------------------

export const DEFAULT_SALARY_BUCKETS: ReadonlyArray<{
  bucket: AllocationBucket;
  labelEn: string;
  labelUr: string;
  defaultPct: number;
  color: string;
}> = [
  { bucket: 'bills', labelEn: 'Household Bills', labelUr: 'گھریلو بلز', defaultPct: 18, color: '#004f28' },
  { bucket: 'grocery', labelEn: 'Grocery & Kiryana', labelUr: 'کریانہ و راشن', defaultPct: 22, color: '#0EA5E9' },
  { bucket: 'school', labelEn: 'School & Education', labelUr: 'اسکول و تعلیم', defaultPct: 12, color: '#7C3AED' },
  { bucket: 'medical', labelEn: 'Medical & Health', labelUr: 'میڈیکل و صحت', defaultPct: 6, color: '#E11D48' },
  { bucket: 'transport', labelEn: 'Fuel & Transport', labelUr: 'پیٹرول و سفر', defaultPct: 10, color: '#D97706' },
  { bucket: 'savings', labelEn: 'Savings & Goals', labelUr: 'بچت و اہداف', defaultPct: 15, color: '#046a38' },
  { bucket: 'committee', labelEn: 'Committee (BC)', labelUr: 'کمیٹی (BC)', defaultPct: 7, color: '#c59b27' },
  { bucket: 'zakat_sadaqah', labelEn: 'Zakat / Sadaqah', labelUr: 'زکوٰۃ / صدقہ', defaultPct: 3, color: '#0F766E' },
  { bucket: 'personal', labelEn: 'Personal Spending', labelUr: 'ذاتی اخراجات', defaultPct: 7, color: '#64748B' },
];

export interface AllocationComputedItem {
  bucket: AllocationBucket;
  percentage: number;
  allocatedPaisa: Paisa;
}

export function computeSalaryAllocations(
  incomePaisa: Paisa,
  plan: SalaryAllocation['allocations']
): { items: AllocationComputedItem[]; totalAllocatedPct: number; totalAllocatedPaisa: Paisa; unallocatedPaisa: Paisa } {
  const safeIncome = Math.max(0, incomePaisa);
  const items = plan.map((row) => ({
    bucket: row.bucket,
    percentage: row.percentage,
    allocatedPaisa:
      row.fixedPaisa && row.fixedPaisa > 0 ? row.fixedPaisa : pctOfPaisa(safeIncome, row.percentage),
  }));
  const totalAllocatedPct = Math.round(plan.reduce((s, r) => s + r.percentage, 0) * 10) / 10;
  const totalAllocatedPaisa = sumPaisa(items.map((i) => i.allocatedPaisa));
  return {
    items,
    totalAllocatedPct,
    totalAllocatedPaisa,
    unallocatedPaisa: safeIncome - totalAllocatedPaisa,
  };
}

export interface CashFlowDay {
  date: string; // YYYY-MM-DD
  projectedBalancePaisa: Paisa;
  inflowPaisa: Paisa;
  outflowPaisa: Paisa;
  events: string[];
  isNegative: boolean;
}

export interface PaydayForecastResult {
  nextPaydayDate: string;
  daysUntilPayday: number;
  startingBalancePaisa: Paisa;
  expectedInflowsPaisa: Paisa;
  scheduledOutflowsPaisa: Paisa;
  projectedClosingPaisa: Paisa;
  disposablePaisa: Paisa;
  negativeDays: CashFlowDay[];
  dailyTimeline: CashFlowDay[];
}

export function computeNextPaydayIso(todayDate: string, paydayOfMonth: number): string {
  const [y, m, d] = todayDate.split('-').map(Number);
  const clampedDay = Math.max(1, Math.min(28, Math.round(paydayOfMonth || 1)));
  if (d < clampedDay) {
    return `${y}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  }
  const nextMonthDate = new Date(y, m, 1); // m is 1-based, so JS month index m = next month
  return `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

/**
 * Deterministic day-by-day cash flow forecast from today through the next payday.
 * Highlights every day where projected liquid balance drops below zero.
 */
export function forecastPaydayCashFlow(params: {
  todayDate: string;
  paydayOfMonth: number;
  startingBalancePaisa: Paisa;
  recurringBills: ReadonlyArray<RecurringBill>;
  incomeRecords: ReadonlyArray<IncomeRecord>;
}): PaydayForecastResult {
  const { todayDate, paydayOfMonth, startingBalancePaisa, recurringBills, incomeRecords } = params;
  const nextPaydayDate = computeNextPaydayIso(todayDate, paydayOfMonth);

  const startMs = Date.parse(`${todayDate}T00:00:00Z`);
  const endMs = Date.parse(`${nextPaydayDate}T00:00:00Z`);
  const daysUntilPayday = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));

  const currentMonthKey = todayDate.slice(0, 7);
  const dailyTimeline: CashFlowDay[] = [];
  let running = startingBalancePaisa;
  let totalInflows = 0;
  let totalOutflows = 0;

  for (let i = 0; i <= Math.min(daysUntilPayday, 35); i++) {
    const dt = new Date(startMs + i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    const dayOfMonth = dt.getUTCDate();
    const monthKey = iso.slice(0, 7);
    let inflow = 0;
    let outflow = 0;
    const events: string[] = [];

    // Expected pending income records landing on this date
    for (const inc of incomeRecords) {
      if (inc.archivedAt || inc.status === 'received') continue;
      if (inc.expectedDate === iso) {
        const netExpected = Math.max(0, inc.expectedAmountPaisa - inc.deductionsPaisa - inc.actualAmountPaisa);
        if (netExpected > 0) {
          inflow = addPaisa(inflow, netExpected);
          events.push(`+ ${inc.title}`);
        }
      }
    }

    // Unpaid recurring bills due on this day of month
    for (const bill of recurringBills) {
      if (bill.lastPaidMonth === monthKey) continue;
      if (bill.dueDayOfMonth === dayOfMonth && (monthKey > currentMonthKey || i > 0 || bill.lastPaidMonth !== currentMonthKey)) {
        const billPaisa = pkrToPaisa(bill.amountPkr);
        if (billPaisa > 0) {
          outflow = addPaisa(outflow, billPaisa);
          events.push(`− ${bill.title}`);
        }
      }
    }

    running = running + inflow - outflow;
    totalInflows = addPaisa(totalInflows, inflow);
    totalOutflows = addPaisa(totalOutflows, outflow);

    dailyTimeline.push({
      date: iso,
      projectedBalancePaisa: running,
      inflowPaisa: inflow,
      outflowPaisa: outflow,
      events,
      isNegative: running < 0,
    });
  }

  return {
    nextPaydayDate,
    daysUntilPayday,
    startingBalancePaisa,
    expectedInflowsPaisa: totalInflows,
    scheduledOutflowsPaisa: totalOutflows,
    projectedClosingPaisa: running,
    disposablePaisa: startingBalancePaisa + totalInflows - totalOutflows,
    negativeDays: dailyTimeline.filter((d) => d.isNegative),
    dailyTimeline,
  };
}

/** Detects duplicate electricity bills for the same meter and billing month. */
export function findDuplicateElectricityBill(
  meterId: string,
  billingMonth: string,
  bills: ReadonlyArray<ElectricityBill>,
  excludeId?: string
): ElectricityBill | null {
  return (
    bills.find(
      (b) =>
        !b.archivedAt &&
        b.id !== excludeId &&
        b.meterId === meterId &&
        b.billingMonth === billingMonth
    ) ?? null
  );
}
