import React, { useMemo, useState } from 'react';
import {
  Zap,
  Pencil,
  Trash2,
  Search,
  Smartphone,
  ArrowRight,
  SlidersHorizontal,
  BarChart3,
  CalendarRange,
  Banknote,
  ShoppingBasket,
  Sun,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { NavRoute, Transaction } from '../types/kharcha';
import { OGRA_RATES } from '../data/provinces';
import { formatPkr, formatShortDate, todayIso } from '../utils/hijri';
import {
  SpendingDonutChart,
  MonthlyBudgetBarChart,
  YearlySavingsLineChart,
  MileageFuelLineChart,
  MonthlyExpensesStackedChart,
  YearlyBillsComparisonChart,
  ExpenseMonthBucket,
  YearCompareMonth,
} from '../components/Charts';

interface DashboardViewProps {
  onNavigate: (route: NavRoute) => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenNewExpense: () => void;
  onOpenNewIncome: () => void;
}

type ChartTab = 'weekly' | 'monthly' | 'yearly' | 'vehicle' | 'health';

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onEditTransaction,
  onOpenNewExpense,
  onOpenNewIncome,
}) => {
  const { state, t, updateSettings, deleteTransaction, payRecurringBill, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const [chartTab, setChartTab] = useState<ChartTab>('weekly');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'transfer' | 'sadaqah' | 'income'>('all');
  const [editingIncome, setEditingIncome] = useState(false);
  const [incomeDraft, setIncomeDraft] = useState(String(state.settings.monthlyIncomePkr));

  const today = todayIso();
  const currentMonth = today.slice(0, 7);
  const currentYear = Number(today.slice(0, 4));
  const activeMonthIdx = Math.max(0, Math.min(11, Number(today.slice(5, 7)) - 1));

  const [expChartMode, setExpChartMode] = useState<'monthly' | 'compare'>('monthly');
  const [expScope, setExpScope] = useState<'all' | 'bills'>('all');
  const [yearA, setYearA] = useState<number>(currentYear);
  const [yearB, setYearB] = useState<number>(currentYear - 1);

  const metrics = useMemo(() => {
    const walletAssets = state.wallets.reduce((sum, w) => sum + w.balancePkr, 0);
    const totalBorrowed = state.udhaarEntries
      .filter((u) => u.direction === 'borrowed')
      .reduce((sum, u) => sum + Math.max(0, u.principalPkr - u.settledPkr), 0);
    const totalLent = state.udhaarEntries
      .filter((u) => u.direction === 'lent')
      .reduce((sum, u) => sum + Math.max(0, u.principalPkr - u.settledPkr), 0);

    const spentToday = state.transactions
      .filter((tx) => tx.date === today && (tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc'))
      .reduce((sum, tx) => sum + tx.amountPkr, 0);

    const spentMonth = state.transactions
      .filter((tx) => tx.date.startsWith(currentMonth) && (tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc'))
      .reduce((sum, tx) => sum + tx.amountPkr, 0);

    const recordedMonthIncome = state.transactions
      .filter((tx) => tx.date.startsWith(currentMonth) && tx.type === 'income')
      .reduce((sum, tx) => sum + tx.amountPkr, 0);

    const configuredIncome = Math.max(0, state.settings.monthlyIncomePkr || 0);
    const effectiveMonthIncome = recordedMonthIncome > 0 ? recordedMonthIncome : configuredIncome;
    const derivedBudgetFromIncome = Math.round(
      effectiveMonthIncome * (1 - Math.max(0, Math.min(80, state.settings.targetSavingsPct || 0)) / 100)
    );
    const effectiveMonthlyBudget =
      state.settings.monthlyBudgetPkr > 0
        ? state.settings.monthlyBudgetPkr
        : derivedBudgetFromIncome;
    const effectiveDailyLimit =
      state.settings.dailyLimitPkr > 0
        ? state.settings.dailyLimitPkr
        : Math.round(effectiveMonthlyBudget / 30);

    const netMonthCashFlow = effectiveMonthIncome - spentMonth;
    const remainingDaily = effectiveDailyLimit - spentToday;
    const pctDaily =
      effectiveDailyLimit > 0
        ? Math.min(100, Math.round((spentToday / effectiveDailyLimit) * 100))
        : spentToday > 0
          ? 100
          : 0;

    return {
      walletAssets,
      totalBorrowed,
      totalLent,
      spentToday,
      spentMonth,
      recordedMonthIncome,
      configuredIncome,
      effectiveMonthIncome,
      effectiveMonthlyBudget,
      effectiveDailyLimit,
      netMonthCashFlow,
      remainingDaily,
      pctDaily,
    };
  }, [state, today, currentMonth]);

  const handleSaveQuickIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const income = Math.max(0, Number(incomeDraft) || 0);
    const pct = Math.max(0, Math.min(80, state.settings.targetSavingsPct || 0));
    const budget = Math.max(0, Math.round(income * (1 - pct / 100)));
    const daily = Math.max(0, Math.round(budget / 30));
    updateSettings({
      monthlyIncomePkr: income,
      monthlyBudgetPkr: budget,
      dailyLimitPkr: daily,
    });
    setEditingIncome(false);
    notify(
      isUr
        ? `ماہانہ آمدنی محفوظ: ${formatPkr(income)} (بجٹ: ${formatPkr(budget)})`
        : `Monthly income saved: ${formatPkr(income)} (Budget: ${formatPkr(budget)})`
    );
  };

  const donutSlices = useMemo(() => {
    const groups = {
      kiryana: 0,
      utilities: 0,
      fuel: 0,
      medical: 0,
      sadaqah: 0,
      other: 0,
    };
    state.transactions
      .filter((tx) => tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc')
      .forEach((tx) => {
        if (tx.category === 'kiryana' || tx.category === 'dining') groups.kiryana += tx.amountPkr;
        else if (tx.category === 'utilities' || tx.category === 'telecom') groups.utilities += tx.amountPkr;
        else if (tx.category === 'fuel' || tx.category === 'transport') groups.fuel += tx.amountPkr;
        else if (tx.category === 'medical') groups.medical += tx.amountPkr;
        else if (tx.category === 'sadaqah') groups.sadaqah += tx.amountPkr;
        else groups.other += tx.amountPkr;
      });
    return [
      { label: isUr ? 'گروسری' : 'Groceries', value: groups.kiryana, color: 'var(--md-primary)' },
      { label: isUr ? 'یوٹیلٹیز' : 'Utilities', value: groups.utilities, color: 'var(--md-secondary)' },
      { label: isUr ? 'پیٹرول و سفر' : 'Fuel & Transit', value: groups.fuel, color: 'var(--color-accent)' },
      { label: isUr ? 'میڈیکل' : 'Medical', value: groups.medical, color: '#6b9e78' },
      { label: isUr ? 'صدقہ' : 'Sadaqah', value: groups.sadaqah, color: '#83d99b' },
      { label: isUr ? 'دیگر' : 'Other', value: groups.other, color: '#9aa59a' },
    ].filter((s) => s.value > 0);
  }, [state.transactions, isUr]);

  const hasAnyExpense = donutSlices.length > 0;

  const monthlyBars = useMemo(() => {
    const sums = { kiryana: 0, utilities: 0, fuel: 0, medical: 0, rentEdu: 0, other: 0 };
    state.transactions
      .filter(
        (tx) =>
          tx.date.startsWith(currentMonth) &&
          (tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc')
      )
      .forEach((tx) => {
        if (tx.category === 'kiryana' || tx.category === 'dining') sums.kiryana += tx.amountPkr;
        else if (tx.category === 'utilities' || tx.category === 'telecom') sums.utilities += tx.amountPkr;
        else if (tx.category === 'fuel' || tx.category === 'transport') sums.fuel += tx.amountPkr;
        else if (tx.category === 'medical') sums.medical += tx.amountPkr;
        else if (tx.category === 'rent' || tx.category === 'education') sums.rentEdu += tx.amountPkr;
        else sums.other += tx.amountPkr;
      });
    const cap = metrics.effectiveMonthlyBudget;
    return [
      { label: isUr ? 'کریانہ' : 'Kiryana', budget: Math.round(cap * 0.25), actual: sums.kiryana, color: 'var(--md-primary)' },
      { label: isUr ? 'بلز' : 'Bills', budget: Math.round(cap * 0.2), actual: sums.utilities, color: 'var(--md-secondary)' },
      { label: isUr ? 'کرایہ/تعلیم' : 'Rent/Edu', budget: Math.round(cap * 0.25), actual: sums.rentEdu, color: '#7C3AED' },
      { label: isUr ? 'پیٹرول' : 'Fuel', budget: Math.round(cap * 0.12), actual: sums.fuel, color: 'var(--color-accent)' },
      { label: isUr ? 'میڈیکل' : 'Medical', budget: Math.round(cap * 0.08), actual: sums.medical, color: '#E11D48' },
      { label: isUr ? 'دیگر' : 'Other', budget: Math.round(cap * 0.1), actual: sums.other, color: '#0F766E' },
    ];
  }, [state.transactions, currentMonth, metrics.effectiveMonthlyBudget, isUr]);

  const yearlySavings = useMemo(() => {
    const namesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const namesUr = ['جن', 'فر', 'مار', 'اپر', 'مئی', 'جون', 'جول', 'اگ', 'ست', 'اک', 'نو', 'دس'];
    const now = new Date();
    const points: Array<{ month: string; savingsPkr: number }> = [];

    for (let back = 5; back >= 0; back--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - back, 1);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;

      const monthExp = state.transactions
        .filter((tx) => tx.date.startsWith(key) && (tx.type === 'expense' || tx.type === 'sadaqah' || tx.type === 'bc'))
        .reduce((s, tx) => s + tx.amountPkr, 0);
      const monthIncTx = state.transactions
        .filter((tx) => tx.date.startsWith(key) && tx.type === 'income')
        .reduce((s, tx) => s + tx.amountPkr, 0);

      const isCurr = key === currentMonth;
      const monthInc =
        monthIncTx > 0
          ? monthIncTx
          : isCurr || monthExp > 0
            ? state.settings.monthlyIncomePkr
            : 0;

      points.push({
        month: isUr ? namesUr[m] : namesEn[m],
        savingsPkr: monthInc - monthExp,
      });
    }
    return points;
  }, [state.transactions, state.settings.monthlyIncomePkr, currentMonth, isUr]);

  const vehicleTrend = useMemo(() => {
    const logs = [...state.fuelLogs].sort((a, b) => a.odometerKm - b.odometerKm);
    if (logs.length >= 2) {
      return logs.slice(-4).map((l) => ({
        label: formatShortDate(l.date).slice(0, 6),
        kmPerLiter: l.kmPerLiter || 0,
        fuelPricePkr: Math.round(l.pricePerLiterPkr),
      }));
    }
    return [
      { label: isUr ? 'اکتوبر' : 'Oct', kmPerLiter: 0, fuelPricePkr: 248 },
      { label: isUr ? 'نومبر' : 'Nov', kmPerLiter: 0, fuelPricePkr: 250 },
      { label: isUr ? 'دسمبر' : 'Dec', kmPerLiter: 0, fuelPricePkr: Math.round(OGRA_RATES.petrolPkr) },
    ];
  }, [state.fuelLogs, isUr]);

  const memberHealthSpend = useMemo(
    () =>
      state.familyMembers.map((m) => ({
        id: m.id,
        name: m.name,
        total: state.medicalExpenses
          .filter((e) => e.memberId === m.id)
          .reduce((s, e) => s + e.outOfPocketPkr, 0),
      })),
    [state.familyMembers, state.medicalExpenses]
  );

  const availableYears = useMemo(() => {
    const yearSet = new Set<number>([currentYear, currentYear - 1]);
    state.transactions.forEach((tx) => {
      const y = Number(tx.date.slice(0, 4));
      if (Number.isFinite(y) && y > 2000 && y < 2100) yearSet.add(y);
    });
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [state.transactions, currentYear]);

  const monthLabels = useMemo(
    () =>
      isUr
        ? ['جن', 'فر', 'مار', 'اپر', 'مئی', 'جون', 'جول', 'اگ', 'ست', 'اک', 'نو', 'دس']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    [isUr]
  );

  const expenseLegend = useMemo(
    () => [
      { key: 'utilities', label: isUr ? 'بلز و یوٹیلٹیز' : 'Bills & Utilities', color: '#006A4E' },
      { key: 'kiryana', label: isUr ? 'کریانہ و کھانا' : 'Groceries & Dining', color: '#0EA5E9' },
      { key: 'rentEdu', label: isUr ? 'کرایہ و تعلیم' : 'Rent & Education', color: '#7C3AED' },
      { key: 'fuel', label: isUr ? 'پیٹرول و سفر' : 'Fuel & Transit', color: '#D97706' },
      { key: 'medical', label: isUr ? 'میڈیکل' : 'Medical', color: '#E11D48' },
      { key: 'other', label: isUr ? 'دیگر و صدقہ' : 'Other & Sadaqah', color: '#0F766E' },
    ],
    [isUr]
  );

  const matchesExpenseScope = (tx: Transaction) => {
    if (tx.type !== 'expense' && tx.type !== 'sadaqah' && tx.type !== 'bc') return false;
    if (expScope === 'bills') {
      return (
        tx.category === 'utilities' ||
        tx.category === 'telecom' ||
        tx.category === 'rent' ||
        tx.category === 'education'
      );
    }
    return true;
  };

  const expenseGroupKey = (cat: string) => {
    if (cat === 'utilities') return 'utilities';
    if (cat === 'kiryana' || cat === 'dining') return 'kiryana';
    if (cat === 'rent' || cat === 'education') return 'rentEdu';
    if (cat === 'fuel' || cat === 'transport') return 'fuel';
    if (cat === 'medical') return 'medical';
    return 'other';
  };

  const expenseBuckets = useMemo<ExpenseMonthBucket[]>(() => {
    const totalsByMonth = Array.from({ length: 12 }, () => ({
      utilities: 0,
      kiryana: 0,
      rentEdu: 0,
      fuel: 0,
      medical: 0,
      other: 0,
    }));

    state.transactions.forEach((tx) => {
      if (!matchesExpenseScope(tx)) return;
      const y = Number(tx.date.slice(0, 4));
      if (y !== yearA) return;
      const mIdx = Number(tx.date.slice(5, 7)) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      const key = expenseGroupKey(tx.category);
      totalsByMonth[mIdx][key] += tx.amountPkr;
    });

    return totalsByMonth.map((vals, monthIdx) => {
      const categories = expenseLegend.map((item) => ({
        key: item.key,
        label: item.label,
        color: item.color,
        value: vals[item.key as keyof typeof vals] || 0,
      }));
      const total = categories.reduce((sum, c) => sum + c.value, 0);
      return {
        month: monthLabels[monthIdx],
        monthIdx,
        total,
        categories,
      };
    });
  }, [state.transactions, yearA, expScope, expenseLegend, monthLabels]);

  const yearCompareMonths = useMemo<YearCompareMonth[]>(() => {
    const sumsA = new Array<number>(12).fill(0);
    const sumsB = new Array<number>(12).fill(0);

    state.transactions.forEach((tx) => {
      if (!matchesExpenseScope(tx)) return;
      const y = Number(tx.date.slice(0, 4));
      const mIdx = Number(tx.date.slice(5, 7)) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      if (y === yearA) sumsA[mIdx] += tx.amountPkr;
      if (y === yearB) sumsB[mIdx] += tx.amountPkr;
    });

    return monthLabels.map((month, monthIdx) => ({
      month,
      monthIdx,
      yearA: sumsA[monthIdx],
      yearB: sumsB[monthIdx],
    }));
  }, [state.transactions, yearA, yearB, expScope, monthLabels]);

  const expenseStats = useMemo(() => {
    const ytdTotal = expenseBuckets.reduce((s, b) => s + b.total, 0);
    const yearBTotal = yearCompareMonths.reduce((s, m) => s + m.yearB, 0);
    const currentMonthTotal = expenseBuckets[activeMonthIdx]?.total || 0;
    const monthsWithData = expenseBuckets.filter((b) => b.total > 0).length;
    const monthlyAvg = monthsWithData > 0 ? Math.round(ytdTotal / monthsWithData) : 0;
    const peakBucket = expenseBuckets.reduce(
      (best, b) => (b.total > best.total ? b : best),
      expenseBuckets[0]
    );
    const yoyDiff = ytdTotal - yearBTotal;
    const yoyDiffPct = yearBTotal > 0 ? ((ytdTotal - yearBTotal) / yearBTotal) * 100 : null;
    return {
      ytdTotal,
      yearBTotal,
      currentMonthTotal,
      monthlyAvg,
      peakBucket,
      yoyDiff,
      yoyDiffPct,
    };
  }, [expenseBuckets, yearCompareMonths, activeMonthIdx]);

  const upcomingBills = useMemo(
    () => state.recurringBills.filter((b) => b.lastPaidMonth !== currentMonth).slice(0, 4),
    [state.recurringBills, currentMonth]
  );

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (!q) return true;
      const walletName = state.wallets.find((w) => w.id === tx.walletId)?.name || '';
      return (
        tx.merchant.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        walletName.toLowerCase().includes(q)
      );
    });
  }, [state.transactions, state.wallets, search, typeFilter]);

  const maxMemberHealth = Math.max(1, ...memberHealthSpend.map((m) => m.total));

  const categoryLabel = (cat: string) => {
    const map: Record<string, string> = {
      kiryana: t('catKiryana'),
      utilities: t('catUtilities'),
      transport: t('catTransport'),
      telecom: t('catTelecom'),
      medical: t('catMedical'),
      fuel: t('catFuel'),
      sadaqah: t('catSadaqah'),
      committee: t('catCommittee'),
      education: t('catEducation'),
      rent: t('catRent'),
      dining: t('catDining'),
      other: t('catOther'),
    };
    return map[cat] || cat;
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Hero Card: Full-width clean Household overview */}
      <article className="rounded-3xl bg-gradient-to-br from-primary/[0.04] via-surface-lowest to-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-7 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary font-headline font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
              {t('household').charAt(0).toUpperCase()}
            </div>
            <div className="font-headline font-bold text-base text-on-surface truncate">
              {t('household')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 px-2 py-1.5 -me-2 rounded-lg active:bg-secondary-container/50 transition-colors"
          >
            {t('editProfile')}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-on-surface-variant tracking-wide uppercase">
              {t('remainingDailyBudget')}
            </p>
            <h1
              className={`font-headline font-extrabold text-[2.25rem] sm:text-[2.85rem] leading-[1.08] tracking-tight mt-1.5 tabular-nums ${
                metrics.remainingDaily < 0 ? 'text-error' : 'text-on-surface'
              }`}
              dir="ltr"
            >
              {formatPkr(metrics.remainingDaily)}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-2 tabular-nums">
              <span dir="ltr">{formatPkr(metrics.effectiveDailyLimit)}</span> {t('dailyLimitSuffix')} ·{' '}
              <span className="font-semibold text-on-surface">{metrics.pctDaily}%</span> {t('spentToday')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNewIncome}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-full bg-secondary-container text-on-secondary-container text-xs sm:text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> {t('addIncome')}
            </button>
            <button
              type="button"
              onClick={onOpenNewExpense}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-full bg-primary text-on-primary text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> {t('logExpense')}
            </button>
          </div>
        </div>

        {/* Sleek Daily Progress Bar */}
        <div className="flex flex-col gap-2">
          <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                metrics.remainingDaily < 0 ? 'bg-error' : 'bg-primary'
              }`}
              style={{ width: `${metrics.pctDaily}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
            <span>
              {t('monthlyLabel')}:{' '}
              <span className="font-semibold text-on-surface" dir="ltr">
                {formatPkr(metrics.spentMonth)}
              </span>{' '}
              / <span dir="ltr">{formatPkr(metrics.effectiveMonthlyBudget)}</span>
            </span>
            <span className="font-semibold text-on-surface tabular-nums">
              {metrics.effectiveMonthlyBudget > 0
                ? `${Math.min(999, Math.round((metrics.spentMonth / metrics.effectiveMonthlyBudget) * 100))}%`
                : '0%'}
            </span>
          </div>
        </div>

        {/* Hairline-divided 2x3 Cash Flow & Net Worth Summary (zero nested boxes) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 pt-5 border-t border-outline-variant/60">
          <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
              <span>{t('monthlyIncomeLabel')}</span>
              <button
                type="button"
                onClick={() => {
                  setIncomeDraft(String(state.settings.monthlyIncomePkr));
                  setEditingIncome((v) => !v);
                }}
                className="text-[11px] font-semibold text-primary hover:underline px-1.5 py-0.5 -me-1.5 rounded active:bg-secondary-container/50"
              >
                {editingIncome ? t('cancel') : t('editIncomeBtn')}
              </button>
            </div>
            {editingIncome ? (
              <form onSubmit={handleSaveQuickIncome} className="flex items-center gap-2 mt-1.5">
                <input
                  type="number"
                  min={0}
                  step={500}
                  dir="ltr"
                  value={incomeDraft}
                  onChange={(e) => setIncomeDraft(e.target.value)}
                  className="w-full min-w-0 min-h-[38px] rounded-xl bg-surface-lowest border border-primary px-3 py-1.5 text-sm font-bold tabular-nums text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold shrink-0 active:scale-[0.98] transition-all"
                >
                  {t('save')}
                </button>
              </form>
            ) : (
              <>
                <div className="font-headline font-bold text-lg text-primary tabular-nums" dir="ltr">
                  {formatPkr(metrics.effectiveMonthIncome)}
                </div>
                <div className="text-[11px] text-on-surface-variant">
                  {metrics.recordedMonthIncome > 0 ? t('recordedIncomeNote') : t('plannedIncomeNote')}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="text-xs text-on-surface-variant">{t('spentThisMonth')}</div>
            <div className="font-headline font-bold text-lg text-on-surface tabular-nums" dir="ltr">
              {formatPkr(metrics.spentMonth)}
            </div>
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="text-xs text-on-surface-variant">{t('netCashFlow')}</div>
            <div
              className={`font-headline font-bold text-lg tabular-nums ${
                metrics.netMonthCashFlow < 0 ? 'text-error' : 'text-primary'
              }`}
              dir="ltr"
            >
              {formatPkr(metrics.netMonthCashFlow)}
            </div>
          </div>

          <div className="flex flex-col gap-0.5 sm:pt-4 sm:border-t sm:border-outline-variant/40">
            <div className="text-xs text-on-surface-variant">{t('totalAssets')}</div>
            <div className="font-headline font-bold text-base sm:text-lg text-primary tabular-nums" dir="ltr">
              {formatPkr(metrics.walletAssets)}
            </div>
          </div>

          <div className="flex flex-col gap-0.5 sm:pt-4 sm:border-t sm:border-outline-variant/40">
            <div className="text-xs text-on-surface-variant">{t('totalLiabilities')}</div>
            <div className="font-headline font-bold text-base sm:text-lg text-error tabular-nums" dir="ltr">
              {formatPkr(metrics.totalBorrowed)}
            </div>
          </div>

          <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-1 sm:pt-4 sm:border-t sm:border-outline-variant/40">
            <div className="text-xs text-on-surface-variant">{t('receivableLent')}</div>
            <div className="font-headline font-bold text-base sm:text-lg text-on-surface tabular-nums" dir="ltr">
              {formatPkr(metrics.totalLent)}
            </div>
          </div>
        </div>
      </article>

      {/* Dynamic Monthly Expenses & Year-over-Year Bills Comparison */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </span>
              <h2 className="font-headline font-bold text-lg text-on-surface tracking-tight">
                {t('monthlyExpensesTitle')}
              </h2>
            </div>
            <p className="text-xs text-on-surface-variant mt-1">{t('monthlyExpensesSub')}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            {/* Scope Toggle: All Expenses vs Bills Only */}
            <div className="flex-1 sm:flex-none inline-flex p-1 rounded-full bg-surface-container">
              <button
                type="button"
                onClick={() => setExpScope('all')}
                className={`flex-1 sm:flex-none px-3.5 min-h-[36px] rounded-full text-xs font-semibold transition-all whitespace-nowrap text-center ${
                  expScope === 'all'
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('allExpenses')}
              </button>
              <button
                type="button"
                onClick={() => setExpScope('bills')}
                className={`flex-1 sm:flex-none px-3.5 min-h-[36px] rounded-full text-xs font-semibold transition-all whitespace-nowrap text-center ${
                  expScope === 'bills'
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('billsOnly')}
              </button>
            </div>

            {/* Mode Toggle: Monthly vs Compare Years */}
            <div className="flex-1 sm:flex-none inline-flex p-1 rounded-full bg-surface-container">
              <button
                type="button"
                onClick={() => setExpChartMode('monthly')}
                className={`flex-1 sm:flex-none px-3.5 min-h-[36px] rounded-full text-xs font-semibold transition-all whitespace-nowrap text-center ${
                  expChartMode === 'monthly'
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('monthly')}
              </button>
              <button
                type="button"
                onClick={() => setExpChartMode('compare')}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  expChartMode === 'compare'
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5 shrink-0" />
                {t('compareYears')}
              </button>
            </div>

            {/* Year Selector(s) */}
            <div className="w-full sm:w-auto inline-flex items-center justify-center sm:justify-end gap-2 shrink-0" dir="ltr">
              <select
                aria-label="Primary year"
                value={yearA}
                onChange={(e) => setYearA(Number(e.target.value))}
                className="flex-1 sm:flex-none min-h-[40px] px-4 rounded-full bg-surface-container border border-transparent text-xs font-semibold text-on-surface focus:border-primary focus:outline-none tabular-nums"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {expChartMode === 'compare' && (
                <>
                  <span className="text-xs text-on-surface-variant font-medium shrink-0">{t('vsLabel')}</span>
                  <select
                    aria-label="Comparison year"
                    value={yearB}
                    onChange={(e) => setYearB(Number(e.target.value))}
                    className="flex-1 sm:flex-none min-h-[40px] px-4 rounded-full bg-surface-container border border-transparent text-xs font-semibold text-on-surface focus:border-primary focus:outline-none tabular-nums"
                  >
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Chart Body */}
        {expChartMode === 'monthly' ? (
          <MonthlyExpensesStackedChart
            buckets={expenseBuckets}
            legend={expenseLegend}
            budgetLinePkr={expScope === 'all' ? metrics.effectiveMonthlyBudget : 0}
            activeMonthIdx={activeMonthIdx}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <YearlyBillsComparisonChart
              months={yearCompareMonths}
              yearA={yearA}
              yearB={yearB}
              activeMonthIdx={activeMonthIdx}
            />
            {expenseStats.yearBTotal === 0 && (
              <p className="text-xs text-on-surface-variant bg-surface-low rounded-xl px-3.5 py-2.5">
                {t('noPriorYearBills')}
              </p>
            )}
          </div>
        )}

        {/* Hairline-divided 4-Metric KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pt-4 border-t border-outline-variant/60">
          <div>
            <div className="text-xs text-on-surface-variant">
              {t('ytdSpend')} ({yearA})
            </div>
            <div className="font-headline font-bold text-base sm:text-lg text-primary tabular-nums mt-0.5" dir="ltr">
              {formatPkr(expenseStats.ytdTotal)}
            </div>
          </div>

          <div>
            <div className="text-xs text-on-surface-variant">
              {expChartMode === 'compare' ? `${yearB} ${t('ytdSpend')}` : t('thisMonth')}
            </div>
            <div
              className="font-headline font-bold text-base sm:text-lg text-on-surface tabular-nums mt-0.5"
              dir="ltr"
              style={expChartMode === 'compare' ? { color: '#B45309' } : undefined}
            >
              {formatPkr(
                expChartMode === 'compare' ? expenseStats.yearBTotal : expenseStats.currentMonthTotal
              )}
            </div>
          </div>

          <div>
            <div className="text-xs text-on-surface-variant">
              {expChartMode === 'compare' ? t('yoyDifference') : t('monthlyAverage')}
            </div>
            {expChartMode === 'compare' ? (
              <div
                className={`font-headline font-bold text-base sm:text-lg tabular-nums mt-0.5 ${
                  expenseStats.yoyDiff > 0
                    ? 'text-error'
                    : expenseStats.yoyDiff < 0
                      ? 'text-primary'
                      : 'text-on-surface'
                }`}
                dir="ltr"
              >
                {expenseStats.yoyDiff > 0 ? '+' : ''}
                {formatPkr(expenseStats.yoyDiff)}
                {expenseStats.yoyDiffPct !== null
                  ? ` (${expenseStats.yoyDiffPct >= 0 ? '+' : ''}${expenseStats.yoyDiffPct.toFixed(0)}%)`
                  : ''}
              </div>
            ) : (
              <div className="font-headline font-bold text-base sm:text-lg text-on-surface tabular-nums mt-0.5" dir="ltr">
                {formatPkr(expenseStats.monthlyAvg)}
              </div>
            )}
          </div>

          <div>
            <div className="text-xs text-on-surface-variant">{t('peakMonth')}</div>
            <div className="font-headline font-bold text-base sm:text-lg text-on-surface tabular-nums mt-0.5 truncate" dir="ltr">
              {expenseStats.peakBucket && expenseStats.peakBucket.total > 0
                ? `${expenseStats.peakBucket.month} · ${formatPkr(expenseStats.peakBucket.total)}`
                : 'PKR 0'}
            </div>
          </div>
        </div>
      </section>

      {/* Money Flow Charts + Upcoming Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-headline font-bold text-lg text-on-surface tracking-tight">{t('moneyFlow')}</h2>
            <div
              role="tablist"
              aria-label="Chart timeframe"
              className="inline-flex flex-nowrap overflow-x-auto no-scrollbar gap-1 p-1 rounded-full bg-surface-container max-w-full"
            >
              {([
                { key: 'weekly', label: t('weekly') },
                { key: 'monthly', label: t('monthly') },
                { key: 'yearly', label: t('yearly') },
                { key: 'vehicle', label: t('vehicle') },
                { key: 'health', label: t('health') },
              ] as { key: ChartTab; label: string }[]).map((tab) => (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={chartTab === tab.key}
                  onClick={() => setChartTab(tab.key)}
                  className={`px-3 min-h-[34px] rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    chartTab === tab.key
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-1">
            {chartTab === 'weekly' &&
              (hasAnyExpense ? (
                <SpendingDonutChart slices={donutSlices} centerSub={t('totalSpend')} />
              ) : (
                <div className="p-8 rounded-2xl bg-surface-low text-center flex flex-col items-center gap-3">
                  <p className="text-sm text-on-surface-variant">{t('noExpensesYet')}</p>
                  <button
                    type="button"
                    onClick={onOpenNewExpense}
                    className="min-h-[40px] px-5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
                  >
                    + {t('logExpense')}
                  </button>
                </div>
              ))}
            {chartTab === 'monthly' && <MonthlyBudgetBarChart data={monthlyBars} />}
            {chartTab === 'yearly' && <YearlySavingsLineChart points={yearlySavings} />}
            {chartTab === 'vehicle' && <MileageFuelLineChart points={vehicleTrend} />}
            {chartTab === 'health' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>{t('familyHealthSpend')}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('medical')}
                    className="text-primary font-semibold hover:underline"
                  >
                    {t('openMedicalModule')}
                  </button>
                </div>
                <div
                  className="grid gap-3 items-end h-36 pt-2 border-b border-outline-variant/60 pb-2"
                  style={{ gridTemplateColumns: `repeat(${Math.max(1, memberHealthSpend.length)}, minmax(0, 1fr))` }}
                >
                  {memberHealthSpend.map((m, idx) => (
                    <div key={m.id} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="text-[11px] font-mono text-on-surface-variant tabular-nums" dir="ltr">
                        {(m.total / 1000).toFixed(1)}k
                      </span>
                      <div
                        className="w-8 sm:w-10 rounded-t-lg transition-all duration-300"
                        style={{
                          height: m.total > 0 ? `${Math.max(10, Math.round((m.total / maxMemberHealth) * 78))}%` : '4px',
                          backgroundColor: m.total > 0 ? (idx % 2 === 0 ? 'var(--md-primary)' : 'var(--color-accent)') : 'var(--md-surface-high)',
                        }}
                      />
                      <span className="text-xs text-on-surface-variant truncate max-w-full">{m.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Upcoming Bills */}
        <section className="lg:col-span-5 rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-bold text-lg text-on-surface tracking-tight">{t('upcomingBills')}</h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap px-2 py-1 -me-2 rounded-lg active:bg-secondary-container/50"
            >
              {t('viewCalendar')}
            </button>
          </div>

          {upcomingBills.length === 0 ? (
            <div className="p-6 rounded-2xl bg-surface-low text-center text-sm text-on-surface-variant flex-1 flex items-center justify-center">
              {t('allBillsPaid')}
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/50 flex-1">
              {upcomingBills.map((b) => (
                <li key={b.id} className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-on-surface truncate">{b.title}</div>
                    <div className="text-xs text-on-surface-variant mt-0.5">
                      {t('dueDay')} {b.dueDayOfMonth} · {categoryLabel(b.category)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-headline font-bold text-sm text-on-surface tabular-nums" dir="ltr">
                      {formatPkr(b.amountPkr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => payRecurringBill(b.id)}
                      className="min-h-[34px] px-3.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold hover:opacity-90 active:scale-[0.97] transition-all"
                    >
                      {t('pay')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-2">
            <span className="text-xs text-on-surface-variant inline-flex items-center gap-1.5 min-w-0 truncate">
              <Smartphone className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate">{t('autoParseSms')}</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('wallets')}
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              {t('walletsAndSmsLink')}
            </button>
          </div>
        </section>
      </div>

      {/* Recent Activity Ledger */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold text-lg text-on-surface tracking-tight">{t('recentActivity')}</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t('recentActivitySub')}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                notify(
                  isUr
                    ? 'کسی بھی لین دین میں ترمیم یا حذف کے لیے پنسل بٹن دبائیں۔'
                    : 'Tip: Click the pencil icon on any transaction to edit or delete it.'
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-surface-container text-xs font-semibold text-on-surface-variant hover:text-on-surface active:scale-[0.98] transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> {t('editFlow')}
            </button>
            <button
              type="button"
              onClick={onOpenNewExpense}
              className="min-h-[38px] px-4 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              + {t('logExpense')}
            </button>
          </div>
        </div>

        {/* Search & scrollable type filter */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-on-surface-variant absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full min-h-[42px] ps-10 pe-4 rounded-full bg-surface-low border border-outline-variant/60 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
            />
          </div>
          <div className="inline-flex flex-nowrap overflow-x-auto no-scrollbar gap-1 p-1 rounded-full bg-surface-container max-w-full">
            {(['all', 'expense', 'transfer', 'sadaqah', 'income'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTypeFilter(tf)}
                className={`px-3.5 min-h-[34px] rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  typeFilter === tf ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(tf)}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-low text-center flex flex-col items-center gap-2">
            <p className="text-sm text-on-surface-variant">
              {state.transactions.length === 0 ? t('noExpensesYet') : t('noTxMatch')}
            </p>
            {state.transactions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                }}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {t('resetFilters')}
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/50">
            {filteredTx.slice(0, 12).map((tx) => {
              const walletName = state.wallets.find((w) => w.id === tx.walletId)?.name || t('walletsLabel');
              const isCredit = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              return (
                <li
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-3 hover:bg-surface-low/60 -mx-2 px-2 rounded-2xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl font-headline font-bold text-xs flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-secondary-container text-primary'
                          : isTransfer
                            ? 'bg-surface-container text-on-surface-variant'
                            : 'bg-surface-low text-on-surface'
                      }`}
                    >
                      {(tx.merchant || categoryLabel(tx.category)).charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-on-surface truncate">{tx.merchant}</div>
                      <div className="text-xs text-on-surface-variant mt-0.5 truncate">
                        <span>{isTransfer ? t('transferNotExpense') : categoryLabel(tx.category)}</span>
                        {' · '}
                        {walletName}
                        {' · '}
                        <span dir="ltr">{formatShortDate(tx.date)}</span>
                        {tx.source === 'sms' ? ' · SMS' : ''}
                        {tx.sehatCoveredPkr ? ` · ${t('sehatCard')} ${formatPkr(tx.sehatCoveredPkr)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    <span
                      className={`font-headline font-bold text-sm tabular-nums whitespace-nowrap me-1 ${
                        isCredit ? 'text-primary' : isTransfer ? 'text-on-surface-variant' : 'text-on-surface'
                      }`}
                      dir="ltr"
                    >
                      {isCredit ? '+' : isTransfer ? '⇄ ' : '-'}
                      {formatPkr(tx.amountPkr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      aria-label={`${t('edit')} ${tx.merchant}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary active:scale-95 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTransaction(tx.id)}
                      aria-label={`${t('delete')} ${tx.merchant}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error active:scale-95 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Quick Access: Pakistan Household Modules — 2-col Bento on Mobile, 4-col on Desktop */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {([
          {
            route: 'electricity' as NavRoute,
            icon: Zap,
            tone: 'primary',
            title: t('navElectricityFull'),
            sub: isUr ? 'میٹرز، ٹیرف اور بلز' : 'Meters, Tariffs & Bills',
          },
          {
            route: 'grocery' as NavRoute,
            icon: ShoppingBasket,
            tone: 'primary',
            title: t('navGroceryFull'),
            sub: isUr ? 'قیمت موازنہ اور راشن لسٹ' : 'Store Compare & Lists',
          },
          {
            route: 'salary' as NavRoute,
            icon: Banknote,
            tone: 'primary',
            title: t('navSalaryFull'),
            sub: isUr ? 'تنخواہ تقسیم اور کیش فلو' : 'Allocation & Forecast',
          },
          {
            route: 'solar' as NavRoute,
            icon: Sun,
            tone: 'accent',
            title: t('navSolarFull'),
            sub: isUr ? 'پیداوار اور نیٹ میٹرنگ' : 'Generation & Payback',
          },
          {
            route: 'education' as NavRoute,
            icon: GraduationCap,
            tone: 'primary',
            title: t('navEducationFull'),
            sub: isUr ? 'اسکول فیس اور سالانہ رپورٹ' : 'School Fees & Reports',
          },
          {
            route: 'resilience' as NavRoute,
            icon: ShieldAlert,
            tone: 'primary',
            title: t('navResilienceFull'),
            sub: isUr ? 'ایمرجنسی فنڈ، مہنگائی و پلانر' : 'Emergency, Inflation & Goals',
          },
          {
            route: 'advisor' as NavRoute,
            icon: Sparkles,
            tone: 'accent',
            title: t('navAdvisorFull'),
            sub: isUr ? 'آف لائن سوال و جواب اور الرٹس' : 'Offline Q&A & Anomalies',
          },
          {
            route: 'family' as NavRoute,
            icon: ShieldCheck,
            tone: 'primary',
            title: t('navFamilyFull'),
            sub: isUr ? 'اراکین کے کردار اور رازداری' : 'Roles, Privacy & Audit',
          },
        ]).map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.route}
              type="button"
              onClick={() => onNavigate(mod.route)}
              className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-start hover:border-primary/50 active:scale-[0.98] transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    mod.tone === 'accent'
                      ? 'bg-tertiary-container text-on-tertiary-container'
                      : 'bg-secondary-container text-primary'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <div className="min-w-0">
                  <div className="font-headline font-semibold text-[13px] sm:text-sm text-on-surface truncate">
                    {mod.title}
                  </div>
                  <div className="text-[11px] sm:text-xs text-on-surface-variant truncate mt-0.5">
                    {mod.sub}
                  </div>
                </div>
              </div>
              <ArrowRight className="hidden sm:block w-4 h-4 text-on-surface-variant shrink-0" />
            </button>
          );
        })}
      </section>
    </div>
  );
};
