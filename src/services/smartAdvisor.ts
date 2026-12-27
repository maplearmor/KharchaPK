/**
 * Deterministic local-first KharchaPK Smart Advisor engine.
 *
 * Principles:
 * - ALL financial numbers come strictly from deterministic calculations over
 *   actual local KharchaState records — never invented or hallucinated.
 * - Clearly labels every answer/insight with its basis:
 *   'actual_records' | 'calculated_estimate' | 'ai_suggestion'.
 * - Works 100% offline with zero external data uploads.
 */

import type { KharchaState } from '../types/kharcha';
import type { FinancialInsight, InsightBasis } from '../types/domainV2';
import { formatPaisaAsPkr, pkrToPaisa, sumPaisa } from '../utils/money';
import { formatPkr, todayIso } from '../utils/hijri';
import { forecastPaydayCashFlow, buildGroceryComparisons } from './phase2Analytics';
import { computeMonthlySavingForGoal } from './phase3Analytics';
import { detectDuplicateTransactions } from './duplicateDetector';

export interface AdvisorAnswer {
  question: string;
  answer: string;
  basis: InsightBasis;
  headlineMetric?: string;
}

export const ADVISOR_QUICK_QUESTIONS: ReadonlyArray<{ id: string; en: string; ur: string }> = [
  { id: 'groceries', en: 'How much did I spend on groceries this month?', ur: 'اس ماہ گروسری پر کتنا خرچ ہوا؟' },
  { id: 'electricity', en: 'Why is my electricity bill higher than last month?', ur: 'اس ماہ بجلی کا بل زیادہ کیوں ہے؟' },
  { id: 'remaining', en: 'How much money will remain before my next salary?', ur: 'اگلی تنخواہ تک کتنے پیسے بچیں گے؟' },
  { id: 'top_category', en: 'Which category is consuming most of my salary?', ur: 'کون سا زمرہ سب سے زیادہ خرچ لے رہا ہے؟' },
  { id: 'medical_kids', en: 'How much have I spent on medical expenses for my children?', ur: 'بچوں کے علاج پر کتنا خرچ ہوا؟' },
  { id: 'vehicle_year', en: 'How much did my car cost me this year?', ur: 'اس سال گاڑی پر کتنا خرچ ہوا؟' },
  { id: 'afford_50k', en: 'Can I afford a PKR 50,000 purchase this month?', ur: 'کیا اس ماہ 50,000 کی خریداری ممکن ہے؟' },
  { id: 'eid_saving', en: 'How much should I save monthly for Eid?', ur: 'عید کے لیے ماہانہ کتنی بچت کریں؟' },
  { id: 'udhaar', en: 'How much money is outstanding in Udhaar?', ur: 'ادھار میں کتنی رقم باقی ہے؟' },
  { id: 'committee', en: 'How much have I contributed to my committee?', ur: 'کمیٹی میں اب تک کتنی رقم جمع کرائی؟' },
];

export function answerAdvisorQuestion(
  question: string,
  state: KharchaState,
  isUr = false
): AdvisorAnswer {
  const q = question.toLowerCase();
  const today = todayIso();
  const currentMonth = today.slice(0, 7);
  const currentYear = today.slice(0, 4);
  const domain = state.domainV2;

  const expenseTx = state.transactions.filter(
    (tx) => tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc'
  );
  const monthExpenseTx = expenseTx.filter((tx) => tx.date.startsWith(currentMonth));

  // 1. Groceries
  if (/grocer|kiryana|ration|کریانہ|گروسری/.test(q)) {
    const totalPkr = monthExpenseTx
      .filter((tx) => tx.category === 'kiryana')
      .reduce((s, tx) => s + tx.amountPkr, 0);
    return {
      question,
      basis: 'actual_records',
      headlineMetric: formatPkr(totalPkr),
      answer: isUr
        ? `${currentMonth} میں آپ نے کریانہ/گروسری پر اصل ریکارڈ کے مطابق ${formatPkr(totalPkr)} خرچ کیے۔`
        : `Based on your recorded ledger for ${currentMonth}, you spent ${formatPkr(totalPkr)} on groceries/kiryana.`,
    };
  }

  // 2. Electricity comparison
  if (/electric|bijli|bill|بجلی|بل/.test(q)) {
    const bills = [...(domain?.electricityBills ?? [])]
      .filter((b) => !b.archivedAt)
      .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth));
    if (bills.length >= 2) {
      const latest = bills[0];
      const prev = bills[1];
      const diffPaisa = latest.actualBillPaisa - prev.actualBillPaisa;
      const unitDiff = latest.unitsBilled - prev.unitsBilled;
      return {
        question,
        basis: 'actual_records',
        headlineMetric: formatPaisaAsPkr(diffPaisa, { showSign: true }),
        answer: isUr
          ? `${latest.billingMonth} کا بل ${formatPaisaAsPkr(latest.actualBillPaisa)} (${latest.unitsBilled} یونٹس) ہے، جو ${prev.billingMonth} کے مقابلے میں ${formatPaisaAsPkr(diffPaisa, { showSign: true })} (${unitDiff >= 0 ? '+' : ''}${unitDiff} یونٹس) ہے۔`
          : `Your ${latest.billingMonth} bill is ${formatPaisaAsPkr(latest.actualBillPaisa)} (${latest.unitsBilled} kWh) vs ${prev.billingMonth} at ${formatPaisaAsPkr(prev.actualBillPaisa)} (${prev.unitsBilled} kWh) — a change of ${formatPaisaAsPkr(diffPaisa, { showSign: true })} (${unitDiff >= 0 ? '+' : ''}${unitDiff} kWh).`,
      };
    }
    const utilSpend = monthExpenseTx
      .filter((tx) => tx.category === 'utilities')
      .reduce((s, tx) => s + tx.amountPkr, 0);
    return {
      question,
      basis: 'actual_records',
      headlineMetric: formatPkr(utilSpend),
      answer: isUr
        ? `موازنہ کے لیے ابھی دو ماہ کے میٹر بل درج نہیں۔ اس ماہ کل یوٹیلٹیز خرچ ${formatPkr(utilSpend)} ہے۔`
        : `Add at least two monthly bills in Electricity & Utilities for a bill-to-bill unit comparison. Current month utilities ledger total: ${formatPkr(utilSpend)}.`,
    };
  }

  // 3. Remaining before next salary
  if (/remain|next salary|payday|بچیں|اگلی تنخواہ/.test(q)) {
    const liquidPaisa = sumPaisa(state.wallets.map((w) => pkrToPaisa(w.balancePkr)));
    const payday = domain?.salaryAllocations[0]?.paydayOfMonth || 1;
    const fc = forecastPaydayCashFlow({
      todayDate: today,
      paydayOfMonth: payday,
      startingBalancePaisa: liquidPaisa,
      recurringBills: state.recurringBills,
      incomeRecords: domain?.incomeRecords ?? [],
    });
    return {
      question,
      basis: 'calculated_estimate',
      headlineMetric: formatPaisaAsPkr(fc.projectedClosingPaisa),
      answer: isUr
        ? `اگلی تنخواہ (${fc.nextPaydayDate}، ${fc.daysUntilPayday} دن بعد) تک طے شدہ بلوں کے بعد اندازاً ${formatPaisaAsPkr(fc.projectedClosingPaisa)} باقی رہیں گے۔`
        : `After scheduled unpaid bills and expected inflows, your projected balance before payday (${fc.nextPaydayDate}, ${fc.daysUntilPayday} days) is ${formatPaisaAsPkr(fc.projectedClosingPaisa)}.`,
    };
  }

  // 4. Top spending category
  if (/top|most|categor|consum|زمرہ|زیادہ خرچ/.test(q)) {
    const byCat = new Map<string, number>();
    for (const tx of monthExpenseTx) {
      byCat.set(tx.category, (byCat.get(tx.category) ?? 0) + tx.amountPkr);
    }
    const sorted = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) {
      return {
        question,
        basis: 'actual_records',
        headlineMetric: 'PKR 0',
        answer: isUr ? 'اس ماہ ابھی کوئی اخراجات درج نہیں ہیں۔' : 'No expenses recorded yet for this month.',
      };
    }
    const [topCat, topAmt] = sorted[0];
    const income = state.settings.monthlyIncomePkr;
    const pct = income > 0 ? ` (${Math.round((topAmt / income) * 100)}% of income)` : '';
    return {
      question,
      basis: 'actual_records',
      headlineMetric: `${topCat}: ${formatPkr(topAmt)}`,
      answer: isUr
        ? `اس ماہ سب سے زیادہ خرچ "${topCat}" پر ${formatPkr(topAmt)} ہوا ہے۔`
        : `Your highest spending category in ${currentMonth} is "${topCat}" at ${formatPkr(topAmt)}${pct}.`,
    };
  }

  // 5. Medical expenses for children
  if (/medical|child|kid|health|بچوں|علاج|میڈیکل/.test(q)) {
    const kidIds = new Set(state.familyMembers.filter((m) => m.relation === 'child').map((m) => m.id));
    const kidOop = state.medicalExpenses
      .filter((e) => kidIds.has(e.memberId))
      .reduce((s, e) => s + e.outOfPocketPkr, 0);
    const kidCovered = state.medicalExpenses
      .filter((e) => kidIds.has(e.memberId))
      .reduce((s, e) => s + e.coveredPkr, 0);
    return {
      question,
      basis: 'actual_records',
      headlineMetric: formatPkr(kidOop),
      answer: isUr
        ? `بچوں کے علاج پر آپ کی جیب سے ${formatPkr(kidOop)} خرچ ہوئے (صحت کارڈ/انشورنس کور: ${formatPkr(kidCovered)})۔`
        : `Your recorded out-of-pocket medical spend for children is ${formatPkr(kidOop)} (with ${formatPkr(kidCovered)} covered by Sehat Card / insurance).`,
    };
  }

  // 6. Vehicle / car annual cost
  if (/car|vehicle|fuel|petrol|گاڑی|پیٹرول/.test(q)) {
    const fuelYear = state.fuelLogs
      .filter((l) => l.date.startsWith(currentYear))
      .reduce((s, l) => s + l.totalPkr, 0);
    const maintYear = state.maintenanceLogs
      .filter((l) => l.date.startsWith(currentYear) && l.status === 'completed')
      .reduce((s, l) => s + l.costPkr, 0);
    const total = fuelYear + maintYear;
    return {
      question,
      basis: 'actual_records',
      headlineMetric: formatPkr(total),
      answer: isUr
        ? `${currentYear} میں گاڑیوں پر کل خرچ ${formatPkr(total)} رہا (پیٹرول: ${formatPkr(fuelYear)}، مینٹیننس: ${formatPkr(maintYear)})۔`
        : `In ${currentYear}, your recorded vehicle cost is ${formatPkr(total)} (${formatPkr(fuelYear)} fuel + ${formatPkr(maintYear)} maintenance).`,
    };
  }

  // 7. Affordability check (e.g. "Can I afford a PKR 50,000 purchase?")
  if (/afford|purchase|buy|ممکن|خریداری/.test(q)) {
    const numMatch = question.match(/([\d,]{3,})/);
    const askAmount = numMatch ? Number(numMatch[1].replace(/,/g, '')) : 50000;
    const liquidPkr = state.wallets.reduce((s, w) => s + w.balancePkr, 0);
    const unpaidBillsPkr = state.recurringBills
      .filter((b) => b.lastPaidMonth !== currentMonth)
      .reduce((s, b) => s + b.amountPkr, 0);
    const safeDisposable = liquidPkr - unpaidBillsPkr;
    const canAfford = safeDisposable >= askAmount;
    return {
      question,
      basis: 'calculated_estimate',
      headlineMetric: canAfford ? (isUr ? 'ہاں (ممکن)' : 'Yes') : (isUr ? 'محتاط رہیں' : 'Stretch'),
      answer: isUr
        ? `موجودہ والٹ بیلنس (${formatPkr(liquidPkr)}) سے واجب الادا بلز (${formatPkr(unpaidBillsPkr)}) نکال کر قابلِ خرچ رقم ${formatPkr(safeDisposable)} ہے۔ ${formatPkr(askAmount)} کی خریداری کے بعد ${formatPkr(safeDisposable - askAmount)} بچیں گے۔`
        : `Your liquid wallets hold ${formatPkr(liquidPkr)} minus ${formatPkr(unpaidBillsPkr)} unpaid recurring bills = ${formatPkr(safeDisposable)} disposable. After a ${formatPkr(askAmount)} purchase, you would have ${formatPkr(safeDisposable - askAmount)} left.`,
    };
  }

  // 8. Eid savings
  if (/eid|ramadan|qurbani|عید|رمضان|قربانی/.test(q)) {
    const eidGoal =
      domain?.seasonalSavingsGoals.find((g) => /eid|fitr|adha/i.test(g.eventType)) ||
      state.eventBudgets.find((b) => /eid/i.test(b.title));
    if (eidGoal) {
      const targetPaisa = 'targetPaisa' in eidGoal ? eidGoal.targetPaisa : pkrToPaisa(eidGoal.targetPkr);
      const savedPaisa = 'savedPaisa' in eidGoal ? eidGoal.savedPaisa : pkrToPaisa(eidGoal.savedPkr);
      const calc = computeMonthlySavingForGoal(targetPaisa, savedPaisa, today, eidGoal.targetDate);
      return {
        question,
        basis: 'calculated_estimate',
        headlineMetric: `${formatPaisaAsPkr(calc.requiredMonthlyPaisa)} / mo`,
        answer: isUr
          ? `"${eidGoal.title}" کے ہدف (${formatPaisaAsPkr(targetPaisa)}) تک پہنچنے کے لیے اگلے ${calc.monthsRemaining} ماہ تک ماہانہ ${formatPaisaAsPkr(calc.requiredMonthlyPaisa)} بچت کریں۔`
          : `To reach "${eidGoal.title}" (${formatPaisaAsPkr(targetPaisa)}), save ${formatPaisaAsPkr(calc.requiredMonthlyPaisa)}/month across the next ${calc.monthsRemaining} month(s).`,
      };
    }
    return {
      question,
      basis: 'ai_suggestion',
      headlineMetric: 'Set Goal',
      answer: isUr
        ? 'موسمی پلانر میں عید یا قربانی کا ہدف مقرر کریں تاکہ عین ماہانہ بچت معلوم ہو سکے۔'
        : 'Add an Eid or Qurbani goal in the Resilience & Seasonal Planner to compute exact monthly savings.',
    };
  }

  // 9. Udhaar
  if (/udhaar|loan|debt|owed|ادھار|قرض/.test(q)) {
    const lent = state.udhaarEntries
      .filter((u) => u.direction === 'lent')
      .reduce((s, u) => s + Math.max(0, u.principalPkr - u.settledPkr), 0);
    const borrowed = state.udhaarEntries
      .filter((u) => u.direction === 'borrowed')
      .reduce((s, u) => s + Math.max(0, u.principalPkr - u.settledPkr), 0);
    return {
      question,
      basis: 'actual_records',
      headlineMetric: formatPkr(lent - borrowed, true),
      answer: isUr
        ? `آپ نے لوگوں سے ${formatPkr(lent)} لینے ہیں اور ${formatPkr(borrowed)} دینے ہیں۔ خالص فرق: ${formatPkr(lent - borrowed, true)}۔`
        : `You are owed ${formatPkr(lent)} (lent) and owe ${formatPkr(borrowed)} (borrowed). Net Udhaar position: ${formatPkr(lent - borrowed, true)}.`,
    };
  }

  // 10. Committee (BC)
  if (/committee|bc|کمیٹی/.test(q)) {
    const contributed = state.committees.reduce((sum, pool) => {
      const selfPaid = pool.members.some((m) => m.isSelf && m.paid);
      const turnsPaid = selfPaid ? pool.currentTurn : Math.max(0, pool.currentTurn - 1);
      return sum + turnsPaid * pool.installmentPkr;
    }, 0);
    return {
      question,
      basis: 'calculated_estimate',
      headlineMetric: formatPkr(contributed),
      answer: isUr
        ? `آپ کی ${state.committees.length} کمیٹیوں میں اب تک تخمینی جمع شدہ رقم ${formatPkr(contributed)} ہے۔`
        : `Across ${state.committees.length} active committee(s), your estimated cumulative contribution is ${formatPkr(contributed)}.`,
    };
  }

  // Fallback general summary
  const monthSpent = monthExpenseTx.reduce((s, tx) => s + tx.amountPkr, 0);
  const totalAssets = state.wallets.reduce((s, w) => s + w.balancePkr, 0);
  return {
    question,
    basis: 'actual_records',
    headlineMetric: formatPkr(monthSpent),
    answer: isUr
      ? `${currentMonth} کا کل خرچ ${formatPkr(monthSpent)} اور کل والٹ بیلنس ${formatPkr(totalAssets)} ہے۔ گروسری، بجلی، تنخواہ، گاڑی، میڈیکل، عید، ادھار یا کمیٹی کے بارے میں پوچھیں۔`
      : `In ${currentMonth}, your recorded spending is ${formatPkr(monthSpent)} and total wallet balance is ${formatPkr(totalAssets)}. Ask about groceries, electricity, payday balance, top category, kids' medical, car cost, affordability, Eid savings, Udhaar, or committee.`,
  };
}

/**
 * Generates deterministic spending insights, anomalies, duplicate alerts,
 * and grocery price warnings from actual local state.
 */
export function generateLocalInsights(state: KharchaState, isUr = false): FinancialInsight[] {
  const now = new Date().toISOString();
  const today = todayIso();
  const currentMonth = today.slice(0, 7);
  const insights: FinancialInsight[] = [];

  const monthExpenses = state.transactions.filter(
    (tx) => tx.date.startsWith(currentMonth) && (tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc')
  );
  const monthTotal = monthExpenses.reduce((s, tx) => s + tx.amountPkr, 0);

  // 1. Budget pace anomaly
  if (state.settings.monthlyBudgetPkr > 0 && monthTotal > state.settings.monthlyBudgetPkr) {
    insights.push({
      id: 'ins-budget-over',
      kind: 'anomaly',
      basis: 'actual_records',
      severity: 'critical',
      title: isUr ? 'ماہانہ بجٹ حد سے تجاوز' : 'Monthly Budget Exceeded',
      body: isUr
        ? `${currentMonth} کے اخراجات (${formatPkr(monthTotal)}) آپ کے مقررہ بجٹ (${formatPkr(state.settings.monthlyBudgetPkr)}) سے زیادہ ہو گئے ہیں۔`
        : `${currentMonth} spending (${formatPkr(monthTotal)}) has exceeded your monthly cap (${formatPkr(state.settings.monthlyBudgetPkr)}).`,
      dismissed: false,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    });
  }

  // 2. Single unusual transaction spike (> 2.5x average of month)
  if (monthExpenses.length >= 4) {
    const avg = monthTotal / monthExpenses.length;
    const spike = monthExpenses.find((tx) => tx.amountPkr > avg * 2.5 && tx.category !== 'rent' && tx.category !== 'education');
    if (spike) {
      insights.push({
        id: `ins-spike-${spike.id}`,
        kind: 'anomaly',
        basis: 'calculated_estimate',
        severity: 'warning',
        title: isUr ? 'غیر معمولی بڑا خرچ' : 'Unusual Spending Spike',
        body: isUr
          ? `${spike.merchant} (${formatPkr(spike.amountPkr)}) آپ کے اوسط لین دین (${formatPkr(avg)}) سے 2.5 گنا زیادہ ہے۔`
          : `${spike.merchant} (${formatPkr(spike.amountPkr)}) is more than 2.5× your average transaction this month (${formatPkr(avg)}).`,
        relatedEntityId: spike.id,
        dismissed: false,
        createdAt: now,
        updatedAt: now,
        syncStatus: 'local_only',
      });
    }
  }

  // 3. Duplicate transaction scan
  for (let i = 0; i < state.transactions.length; i++) {
    const tx = state.transactions[i];
    const matches = detectDuplicateTransactions(
      { amountPkr: tx.amountPkr, date: tx.date, merchant: tx.merchant, walletId: tx.walletId, type: tx.type },
      state.transactions.slice(i + 1),
      { maxDayWindow: 2, minScore: 85 }
    );
    if (matches.length > 0) {
      insights.push({
        id: `ins-dup-${tx.id}`,
        kind: 'duplicate_alert',
        basis: 'actual_records',
        severity: 'warning',
        title: isUr ? 'ممکنہ ڈبل اندراج' : 'Possible Duplicate Transaction',
        body: isUr
          ? `${tx.merchant} (${formatPkr(tx.amountPkr)}، ${tx.date}) ممکنہ طور پر ایک سے زیادہ بار درج ہوا ہے۔`
          : `${tx.merchant} (${formatPkr(tx.amountPkr)} on ${tx.date}) closely matches another ledger entry.`,
        relatedEntityId: tx.id,
        dismissed: false,
        createdAt: now,
        updatedAt: now,
        syncStatus: 'local_only',
      });
      break;
    }
  }

  // 4. Grocery price increase alert
  if (state.domainV2) {
    const surge = buildGroceryComparisons(state.domainV2.groceryProducts, state.domainV2.groceryPrices).find(
      (c) => c.hasIncreased && (c.priceChangePct ?? 0) >= 5
    );
    if (surge) {
      insights.push({
        id: `ins-groc-${surge.productId}`,
        kind: 'grocery_price_alert',
        basis: 'actual_records',
        severity: 'info',
        title: isUr ? 'کریانہ قیمت میں اضافہ' : `Price Increase: ${surge.productName}`,
        body: isUr
          ? `${surge.productName} کی تازہ ترین قیمت میں ${surge.priceChangePct}% اضافہ ریکارڈ ہوا۔ سستا اسٹور: ${surge.cheapestStore}۔`
          : `${surge.productName} jumped +${surge.priceChangePct}% vs your prior price entry. Lowest recorded store: ${surge.cheapestStore}.`,
        relatedEntityId: surge.productId,
        dismissed: false,
        createdAt: now,
        updatedAt: now,
        syncStatus: 'local_only',
      });
    }
  }

  // 5. Payday cash flow risk
  const liquidPaisa = sumPaisa(state.wallets.map((w) => pkrToPaisa(w.balancePkr)));
  const payday = state.domainV2?.salaryAllocations[0]?.paydayOfMonth || 1;
  const fc = forecastPaydayCashFlow({
    todayDate: today,
    paydayOfMonth: payday,
    startingBalancePaisa: liquidPaisa,
    recurringBills: state.recurringBills,
    incomeRecords: state.domainV2?.incomeRecords ?? [],
  });
  if (fc.negativeDays.length > 0) {
    insights.push({
      id: 'ins-cashflow-neg',
      kind: 'cash_flow_warning',
      basis: 'calculated_estimate',
      severity: 'critical',
      title: isUr ? 'منفی کیش فلو کا خطرہ' : 'Upcoming Negative Balance Risk',
      body: isUr
        ? `اگلی تنخواہ (${fc.nextPaydayDate}) سے پہلے ${fc.negativeDays.length} دن بیلنس صفر سے نیچے جا سکتا ہے۔`
        : `Scheduled unpaid bills may push your balance negative on ${fc.negativeDays.length} day(s) before payday (${fc.nextPaydayDate}).`,
      dismissed: false,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    });
  }

  return insights;
}
