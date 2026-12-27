/**
 * Phase 3 deterministic household intelligence calculators:
 * - Solar net-metering savings (unequal import vs export rates) & payback period
 * - Education annual cost report & % of household income
 * - Emergency fund 3-month / 6-month coverage & completion ETA
 * - Personal household inflation basket (MoM, YoY, purchasing power)
 * - Seasonal savings goal monthly distribution calculator
 */

import type {
  EmergencyFund,
  InflationBasket,
  InflationPriceHistory,
  SchoolFee,
  SolarReading,
  SolarSystem,
} from '../types/domainV2';
import { addPaisa, pkrToPaisa, safeDivide, sumPaisa, type Paisa } from '../utils/money';

// ---------------------------------------------------------------------------
// Module B — Solar & Net Metering
// ---------------------------------------------------------------------------

export interface SolarDashboardSummary {
  totalGeneratedKwh: number;
  totalGridImportKwh: number;
  totalGridExportKwh: number;
  selfConsumedKwh: number;
  householdConsumedKwh: number;
  estimatedSavingsPaisa: Paisa;
  importCostPaisa: Paisa;
  exportCreditPaisa: Paisa;
  paybackMonths: number | null;
  roiPct: number;
}

/**
 * Calculates solar generation, self-consumption, grid import/export values
 * using the user's configured import & export rates (never assuming equality).
 */
export function computeSolarSummary(
  system: SolarSystem,
  readings: ReadonlyArray<SolarReading>
): SolarDashboardSummary {
  const sysReadings = readings.filter((r) => !r.archivedAt && r.systemId === system.id);
  const totalGeneratedKwh = Math.round(sysReadings.reduce((s, r) => s + r.generatedKwh, 0) * 100) / 100;
  const totalGridImportKwh = Math.round(sysReadings.reduce((s, r) => s + r.gridImportKwh, 0) * 100) / 100;
  const totalGridExportKwh = Math.round(sysReadings.reduce((s, r) => s + r.gridExportKwh, 0) * 100) / 100;

  const selfConsumedKwh = Math.max(0, Math.round((totalGeneratedKwh - totalGridExportKwh) * 100) / 100);
  const householdConsumedKwh = Math.round((selfConsumedKwh + totalGridImportKwh) * 100) / 100;

  const importRate = system.importRatePaisaPerUnit ?? 0;
  const exportRate = system.netMeteringEnabled ? (system.exportRatePaisaPerUnit ?? 0) : 0;

  // Value saved = avoided grid purchase on self-consumed kWh + export credit under agreement
  const avoidedImportPaisa = Math.round(selfConsumedKwh * importRate);
  const exportCreditPaisa = Math.round(totalGridExportKwh * exportRate);
  const importCostPaisa = Math.round(totalGridImportKwh * importRate);
  const estimatedSavingsPaisa = addPaisa(avoidedImportPaisa, exportCreditPaisa);

  // Estimate payback based on average monthly savings over recorded span
  let paybackMonths: number | null = null;
  if (estimatedSavingsPaisa > 0 && sysReadings.length > 0) {
    const monthsCovered = new Set(sysReadings.map((r) => r.readingDate.slice(0, 7))).size;
    const avgMonthlySaving = estimatedSavingsPaisa / Math.max(1, monthsCovered);
    if (avgMonthlySaving > 0 && system.installationCostPaisa > 0) {
      paybackMonths = Math.round((system.installationCostPaisa / avgMonthlySaving) * 10) / 10;
    }
  }

  const roiPct =
    system.installationCostPaisa > 0
      ? Math.round(safeDivide(estimatedSavingsPaisa, system.installationCostPaisa) * 1000) / 10
      : 0;

  return {
    totalGeneratedKwh,
    totalGridImportKwh,
    totalGridExportKwh,
    selfConsumedKwh,
    householdConsumedKwh,
    estimatedSavingsPaisa,
    importCostPaisa,
    exportCreditPaisa,
    paybackMonths,
    roiPct,
  };
}

// ---------------------------------------------------------------------------
// Module D — Education Summary
// ---------------------------------------------------------------------------

export interface EducationSummaryResult {
  totalBilledPaisa: Paisa;
  totalPaidPaisa: Paisa;
  totalOutstandingPaisa: Paisa;
  pctOfAnnualIncome: number;
  byStudent: Array<{
    studentMemberId: string;
    billedPaisa: Paisa;
    paidPaisa: Paisa;
    outstandingPaisa: Paisa;
  }>;
}

export function computeEducationSummary(
  fees: ReadonlyArray<SchoolFee>,
  yearPrefix: string,
  monthlyHouseholdIncomePkr: number
): EducationSummaryResult {
  const yearFees = fees.filter(
    (f) => !f.archivedAt && (f.billingMonth?.startsWith(yearPrefix) || f.dueDate.startsWith(yearPrefix))
  );

  const studentMap = new Map<string, { billed: number; paid: number }>();
  for (const fee of yearFees) {
    const prev = studentMap.get(fee.studentMemberId) ?? { billed: 0, paid: 0 };
    studentMap.set(fee.studentMemberId, {
      billed: addPaisa(prev.billed, fee.amountPaisa),
      paid: addPaisa(prev.paid, Math.min(fee.amountPaisa, fee.paidPaisa)),
    });
  }

  const byStudent = Array.from(studentMap.entries()).map(([studentMemberId, v]) => ({
    studentMemberId,
    billedPaisa: v.billed,
    paidPaisa: v.paid,
    outstandingPaisa: Math.max(0, v.billed - v.paid),
  }));

  const totalBilledPaisa = sumPaisa(byStudent.map((s) => s.billedPaisa));
  const totalPaidPaisa = sumPaisa(byStudent.map((s) => s.paidPaisa));
  const totalOutstandingPaisa = Math.max(0, totalBilledPaisa - totalPaidPaisa);
  const annualIncomePaisa = pkrToPaisa(Math.max(0, monthlyHouseholdIncomePkr) * 12);

  return {
    totalBilledPaisa,
    totalPaidPaisa,
    totalOutstandingPaisa,
    pctOfAnnualIncome:
      annualIncomePaisa > 0
        ? Math.round((totalBilledPaisa / annualIncomePaisa) * 1000) / 10
        : 0,
    byStudent,
  };
}

// ---------------------------------------------------------------------------
// Module H — Emergency Fund & Personal Inflation Basket
// ---------------------------------------------------------------------------

export interface EmergencyCoverageResult {
  monthsCovered: number;
  threeMonthTargetPaisa: Paisa;
  sixMonthTargetPaisa: Paisa;
  threeMonthPct: number;
  sixMonthPct: number;
  monthsToTarget: number | null;
}

export function computeEmergencyCoverage(
  fund: Pick<EmergencyFund, 'currentPaisa' | 'targetPaisa' | 'monthlyContributionPaisa'>,
  monthlyEssentialExpensePaisa: Paisa
): EmergencyCoverageResult {
  const safeMonthly = Math.max(0, monthlyEssentialExpensePaisa);
  const threeMonthTargetPaisa = safeMonthly * 3;
  const sixMonthTargetPaisa = safeMonthly * 6;
  const monthsCovered =
    safeMonthly > 0 ? Math.round((fund.currentPaisa / safeMonthly) * 10) / 10 : 0;

  const threeMonthPct =
    threeMonthTargetPaisa > 0
      ? Math.min(100, Math.round((fund.currentPaisa / threeMonthTargetPaisa) * 100))
      : 0;
  const sixMonthPct =
    sixMonthTargetPaisa > 0
      ? Math.min(100, Math.round((fund.currentPaisa / sixMonthTargetPaisa) * 100))
      : 0;

  const remaining = Math.max(0, fund.targetPaisa - fund.currentPaisa);
  const monthsToTarget =
    remaining === 0
      ? 0
      : fund.monthlyContributionPaisa > 0
        ? Math.ceil(remaining / fund.monthlyContributionPaisa)
        : null;

  return {
    monthsCovered,
    threeMonthTargetPaisa,
    sixMonthTargetPaisa,
    threeMonthPct,
    sixMonthPct,
    monthsToTarget,
  };
}

export const DEFAULT_INFLATION_BASKET_ITEMS: InflationBasket['itemKeys'] = [
  { key: 'atta', label: 'Atta (Wheat Flour)', unit: 'kg', monthlyQuantity: 20 },
  { key: 'rice', label: 'Basmati Rice', unit: 'kg', monthlyQuantity: 5 },
  { key: 'ghee', label: 'Ghee / Cooking Oil', unit: 'kg', monthlyQuantity: 5 },
  { key: 'sugar', label: 'Sugar', unit: 'kg', monthlyQuantity: 4 },
  { key: 'milk', label: 'Milk', unit: 'litre', monthlyQuantity: 30 },
  { key: 'eggs', label: 'Eggs', unit: 'dozen', monthlyQuantity: 4 },
  { key: 'chicken', label: 'Chicken', unit: 'kg', monthlyQuantity: 6 },
  { key: 'petrol', label: 'Petrol', unit: 'litre', monthlyQuantity: 40 },
  { key: 'electricity', label: 'Electricity', unit: 'month', monthlyQuantity: 1 },
  { key: 'gas', label: 'Gas', unit: 'month', monthlyQuantity: 1 },
  { key: 'school_fees', label: 'School Fees', unit: 'month', monthlyQuantity: 1 },
];

export interface InflationComparisonResult {
  months: Array<{ month: string; basketCostPaisa: Paisa; itemsRecorded: number }>;
  latestMonth: string | null;
  latestCostPaisa: Paisa;
  previousMonthCostPaisa: Paisa | null;
  momChangePct: number | null;
  yoyChangePct: number | null;
  purchasingPowerDropPct: number | null;
}

export function computePersonalInflation(
  basket: InflationBasket,
  history: ReadonlyArray<InflationPriceHistory>
): InflationComparisonResult {
  const relevant = history.filter((h) => !h.archivedAt && h.basketId === basket.id && h.unitPricePaisa > 0);
  const qtyByKey = new Map(basket.itemKeys.map((it) => [it.key, it.monthlyQuantity]));

  const byMonth = new Map<string, { cost: number; count: number }>();
  for (const h of relevant) {
    const qty = qtyByKey.get(h.itemKey) ?? 0;
    if (qty <= 0) continue;
    const prev = byMonth.get(h.month) ?? { cost: 0, count: 0 };
    byMonth.set(h.month, {
      cost: addPaisa(prev.cost, Math.round(h.unitPricePaisa * qty)),
      count: prev.count + 1,
    });
  }

  const months = Array.from(byMonth.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, v]) => ({ month, basketCostPaisa: v.cost, itemsRecorded: v.count }));

  if (months.length === 0) {
    return {
      months: [],
      latestMonth: null,
      latestCostPaisa: 0,
      previousMonthCostPaisa: null,
      momChangePct: null,
      yoyChangePct: null,
      purchasingPowerDropPct: null,
    };
  }

  const latest = months[months.length - 1];
  const prev = months.length >= 2 ? months[months.length - 2] : null;
  const oldest = months[0];

  const momChangePct =
    prev && prev.basketCostPaisa > 0
      ? Math.round(((latest.basketCostPaisa - prev.basketCostPaisa) / prev.basketCostPaisa) * 1000) / 10
      : null;

  // Compare against same month last year if recorded, otherwise oldest multi-month baseline
  const [ly, lm] = latest.month.split('-').map(Number);
  const yearAgoKey = `${ly - 1}-${String(lm).padStart(2, '0')}`;
  const yearAgo = months.find((m) => m.month === yearAgoKey) ?? (months.length >= 2 ? oldest : null);

  const yoyChangePct =
    yearAgo && yearAgo.basketCostPaisa > 0 && yearAgo.month !== latest.month
      ? Math.round(((latest.basketCostPaisa - yearAgo.basketCostPaisa) / yearAgo.basketCostPaisa) * 1000) / 10
      : null;

  const purchasingPowerDropPct =
    yearAgo && latest.basketCostPaisa > 0 && yearAgo.month !== latest.month
      ? Math.round((1 - yearAgo.basketCostPaisa / latest.basketCostPaisa) * 1000) / 10
      : null;

  return {
    months,
    latestMonth: latest.month,
    latestCostPaisa: latest.basketCostPaisa,
    previousMonthCostPaisa: prev?.basketCostPaisa ?? null,
    momChangePct,
    yoyChangePct,
    purchasingPowerDropPct,
  };
}

// ---------------------------------------------------------------------------
// Module J — Seasonal Planner Distribution
// ---------------------------------------------------------------------------

export function computeMonthlySavingForGoal(
  targetPaisa: Paisa,
  savedPaisa: Paisa,
  todayDate: string,
  targetDate: string
): { remainingPaisa: Paisa; monthsRemaining: number; requiredMonthlyPaisa: Paisa } {
  const remainingPaisa = Math.max(0, targetPaisa - savedPaisa);
  const startMs = Date.parse(`${todayDate}T00:00:00Z`);
  const endMs = Date.parse(`${targetDate}T00:00:00Z`);
  const days = Number.isFinite(endMs) && Number.isFinite(startMs) ? Math.max(1, (endMs - startMs) / 86400000) : 30;
  const monthsRemaining = Math.max(1, Math.ceil(days / 30));
  return {
    remainingPaisa,
    monthsRemaining,
    requiredMonthlyPaisa: remainingPaisa > 0 ? Math.ceil(remainingPaisa / monthsRemaining) : 0,
  };
}
