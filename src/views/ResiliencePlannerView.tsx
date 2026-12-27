import React, { useMemo, useState } from 'react';
import { ShieldAlert, TrendingUp, CalendarHeart, Plus, CheckCircle2, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  computeEmergencyCoverage,
  computeMonthlySavingForGoal,
  computePersonalInflation,
  DEFAULT_INFLATION_BASKET_ITEMS,
} from '../services/phase3Analytics';
import { formatPaisaAsPkr, pkrToPaisa } from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type {
  EmergencyFund,
  InflationBasket,
  InflationPriceHistory,
  SeasonalEventType,
  SeasonalSavingsGoal,
} from '../types/domainV2';

type SubTab = 'emergency' | 'inflation' | 'seasonal';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const SEASONAL_PRESETS: Array<{ type: SeasonalEventType; labelEn: string; labelUr: string; hijri?: boolean }> = [
  { type: 'ramadan', labelEn: 'Ramadan Groceries', labelUr: 'رمضان راشن', hijri: true },
  { type: 'eid_ul_fitr', labelEn: 'Eid-ul-Fitr / Eidi', labelUr: 'عید الفطر و عیدی', hijri: true },
  { type: 'eid_ul_adha', labelEn: 'Eid-ul-Adha / Qurbani', labelUr: 'قربانی / عید الاضحیٰ', hijri: true },
  { type: 'ashura', labelEn: 'Ashura / Niaz', labelUr: 'عاشورہ و نیاز', hijri: true },
  { type: 'shab_e_barat', labelEn: 'Shab-e-Barat', labelUr: 'شب برات', hijri: true },
  { type: 'school_admission', labelEn: 'School Admissions', labelUr: 'اسکول داخلے' },
  { type: 'wedding', labelEn: 'Family Wedding', labelUr: 'خاندانی شادی' },
  { type: 'winter_heating', labelEn: 'Winter Heating / Clothes', labelUr: 'سردیوں کی تیاری' },
  { type: 'summer_electricity', labelEn: 'Summer Electricity Buffer', labelUr: 'گرمیوں کا بجلی بفر' },
  { type: 'vacation', labelEn: 'Northern Areas Trip', labelUr: 'سیاحتی سفر' },
  { type: 'renovation', labelEn: 'Home Renovation', labelUr: 'گھر کی مرمت' },
];

export const ResiliencePlannerView: React.FC = () => {
  const { state, updateDomainV2, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();

  const [tab, setTab] = useState<SubTab>('emergency');

  // Emergency Fund
  const existingFund = domain.emergencyFunds[0] || null;
  const [efTarget, setEfTarget] = useState(String(state.settings.monthlyBudgetPkr * 6 || 300000));
  const [efMonthly, setEfMonthly] = useState('25000');
  const [efTxAmt, setEfTxAmt] = useState('');
  const [efTxNote, setEfTxNote] = useState('');

  // Inflation
  const basket = domain.inflationBaskets[0] || null;
  const [infItemKey, setInfItemKey] = useState(DEFAULT_INFLATION_BASKET_ITEMS[0].key);
  const [infMonth, setInfMonth] = useState(today.slice(0, 7));
  const [infPrice, setInfPrice] = useState('');

  // Seasonal Goal
  const [sgType, setSgType] = useState<SeasonalEventType>('eid_ul_adha');
  const [sgTitle, setSgTitle] = useState('');
  const [sgDate, setSgDate] = useState('2027-05-17');
  const [sgTarget, setSgTarget] = useState('');
  const [sgConfirmed, setSgConfirmed] = useState(false);

  const monthlyEssentialPaisa = pkrToPaisa(state.settings.monthlyBudgetPkr || 0);
  const coverage = useMemo(
    () => (existingFund ? computeEmergencyCoverage(existingFund, monthlyEssentialPaisa) : null),
    [existingFund, monthlyEssentialPaisa]
  );

  const inflationResult = useMemo(
    () => (basket ? computePersonalInflation(basket, domain.inflationPriceHistory) : null),
    [basket, domain.inflationPriceHistory]
  );

  const handleCreateFund = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const fund: EmergencyFund = {
      id: makeId('ef'),
      name: 'Household Emergency Fund',
      targetPaisa: pkrToPaisa(Math.max(1000, Number(efTarget) || 0)),
      currentPaisa: 0,
      monthlyContributionPaisa: pkrToPaisa(Math.max(0, Number(efMonthly) || 0)),
      history: [],
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({ ...prev, emergencyFunds: [fund] }));
    notify(isUr ? 'ایمرجنسی فنڈ تیار ہو گیا۔' : 'Emergency fund initialized.');
  };

  const handleFundAction = (kind: 'contribution' | 'withdrawal') => {
    if (!existingFund) return;
    const amtPaisa = pkrToPaisa(Math.max(0, Number(efTxAmt) || 0));
    if (amtPaisa <= 0) return;
    const nextCurrent =
      kind === 'contribution'
        ? existingFund.currentPaisa + amtPaisa
        : Math.max(0, existingFund.currentPaisa - amtPaisa);
    const now = new Date().toISOString();
    updateDomainV2((prev) => ({
      ...prev,
      emergencyFunds: prev.emergencyFunds.map((f) =>
        f.id === existingFund.id
          ? {
              ...f,
              currentPaisa: nextCurrent,
              updatedAt: now,
              history: [
                { id: makeId('efh'), date: today, type: kind, amountPaisa: amtPaisa, note: efTxNote.trim() || undefined },
                ...f.history,
              ],
            }
          : f
      ),
    }));
    setEfTxAmt('');
    setEfTxNote('');
    notify(kind === 'contribution' ? 'Emergency deposit recorded.' : 'Emergency withdrawal recorded.');
  };

  const handleInitBasket = () => {
    const now = new Date().toISOString();
    const b: InflationBasket = {
      id: makeId('bsk'),
      name: 'Pakistan Household Basket',
      itemKeys: [...DEFAULT_INFLATION_BASKET_ITEMS],
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({ ...prev, inflationBaskets: [b] }));
    notify(isUr ? 'ذاتی مہنگائی ٹوکری تیار ہے۔' : 'Household inflation basket created.');
  };

  const handleAddBasketPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!basket || !(Number(infPrice) > 0)) return;
    const now = new Date().toISOString();
    const rec: InflationPriceHistory = {
      id: makeId('iph'),
      basketId: basket.id,
      itemKey: infItemKey,
      month: infMonth,
      unitPricePaisa: pkrToPaisa(Number(infPrice)),
      source: 'recorded',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({
      ...prev,
      inflationPriceHistory: [
        rec,
        ...prev.inflationPriceHistory.filter(
          (x) => !(x.basketId === basket.id && x.itemKey === infItemKey && x.month === infMonth)
        ),
      ],
    }));
    setInfPrice('');
    notify(isUr ? 'ماہانہ قیمت محفوظ ہو گئی۔' : 'Recorded monthly basket price.');
  };

  const handleAddSeasonalGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = SEASONAL_PRESETS.find((p) => p.type === sgType);
    const title = sgTitle.trim() || (isUr ? preset?.labelUr : preset?.labelEn) || 'Seasonal Goal';
    const targetPaisa = pkrToPaisa(Number(sgTarget) || 0);
    if (targetPaisa <= 0) return;
    const calc = computeMonthlySavingForGoal(targetPaisa, 0, today, sgDate);
    const now = new Date().toISOString();
    const goal: SeasonalSavingsGoal = {
      id: makeId('sg'),
      title,
      eventType: sgType,
      targetDate: sgDate,
      isDateConfirmedByAuthority: sgConfirmed,
      targetPaisa,
      savedPaisa: 0,
      monthlyContributionPaisa: calc.requiredMonthlyPaisa,
      category: 'other',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({ ...prev, seasonalSavingsGoals: [goal, ...prev.seasonalSavingsGoals] }));
    setSgTitle('');
    setSgTarget('');
    notify(isUr ? 'موسمی بچت ہدف محفوظ ہو گیا۔' : `Goal "${title}" added.`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="inline-flex flex-wrap self-start p-1 rounded-full bg-surface-container gap-1">
        {(
          [
            { id: 'emergency', label: isUr ? 'ایمرجنسی فنڈ' : 'Emergency Fund', icon: ShieldAlert },
            { id: 'inflation', label: isUr ? 'ذاتی مہنگائی' : 'Inflation Tracker', icon: TrendingUp },
            { id: 'seasonal', label: isUr ? 'موسمی و تہوار پلانر' : 'Seasonal Planner', icon: CalendarHeart },
          ] as const
        ).map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => setTab(it.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold ${
                tab === it.id ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {it.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EMERGENCY FUND */}
      {tab === 'emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {!existingFund ? (
            <form onSubmit={handleCreateFund} className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-headline font-bold text-lg text-on-surface">{isUr ? 'ایمرجنسی فنڈ شروع کریں' : 'Set Up Emergency Fund'}</h3>
              <label className="text-xs text-on-surface-variant">
                {isUr ? 'ہدف رقم (PKR)' : 'Target Amount (PKR)'}
                <input type="number" min="1000" required dir="ltr" value={efTarget} onChange={(e) => setEfTarget(e.target.value)} className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
              </label>
              <label className="text-xs text-on-surface-variant">
                {isUr ? 'ماہانہ بچت حصہ (PKR)' : 'Monthly Contribution (PKR)'}
                <input type="number" min="0" dir="ltr" value={efMonthly} onChange={(e) => setEfMonthly(e.target.value)} className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
              </label>
              <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">{isUr ? 'فنڈ بنائیں' : 'Create Fund'}</button>
            </form>
          ) : (
            <>
              <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-on-surface-variant">{isUr ? 'موجودہ ایمرجنسی بچت' : 'Current Emergency Savings'}</p>
                    <h3 className="font-headline font-bold text-3xl text-primary tabular-nums mt-0.5" dir="ltr">
                      {formatPaisaAsPkr(existingFund.currentPaisa)}
                    </h3>
                    <p className="text-xs text-on-surface-variant tabular-nums" dir="ltr">
                      Target: {formatPaisaAsPkr(existingFund.targetPaisa)} · {coverage?.monthsCovered ?? 0} months covered
                    </p>
                  </div>
                </div>
                {coverage && (
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{isUr ? '3 ماہ کا تحفظ' : '3-Month Expense Coverage'}</span>
                        <span className="tabular-nums font-semibold" dir="ltr">{coverage.threeMonthPct}% ({formatPaisaAsPkr(coverage.threeMonthTargetPaisa)})</span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-high overflow-hidden"><div className="h-full rounded-full bg-primary" style={{ width: `${coverage.threeMonthPct}%` }} /></div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{isUr ? '6 ماہ کا تحفظ' : '6-Month Expense Coverage'}</span>
                        <span className="tabular-nums font-semibold" dir="ltr">{coverage.sixMonthPct}% ({formatPaisaAsPkr(coverage.sixMonthTargetPaisa)})</span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-high overflow-hidden"><div className="h-full rounded-full" style={{ width: `${coverage.sixMonthPct}%`, backgroundColor: '#c59b27' }} /></div>
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {coverage.monthsToTarget === 0
                        ? isUr ? 'ماشاءاللہ! آپ کا ایمرجنسی ہدف پورا ہو چکا ہے۔' : 'Target achieved!'
                        : coverage.monthsToTarget !== null
                          ? `${isUr ? 'تخمینی تکمیل:' : 'Est. completion:'} ~${coverage.monthsToTarget} months`
                          : isUr ? 'ماہانہ حصہ مقرر کریں۔' : 'Set a monthly contribution to project completion.'}
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="1" dir="ltr" placeholder="Amount PKR" value={efTxAmt} onChange={(e) => setEfTxAmt(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
                    <input placeholder="Note" value={efTxNote} onChange={(e) => setEfTxNote(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => handleFundAction('contribution')} className="py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">{isUr ? '+ جمع کریں' : '+ Deposit'}</button>
                    <button type="button" onClick={() => handleFundAction('withdrawal')} className="py-2 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">{isUr ? '− نکالیں' : '− Withdraw'}</button>
                  </div>
                </div>
              </section>

              <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5">
                <h3 className="font-headline font-bold text-base text-on-surface mb-3">{isUr ? 'لین دین کی ہسٹری' : 'Emergency Fund History'}</h3>
                {existingFund.history.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">{isUr ? 'کوئی اندراج نہیں۔' : 'No deposits or withdrawals yet.'}</p>
                ) : (
                  <ul className="divide-y divide-outline-variant">
                    {existingFund.history.map((h) => (
                      <li key={h.id} className="py-2.5 flex justify-between text-xs">
                        <span>{formatShortDate(h.date)} · {h.note || h.type}</span>
                        <span className={`font-bold tabular-nums ${h.type === 'contribution' ? 'text-primary' : 'text-error'}`} dir="ltr">
                          {h.type === 'contribution' ? '+' : '-'}{formatPaisaAsPkr(h.amountPaisa)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: PERSONAL INFLATION TRACKER */}
      {tab === 'inflation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {!basket ? (
            <div className="lg:col-span-12 rounded-2xl bg-surface-lowest border border-outline-variant p-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-on-surface-variant">
                {isUr
                  ? 'اپنی گھریلو ٹوکری (آٹا، چاول، گھی، پیٹرول، بجلی، گیس، اسکول فیس) سے ذاتی مہنگائی ناپیں۔'
                  : 'Track your personal household inflation basket (strictly separate from official PBS national CPI).'}
              </p>
              <button type="button" onClick={handleInitBasket} className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
                {isUr ? 'گھریلو ٹوکری شروع کریں' : 'Initialize Household Basket'}
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleAddBasketPrice} className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
                <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'ماہانہ قیمت درج کریں' : 'Record Basket Item Price'}</h3>
                <select value={infItemKey} onChange={(e) => setInfItemKey(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
                  {basket.itemKeys.map((it) => <option key={it.key} value={it.key}>{it.label} ({it.monthlyQuantity} {it.unit}/mo)</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="month" dir="ltr" value={infMonth} onChange={(e) => setInfMonth(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm" />
                  <input type="number" min="1" required dir="ltr" placeholder="Unit PKR" value={infPrice} onChange={(e) => setInfPrice(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
                </div>
                <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">{isUr ? 'محفوظ کریں' : 'Save Monthly Price'}</button>
                <p className="text-[11px] text-on-surface-variant bg-surface-low rounded-xl p-2.5">
                  {isUr
                    ? 'یہ آپ کی اصل ریکارڈ کردہ قیمتوں پر مبنی ذاتی مہنگائی ہے، PBS قومی CPI نہیں۔'
                    : 'Computed from your recorded prices only — kept clearly distinct from official PBS national CPI.'}
                </p>
              </form>

              <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                {inflationResult && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-surface-low">
                      <div className="text-xs text-on-surface-variant">{isUr ? 'تازہ ٹوکری لاگت' : 'Latest Basket'}</div>
                      <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">{formatPaisaAsPkr(inflationResult.latestCostPaisa)}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-surface-low">
                      <div className="text-xs text-on-surface-variant">MoM</div>
                      <div className={`font-headline font-bold text-base tabular-nums mt-0.5 ${(inflationResult.momChangePct ?? 0) > 0 ? 'text-error' : 'text-primary'}`} dir="ltr">
                        {inflationResult.momChangePct !== null ? `${inflationResult.momChangePct > 0 ? '+' : ''}${inflationResult.momChangePct}%` : '—'}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-surface-low">
                      <div className="text-xs text-on-surface-variant">{isUr ? 'قوتِ خرید' : 'Purchasing Power'}</div>
                      <div className="font-headline font-bold text-base text-error tabular-nums mt-0.5" dir="ltr">
                        {inflationResult.purchasingPowerDropPct !== null ? `-${inflationResult.purchasingPowerDropPct}%` : '—'}
                      </div>
                    </div>
                  </div>
                )}
                <ul className="divide-y divide-outline-variant">
                  {inflationResult?.months.map((m) => (
                    <li key={m.month} className="py-2.5 flex justify-between text-sm">
                      <span dir="ltr">{m.month} <span className="text-xs text-on-surface-variant">({m.itemsRecorded} items)</span></span>
                      <span className="font-headline font-bold tabular-nums" dir="ltr">{formatPaisaAsPkr(m.basketCostPaisa)}</span>
                    </li>
                  ))}
                  {(!inflationResult || inflationResult.months.length === 0) && (
                    <li className="py-6 text-center text-sm text-on-surface-variant">{isUr ? 'موازنہ کے لیے کم از کم دو ماہ کی قیمتیں درج کریں۔' : 'Record item prices across months to calculate personal inflation.'}</li>
                  )}
                </ul>
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 3: SEASONAL & FAMILY PLANNER */}
      {tab === 'seasonal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleAddSeasonalGoal} className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-primary" /> {isUr ? 'نیا موسمی ہدف' : 'Add Seasonal Goal'}
            </h3>
            <select value={sgType} onChange={(e) => setSgType(e.target.value as SeasonalEventType)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
              {SEASONAL_PRESETS.map((p) => <option key={p.type} value={p.type}>{isUr ? p.labelUr : p.labelEn}</option>)}
            </select>
            <input placeholder={isUr ? 'حسبِ ضرورت عنوان (اختیاری)' : 'Custom title (optional)'} value={sgTitle} onChange={(e) => setSgTitle(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" dir="ltr" value={sgDate} onChange={(e) => setSgDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm" />
              <input type="number" min="1" required dir="ltr" placeholder="Target PKR" value={sgTarget} onChange={(e) => setSgTarget(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-on-surface">
              <input type="checkbox" checked={sgConfirmed} onChange={(e) => setSgConfirmed(e.target.checked)} />
              {isUr ? 'سرکاری چاند/تاریخ کی تصدیق ہو چکی ہے' : 'Date confirmed by official announcement'}
            </label>
            <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">{isUr ? 'ہدف محفوظ کریں' : 'Add Savings Goal'}</button>
          </form>

          <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'فعال موسمی بچت اہداف' : 'Active Seasonal Goals'} ({domain.seasonalSavingsGoals.length})</h3>
            {domain.seasonalSavingsGoals.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">{isUr ? 'کوئی موسمی ہدف شامل نہیں ہے۔' : 'No seasonal goals created yet.'}</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {domain.seasonalSavingsGoals.map((g) => {
                  const calc = computeMonthlySavingForGoal(g.targetPaisa, g.savedPaisa, today, g.targetDate);
                  const pct = g.targetPaisa > 0 ? Math.min(100, Math.round((g.savedPaisa / g.targetPaisa) * 100)) : 0;
                  return (
                    <li key={g.id} className="py-3.5 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-on-surface">{g.title}</div>
                          <div className="text-xs text-on-surface-variant inline-flex items-center gap-2">
                            <span dir="ltr">{formatShortDate(g.targetDate)}</span>
                            <span className="inline-flex items-center gap-1">
                              {g.isDateConfirmedByAuthority ? <CheckCircle2 className="w-3 h-3 text-primary" /> : <Clock className="w-3 h-3 text-tertiary" />}
                              {g.isDateConfirmedByAuthority ? (isUr ? 'تصدیق شدہ' : 'Confirmed') : (isUr ? 'ممکنہ / رویتِ ہلال' : 'Pending sighting')}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateDomainV2((prev) => ({
                              ...prev,
                              seasonalSavingsGoals: prev.seasonalSavingsGoals.map((x) =>
                                x.id === g.id ? { ...x, savedPaisa: Math.min(x.targetPaisa, x.savedPaisa + calc.requiredMonthlyPaisa) } : x
                              ),
                            }));
                            notify(`Saved ${formatPaisaAsPkr(calc.requiredMonthlyPaisa)} toward ${g.title}.`);
                          }}
                          className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold tabular-nums"
                          dir="ltr"
                        >
                          +{formatPaisaAsPkr(calc.requiredMonthlyPaisa)} / mo
                        </button>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-on-surface-variant tabular-nums" dir="ltr">
                        <span>{formatPaisaAsPkr(g.savedPaisa)} / {formatPaisaAsPkr(g.targetPaisa)}</span>
                        <span>{calc.monthsRemaining} mo left</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
