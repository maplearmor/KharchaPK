import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  PieChart,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  computeSalaryAllocations,
  DEFAULT_SALARY_BUCKETS,
  forecastPaydayCashFlow,
} from '../services/phase2Analytics';
import { formatPaisaAsPkr, paisaToPkr, pkrToPaisa, sumPaisa } from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type { AllocationBucket, IncomeRecord, IncomeType, SalaryAllocation } from '../types/domainV2';

type SubTab = 'income' | 'allocation' | 'forecast';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const SalaryCashFlowView: React.FC = () => {
  const { state, updateDomainV2, addTransaction, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();

  const [tab, setTab] = useState<SubTab>('income');
  const existingPlan = domain.salaryAllocations[0];

  const [payday, setPayday] = useState<number>(existingPlan?.paydayOfMonth || 1);
  const [allocMap, setAllocMap] = useState<Record<AllocationBucket, number>>(() => {
    const base = {} as Record<AllocationBucket, number>;
    for (const b of DEFAULT_SALARY_BUCKETS) {
      const saved = existingPlan?.allocations.find((x) => x.bucket === b.bucket);
      base[b.bucket] = saved ? saved.percentage : b.defaultPct;
    }
    return base;
  });

  // Income form
  const [iTitle, setITitle] = useState('');
  const [iType, setIType] = useState<IncomeType>('monthly_salary');
  const [iExpected, setIExpected] = useState(String(state.settings.monthlyIncomePkr || ''));
  const [iActual, setIActual] = useState('');
  const [iDeductions, setIDeductions] = useState('0');
  const [iExpDate, setIExpDate] = useState(today);
  const [iWalletId, setIWalletId] = useState(state.wallets[0]?.id || '');

  const activeIncomes = useMemo(
    () =>
      domain.incomeRecords
        .filter((r) => !r.archivedAt)
        .sort((a, b) => b.expectedDate.localeCompare(a.expectedDate)),
    [domain.incomeRecords]
  );

  const liquidBalancePaisa = useMemo(
    () => sumPaisa(state.wallets.map((w) => pkrToPaisa(w.balancePkr))),
    [state.wallets]
  );

  const baseMonthlyIncomePaisa = pkrToPaisa(state.settings.monthlyIncomePkr || 0);

  const allocationResult = useMemo(
    () =>
      computeSalaryAllocations(
        baseMonthlyIncomePaisa,
        DEFAULT_SALARY_BUCKETS.map((b) => ({
          bucket: b.bucket,
          percentage: allocMap[b.bucket] ?? 0,
        }))
      ),
    [baseMonthlyIncomePaisa, allocMap]
  );

  const forecast = useMemo(
    () =>
      forecastPaydayCashFlow({
        todayDate: today,
        paydayOfMonth: payday,
        startingBalancePaisa: liquidBalancePaisa,
        recurringBills: state.recurringBills,
        incomeRecords: activeIncomes,
      }),
    [today, payday, liquidBalancePaisa, state.recurringBills, activeIncomes]
  );

  const maxAbsForecast = useMemo(
    () =>
      Math.max(
        10000,
        ...forecast.dailyTimeline.map((d) => Math.abs(d.projectedBalancePaisa))
      ),
    [forecast.dailyTimeline]
  );

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iTitle.trim()) return;
    const expectedPaisa = pkrToPaisa(Number(iExpected) || 0);
    const actualPaisa = pkrToPaisa(Number(iActual) || 0);
    const deductionsPaisa = pkrToPaisa(Number(iDeductions) || 0);
    if (expectedPaisa <= 0 && actualPaisa <= 0) return;

    const netActual = Math.max(0, actualPaisa);
    const isReceived = netActual > 0 && netActual >= Math.max(0, expectedPaisa - deductionsPaisa);
    const status: IncomeRecord['status'] =
      netActual === 0 ? 'expected' : isReceived ? 'received' : 'partial';

    const now = new Date().toISOString();
    const rec: IncomeRecord = {
      id: makeId('inc'),
      title: iTitle.trim(),
      incomeType: iType,
      expectedAmountPaisa: expectedPaisa,
      actualAmountPaisa: actualPaisa,
      deductionsPaisa,
      expectedDate: iExpDate,
      receivedDate: actualPaisa > 0 ? today : undefined,
      walletId: iWalletId || state.wallets[0]?.id,
      delayDays: 0,
      status,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };

    if (actualPaisa > 0 && rec.walletId) {
      addTransaction({
        type: 'income',
        amountPkr: Math.round(paisaToPkr(actualPaisa)),
        merchant: rec.title,
        category: 'other',
        walletId: rec.walletId,
        date: today,
        source: 'manual',
        notes: `${rec.incomeType.replace('_', ' ')} received`,
      });
    }

    updateDomainV2(
      (prev) => ({ ...prev, incomeRecords: [rec, ...prev.incomeRecords] }),
      {
        entityTable: 'income_records',
        entityId: rec.id,
        action: 'create',
        summary: `Added income record "${rec.title}" (${rec.status})`,
      }
    );
    setITitle('');
    setIActual('');
    notify(isUr ? 'آمدنی کا ریکارڈ محفوظ ہو گیا۔' : `Income record "${rec.title}" saved.`);
  };

  const handleMarkReceived = (rec: IncomeRecord) => {
    const netReceivePaisa = Math.max(0, rec.expectedAmountPaisa - rec.deductionsPaisa);
    const diffDays = Math.max(
      0,
      Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${rec.expectedDate}T00:00:00Z`)) / 86400000)
    );
    const walletId = rec.walletId || state.wallets[0]?.id || '';
    if (walletId && netReceivePaisa > 0) {
      addTransaction({
        type: 'income',
        amountPkr: Math.round(paisaToPkr(netReceivePaisa)),
        merchant: rec.title,
        category: 'other',
        walletId,
        date: today,
        source: 'manual',
        notes: diffDays > 0 ? `Received (${diffDays}d delay)` : 'Received on time',
      });
    }
    const now = new Date().toISOString();
    updateDomainV2(
      (prev) => ({
        ...prev,
        incomeRecords: prev.incomeRecords.map((r) =>
          r.id === rec.id
            ? { ...r, actualAmountPaisa: netReceivePaisa, receivedDate: today, delayDays: diffDays, status: 'received', updatedAt: now }
            : r
        ),
      }),
      { entityTable: 'income_records', entityId: rec.id, action: 'update', summary: `Marked "${rec.title}" received (delay ${diffDays}d)` }
    );
    notify(isUr ? 'تنخواہ موصول درج ہو کر والٹ میں شامل کر دی گئی۔' : `Marked received (${diffDays}d delay).`);
  };

  const handleSaveAllocation = () => {
    const now = new Date().toISOString();
    const plan: SalaryAllocation = {
      id: existingPlan?.id || makeId('sal'),
      name: 'Household Salary Plan',
      paydayOfMonth: Math.max(1, Math.min(28, Number(payday) || 1)),
      allocations: DEFAULT_SALARY_BUCKETS.map((b) => ({
        bucket: b.bucket,
        percentage: Math.max(0, Number(allocMap[b.bucket]) || 0),
      })),
      createdAt: existingPlan?.createdAt || now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, salaryAllocations: [plan] }),
      { entityTable: 'salary_allocations', entityId: plan.id, action: 'update', summary: `Updated salary allocation (${allocationResult.totalAllocatedPct}% allocated, payday ${plan.paydayOfMonth})` }
    );
    notify(isUr ? 'تنخواہ تقسیم پلان محفوظ ہو گیا۔' : 'Salary allocation & payday saved.');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Summary */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-headline font-bold text-xl text-on-surface">
                {isUr ? 'تنخواہ، پے ڈے اور کیش فلو' : 'Salary, Payday & Cash Flow'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {isUr
                  ? 'متوقع بمقابلہ موصولہ آمدنی، تاخیر، 9 زمروں میں بجٹ تقسیم، اور اگلی تنخواہ تک پیش گوئی۔'
                  : 'Expected vs actual income, delay tracking, 9-bucket allocation & payday cash-flow forecast.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-on-surface-variant">{isUr ? 'پے ڈے تاریخ:' : 'Payday:'}</span>
            <input
              type="number"
              min={1}
              max={28}
              dir="ltr"
              value={payday}
              onChange={(e) => setPayday(Math.max(1, Math.min(28, Number(e.target.value) || 1)))}
              className="w-16 rounded-xl bg-surface-low border border-outline-variant px-2 py-1 text-center font-semibold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'اگلی تنخواہ تک دن' : 'Days to Next Payday'}</div>
            <div className="font-headline font-bold text-base text-primary tabular-nums mt-0.5" dir="ltr">
              {forecast.daysUntilPayday}d · {formatShortDate(forecast.nextPaydayDate)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'موجودہ والٹ بیلنس' : 'Current Liquid Balance'}</div>
            <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
              {formatPaisaAsPkr(forecast.startingBalancePaisa)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'قابلِ خرچ رقم (بقیہ)' : 'Forecast Closing Balance'}</div>
            <div className={`font-headline font-bold text-base tabular-nums mt-0.5 ${forecast.projectedClosingPaisa < 0 ? 'text-error' : 'text-primary'}`} dir="ltr">
              {formatPaisaAsPkr(forecast.projectedClosingPaisa)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'منفی کیش فلو دن' : 'Negative Balance Days'}</div>
            <div className={`font-headline font-bold text-base tabular-nums mt-0.5 ${forecast.negativeDays.length > 0 ? 'text-error' : 'text-primary'}`}>
              {forecast.negativeDays.length}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap self-start p-1 rounded-full bg-surface-container gap-1">
        {(
          [
            { id: 'income', label: isUr ? 'آمدنی ریکارڈ' : 'Income & Payday', icon: Plus },
            { id: 'allocation', label: isUr ? 'تنخواہ تقسیم' : 'Salary Allocation', icon: PieChart },
            { id: 'forecast', label: isUr ? 'کیش فلو پیش گوئی' : 'Cash Flow Forecast', icon: CalendarClock },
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

      {/* TAB 1: INCOME */}
      {tab === 'income' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleAddIncome} className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'آمدنی درج کریں' : 'Record Income'}</h3>
            <input required placeholder={isUr ? 'عنوان (مثلاً دسمبر تنخواہ)' : 'Title (e.g. Dec Salary)'} value={iTitle} onChange={(e) => setITitle(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={iType} onChange={(e) => setIType(e.target.value as IncomeType)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs">
                <option value="monthly_salary">Monthly Salary</option>
                <option value="weekly_income">Weekly Income</option>
                <option value="daily_wage">Daily Wage</option>
                <option value="freelance">Freelance</option>
                <option value="business">Business</option>
                <option value="rental">Rental Income</option>
                <option value="remittance">Foreign Remittance</option>
                <option value="bonus">Bonus</option>
                <option value="advance">Salary Advance</option>
              </select>
              <input type="date" dir="ltr" value={iExpDate} onChange={(e) => setIExpDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min="0" dir="ltr" placeholder="Expected PKR" value={iExpected} onChange={(e) => setIExpected(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" min="0" dir="ltr" placeholder="Actual PKR" value={iActual} onChange={(e) => setIActual(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" min="0" dir="ltr" placeholder="Deductions" value={iDeductions} onChange={(e) => setIDeductions(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
            </div>
            <select value={iWalletId} onChange={(e) => setIWalletId(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
              {state.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
              {isUr ? 'آمدنی محفوظ کریں' : 'Save Income Record'}
            </button>
          </form>

          <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5">
            <h3 className="font-headline font-bold text-base text-on-surface mb-3">{isUr ? 'آمدنی کی ہسٹری' : 'Income Records'} ({activeIncomes.length})</h3>
            {activeIncomes.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">{isUr ? 'کوئی آمدنی ریکارڈ نہیں۔' : 'No income records yet.'}</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {activeIncomes.map((r) => (
                  <li key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">{r.title}</div>
                      <div className="text-xs text-on-surface-variant capitalize">
                        {r.incomeType.replace('_', ' ')} · Exp: {formatShortDate(r.expectedDate)}
                        {r.delayDays > 0 ? ` · ${r.delayDays}d delay` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-headline font-bold text-sm tabular-nums" dir="ltr">
                        {formatPaisaAsPkr(r.actualAmountPaisa > 0 ? r.actualAmountPaisa : r.expectedAmountPaisa - r.deductionsPaisa)}
                      </span>
                      {r.status === 'received' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {isUr ? 'موصول' : 'Received'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMarkReceived(r)}
                          className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                        >
                          {isUr ? 'موصول درج کریں' : 'Mark Received'}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SALARY ALLOCATION */}
      {tab === 'allocation' && (
        <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-headline font-bold text-base text-on-surface">
                {isUr ? 'تنخواہ کی تقسیم (9 زمرے)' : 'Monthly Salary Allocation (9 Buckets)'}
              </h3>
              <p className="text-xs text-on-surface-variant tabular-nums" dir="ltr">
                Base: {formatPaisaAsPkr(baseMonthlyIncomePaisa)} · Allocated: {allocationResult.totalAllocatedPct}%
              </p>
            </div>
            <button type="button" onClick={handleSaveAllocation} className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
              {isUr ? 'پلان محفوظ کریں' : 'Save Plan'}
            </button>
          </div>

          {allocationResult.totalAllocatedPct > 100 && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {isUr ? 'مجموعی فیصد 100% سے زیادہ ہے۔ براہ کرم درست کریں۔' : 'Total allocation exceeds 100%. Adjust percentages below.'}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DEFAULT_SALARY_BUCKETS.map((b) => {
              const comp = allocationResult.items.find((x) => x.bucket === b.bucket);
              return (
                <div key={b.bucket} className="p-3.5 rounded-xl bg-surface-low flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: b.color }} />
                      {isUr ? b.labelUr : b.labelEn}
                    </span>
                    <div className="inline-flex items-center gap-1" dir="ltr">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={allocMap[b.bucket]}
                        onChange={(e) => setAllocMap((prev) => ({ ...prev, [b.bucket]: Math.max(0, Number(e.target.value) || 0) }))}
                        className="w-14 rounded-lg bg-surface-lowest border border-outline-variant px-1.5 py-0.5 text-xs text-end tabular-nums"
                      />
                      <span className="text-xs text-on-surface-variant">%</span>
                    </div>
                  </div>
                  <div className="font-headline font-bold text-sm text-primary tabular-nums" dir="ltr">
                    {formatPaisaAsPkr(comp?.allocatedPaisa || 0)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: CASH FLOW FORECAST */}
      {tab === 'forecast' && (
        <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-headline font-bold text-base text-on-surface">
                {isUr ? 'اگلی تنخواہ تک یومیہ کیش فلو' : 'Daily Balance Forecast to Next Payday'}
              </h3>
              <p className="text-xs text-on-surface-variant tabular-nums" dir="ltr">
                Inflows: {formatPaisaAsPkr(forecast.expectedInflowsPaisa)} · Scheduled Bills: {formatPaisaAsPkr(forecast.scheduledOutflowsPaisa)}
              </p>
            </div>
            {forecast.negativeDays.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container text-xs font-semibold">
                <TrendingDown className="w-3.5 h-3.5" />
                {forecast.negativeDays.length} {isUr ? 'خطرناک دن' : 'negative day(s)'}
              </span>
            )}
          </div>

          <div className="flex items-end gap-1 h-32 pt-2 border-b border-outline-variant pb-1 overflow-x-auto" dir="ltr">
            {forecast.dailyTimeline.map((d) => {
              const pct = Math.max(6, Math.round((Math.abs(d.projectedBalancePaisa) / maxAbsForecast) * 100));
              return (
                <div key={d.date} className="flex-1 min-w-[14px] flex flex-col items-center justify-end h-full gap-1" title={`${d.date}: ${formatPaisaAsPkr(d.projectedBalancePaisa)}`}>
                  <div
                    className={`w-full max-w-[20px] rounded-t-sm ${d.isNegative ? 'bg-error' : 'bg-primary'}`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-[9px] text-on-surface-variant">{d.date.slice(8)}</span>
                </div>
              );
            })}
          </div>

          <ul className="divide-y divide-outline-variant max-h-64 overflow-y-auto">
            {forecast.dailyTimeline.filter((d) => d.events.length > 0 || d.isNegative).map((d) => (
              <li key={d.date} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-on-surface" dir="ltr">{formatShortDate(d.date)}</span>
                  <span className="text-on-surface-variant ms-2">{d.events.join(' · ') || 'Negative balance warning'}</span>
                </div>
                <span className={`font-headline font-bold tabular-nums ${d.isNegative ? 'text-error' : 'text-primary'}`} dir="ltr">
                  {formatPaisaAsPkr(d.projectedBalancePaisa)}
                </span>
              </li>
            ))}
            {forecast.dailyTimeline.every((d) => d.events.length === 0 && !d.isNegative) && (
              <li className="py-4 text-center text-xs text-on-surface-variant">
                {isUr ? 'اگلی تنخواہ تک کوئی بل یا منفی بیلنس نہیں ہے۔' : 'No unpaid bills or negative balance days before next payday.'}
              </li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
};
