import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  FileSpreadsheet,
  Printer,
  Pencil,
  Plus,
  Minus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MedicalEpisode, MedicalExpense, MedicalSubCategory } from '../types/kharcha';
import { downloadTextFile, formatPkr, formatShortDate, toCsv, todayIso } from '../utils/hijri';
import { SalaryVsMedicalChart } from '../components/Charts';

export const MedicalView: React.FC = () => {
  const {
    state,
    t,
    updateSettings,
    setKidsCount,
    updateFamilyMember,
    addMedicalEpisode,
    updateMedicalEpisode,
    addMedicalExpense,
    updateMedicalExpense,
    notify,
  } = useStore();

  const isUr = state.settings.language === 'ur';
  const [selectedMemberId, setSelectedMemberId] = useState<string>('all');
  const [editingSalary, setEditingSalary] = useState(false);
  const [salaryDraft, setSalaryDraft] = useState(String(state.settings.monthlyIncomePkr));
  const [editingKidsNames, setEditingKidsNames] = useState(false);

  // Episode form
  const [showEpisodeForm, setShowEpisodeForm] = useState(false);
  const [editingEp, setEditingEp] = useState<MedicalEpisode | null>(null);
  const [epTitle, setEpTitle] = useState('');
  const [epMemberId, setEpMemberId] = useState(state.familyMembers[0]?.id || '');
  const [epDate, setEpDate] = useState(todayIso());
  const [epOut, setEpOut] = useState('');
  const [epCov, setEpCov] = useState('0');
  const [epCovSrc, setEpCovSrc] = useState<MedicalEpisode['coverageSource']>('sehat_card');

  // Medical bill form
  const [showBillForm, setShowBillForm] = useState(false);
  const [editingBill, setEditingBill] = useState<MedicalExpense | null>(null);
  const [billProvider, setBillProvider] = useState('');
  const [billCat, setBillCat] = useState<MedicalSubCategory>('lab');
  const [billMemberId, setBillMemberId] = useState(state.familyMembers[0]?.id || '');
  const [billDate, setBillDate] = useState(todayIso());
  const [billTotal, setBillTotal] = useState('');
  const [billCov, setBillCov] = useState('0');
  const [billCovSrc, setBillCovSrc] = useState<MedicalExpense['coverageSource']>('sehat_card');

  const kids = useMemo(() => state.familyMembers.filter((m) => m.relation === 'child'), [state.familyMembers]);

  const totals = useMemo(() => {
    const outOfPocket = state.medicalExpenses.reduce((s, e) => s + e.outOfPocketPkr, 0);
    const covered = state.medicalExpenses.reduce((s, e) => s + e.coveredPkr, 0);
    const gross = outOfPocket + covered;
    const epOut = state.medicalEpisodes.reduce((s, e) => s + e.outOfPocketPkr, 0);
    const displayOut = Math.max(outOfPocket, epOut);
    const salaryPct = state.settings.monthlyIncomePkr > 0
      ? (displayOut / state.settings.monthlyIncomePkr) * 100
      : 0;
    return {
      outOfPocket: displayOut,
      covered: Math.max(covered, state.medicalEpisodes.reduce((s, e) => s + e.coveredPkr, 0)),
      gross: gross || displayOut + Math.max(covered, state.medicalEpisodes.reduce((s, e) => s + e.coveredPkr, 0)),
      salaryPct,
    };
  }, [state.medicalExpenses, state.medicalEpisodes, state.settings.monthlyIncomePkr]);

  const trendData = useMemo(() => {
    const months = [
      { key: '2026-07', label: isUr ? 'جولائی' : 'Jul' },
      { key: '2026-08', label: isUr ? 'اگست' : 'Aug' },
      { key: '2026-09', label: isUr ? 'ستمبر' : 'Sep' },
      { key: '2026-10', label: isUr ? 'اکتوبر' : 'Oct' },
      { key: '2026-11', label: isUr ? 'نومبر' : 'Nov' },
      { key: '2026-12', label: isUr ? 'دسمبر' : 'Dec' },
    ];
    return months.map((m) => {
      const expenseSum = state.medicalExpenses
        .filter((e) => e.date.startsWith(m.key))
        .reduce((s, e) => s + e.outOfPocketPkr, 0);
      const episodeSum = state.medicalEpisodes
        .filter((ep) => ep.startDate.startsWith(m.key))
        .reduce((s, ep) => s + ep.outOfPocketPkr, 0);
      return {
        month: m.label,
        salaryPkr: state.settings.monthlyIncomePkr,
        medicalPkr: Math.max(expenseSum, episodeSum),
      };
    });
  }, [isUr, state.medicalExpenses, state.medicalEpisodes, state.settings.monthlyIncomePkr]);

  const memberName = (id: string) =>
    state.familyMembers.find((m) => m.id === id)?.name || (isUr ? 'فرد' : 'Member');

  const relationLabel = (rel: string) => {
    if (!isUr) return rel;
    if (rel === 'self') return 'خود';
    if (rel === 'spouse') return 'شریک حیات';
    if (rel === 'child') return 'بچہ';
    if (rel === 'parent') return 'والدین';
    return 'دیگر';
  };

  const subCatLabel = (cat: MedicalSubCategory) => {
    if (!isUr) return cat;
    if (cat === 'lab') return 'لیب ٹیسٹ';
    if (cat === 'doctor') return 'ڈاکٹر';
    if (cat === 'pharmacy') return 'ادویات';
    return 'ہسپتال';
  };

  const filteredEpisodes = state.medicalEpisodes.filter(
    (e) => selectedMemberId === 'all' || e.memberId === selectedMemberId
  );
  const filteredBills = state.medicalExpenses.filter(
    (b) => selectedMemberId === 'all' || b.memberId === selectedMemberId
  );

  const openEditEpisode = (ep: MedicalEpisode) => {
    setEditingEp(ep);
    setEpTitle(ep.title);
    setEpMemberId(ep.memberId);
    setEpDate(ep.startDate);
    setEpOut(String(ep.outOfPocketPkr));
    setEpCov(String(ep.coveredPkr));
    setEpCovSrc(ep.coverageSource);
    setShowEpisodeForm(true);
  };

  const handleSaveEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    const out = Math.max(0, Number(epOut) || 0);
    const cov = Math.max(0, Number(epCov) || 0);
    if (editingEp) {
      updateMedicalEpisode({
        ...editingEp,
        title: epTitle.trim() || editingEp.title,
        memberId: epMemberId || state.familyMembers[0]?.id || '',
        startDate: epDate,
        outOfPocketPkr: out,
        coveredPkr: cov,
        coverageSource: epCovSrc,
      });
    } else {
      addMedicalEpisode({
        title: epTitle.trim() || (isUr ? 'کلینک وزٹ' : 'Clinic Visit'),
        memberId: epMemberId || state.familyMembers[0]?.id || '',
        startDate: epDate,
        status: 'active',
        visits: 1,
        outOfPocketPkr: out,
        coveredPkr: cov,
        coverageSource: epCovSrc,
      });
    }
    setShowEpisodeForm(false);
    setEditingEp(null);
    setEpTitle('');
    setEpOut('');
    setEpCov('0');
  };

  const openEditBill = (b: MedicalExpense) => {
    setEditingBill(b);
    setBillProvider(b.provider);
    setBillCat(b.subCategory);
    setBillMemberId(b.memberId);
    setBillDate(b.date);
    setBillTotal(String(b.totalBillPkr));
    setBillCov(String(b.coveredPkr));
    setBillCovSrc(b.coverageSource);
    setShowBillForm(true);
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const tot = Math.max(0, Number(billTotal) || 0);
    const cov = Math.min(tot, Math.max(0, Number(billCov) || 0));
    const out = tot - cov;
    if (editingBill) {
      updateMedicalExpense({
        ...editingBill,
        provider: billProvider.trim() || editingBill.provider,
        subCategory: billCat,
        memberId: billMemberId || state.familyMembers[0]?.id || '',
        date: billDate,
        totalBillPkr: tot,
        coveredPkr: cov,
        outOfPocketPkr: out,
        coverageSource: billCovSrc,
      });
    } else {
      addMedicalExpense({
        provider: billProvider.trim() || 'Chughtai Lab',
        subCategory: billCat,
        memberId: billMemberId || state.familyMembers[0]?.id || '',
        date: billDate,
        totalBillPkr: tot,
        coveredPkr: cov,
        outOfPocketPkr: out,
        coverageSource: billCovSrc,
        walletId: state.wallets[0]?.id || '',
      });
    }
    setShowBillForm(false);
    setEditingBill(null);
    setBillProvider('');
    setBillTotal('');
    setBillCov('0');
  };

  const handleExportCsv = () => {
    const csv = toCsv(
      state.medicalExpenses.map((b) => ({
        Date: b.date,
        Member: memberName(b.memberId),
        Provider: b.provider,
        Category: b.subCategory,
        TotalBillPKR: b.totalBillPkr,
        CoverageSource: b.coverageSource,
        CoveredPKR: b.coveredPkr,
        OutOfPocketPKR: b.outOfPocketPkr,
      }))
    );
    downloadTextFile(`KharchaPK_Medical_${todayIso()}.csv`, csv, 'text/csv;charset=utf-8;');
    notify(isUr ? 'میڈیکل رپورٹ CSV کے طور پر محفوظ ہو گئی۔' : 'Medical report exported as CSV.');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: Hero + Salary vs Medical */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-on-surface-variant">{t('medicalTitle')}</span>
              <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                {formatPkr(totals.outOfPocket)}
              </h1>
              <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
                {t('gross')} <span dir="ltr">{formatPkr(totals.gross)}</span> ·{' '}
                {state.medicalEpisodes.filter((e) => e.status === 'active').length} {t('activeEpisodes')}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" /> {t('sehatCard')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface-low">
            <div>
              <div className="text-xs text-on-surface-variant">{t('sehatCovered')}</div>
              <div className="font-headline font-bold text-base text-primary tabular-nums" dir="ltr">
                {formatPkr(totals.covered)}
              </div>
            </div>
            <div>
              <div className="text-xs text-on-surface-variant">{t('pctOfSalary')}</div>
              <div className="font-headline font-bold text-base text-on-surface tabular-nums">
                {totals.salaryPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
            <span className="text-xs font-medium text-on-surface-variant">{t('exportMedicalReport')}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-primary" /> CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
              >
                <Printer className="w-3.5 h-3.5" /> {t('printPdf')}
              </button>
            </div>
          </div>
        </article>

        <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('salaryVsMed')}</h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                {isUr
                  ? `جیب سے میڈیکل خرچ ماہانہ تنخواہ کا ${totals.salaryPct.toFixed(1)}% ہے`
                  : `Out-of-pocket medical is ${totals.salaryPct.toFixed(1)}% of monthly salary.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSalaryDraft(String(state.settings.monthlyIncomePkr));
                setEditingSalary((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs font-semibold text-on-surface tabular-nums"
              dir="ltr"
            >
              <Pencil className="w-3 h-3 text-primary" />
              {formatPkr(state.settings.monthlyIncomePkr)}
            </button>
          </div>

          {editingSalary && (
            <div className="p-3 rounded-xl bg-surface-low flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={salaryDraft}
                onChange={(e) => setSalaryDraft(e.target.value)}
                className="flex-1 rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm font-mono tabular-nums"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => {
                  const val = Math.max(0, Number(salaryDraft) || 0);
                  updateSettings({ monthlyIncomePkr: val });
                  setEditingSalary(false);
                  notify(
                    isUr
                      ? `ماہانہ تنخواہ ${formatPkr(val)} اپڈیٹ کر دی گئی۔`
                      : `Monthly salary updated to ${formatPkr(val)}.`
                  );
                }}
                className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
              >
                {t('updateSalary')}
              </button>
            </div>
          )}

          <SalaryVsMedicalChart data={trendData} />
        </section>
      </div>

      {/* Row 2: Family Members + Kids Count Stepper + Editable Names */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline font-bold text-lg text-on-surface">{t('familyMembers')}</h2>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-low border border-outline-variant">
              <span className="text-xs text-on-surface-variant">{t('kids')}:</span>
              <button
                type="button"
                onClick={() => setKidsCount(kids.length - 1)}
                aria-label="Decrease kids count"
                className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-sm font-bold text-primary tabular-nums px-1">{kids.length}</span>
              <button
                type="button"
                onClick={() => setKidsCount(kids.length + 1)}
                aria-label="Increase kids count"
                className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEditingKidsNames((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
            >
              <Pencil className="w-3 h-3" /> {t('editNames')}
            </button>
          </div>
        </div>

        {editingKidsNames && (
          <div className="p-4 rounded-xl bg-surface-low grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {state.familyMembers.map((m) => (
              <label key={m.id} className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">{relationLabel(m.relation)}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => updateFamilyMember({ ...m, name: e.target.value })}
                    className="flex-1 rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                  />
                  <label className="text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={m.sehatCard}
                      onChange={(e) => updateFamilyMember({ ...m, sehatCard: e.target.checked })}
                      className="accent-primary"
                    />
                    {isUr ? 'صحت' : 'Sehat'}
                  </label>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedMemberId('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
              selectedMemberId === 'all'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-lowest border-outline-variant text-on-surface'
            }`}
          >
            {t('allMembers')}
          </button>
          {state.familyMembers.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMemberId(m.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                selectedMemberId === m.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-lowest border-outline-variant text-on-surface'
              }`}
            >
              {m.name} · <span className="opacity-80">{relationLabel(m.relation)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Row 3: Sickness Episodes + Medical Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Episodes */}
        <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-bold text-lg text-on-surface">{t('illnessEpisodes')}</h2>
            <button
              type="button"
              onClick={() => {
                setEditingEp(null);
                setEpTitle('');
                setEpMemberId(state.familyMembers[0]?.id || '');
                setEpDate(todayIso());
                setEpOut('');
                setEpCov('0');
                setShowEpisodeForm((v) => !v);
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              + {t('newEpisode')}
            </button>
          </div>

          {showEpisodeForm && (
            <form onSubmit={handleSaveEpisode} className="p-4 rounded-xl bg-surface-low flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder={isUr ? 'مثلاً بچے کا بخار' : "e.g. Child's Dengue"}
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
                />
                <select
                  value={epMemberId}
                  onChange={(e) => setEpMemberId(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-2 text-sm"
                >
                  {state.familyMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={epDate}
                  onChange={(e) => setEpDate(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0"
                  placeholder={t('outOfPocket')}
                  value={epOut}
                  onChange={(e) => setEpOut(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0"
                  placeholder={t('covered')}
                  value={epCov}
                  onChange={(e) => setEpCov(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  value={epCovSrc}
                  onChange={(e) => setEpCovSrc(e.target.value as MedicalEpisode['coverageSource'])}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs"
                >
                  <option value="sehat_card">{isUr ? 'صحت سہولت کارڈ' : 'Sehat Sahulat Card'}</option>
                  <option value="insurance">{isUr ? 'پرائیویٹ انشورنس' : 'Private Insurance (EFU/Jubilee)'}</option>
                  <option value="none">{isUr ? 'بغیر کوریج' : 'No Coverage'}</option>
                </select>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowEpisodeForm(false)} className="text-xs px-3 py-1.5 rounded-full text-on-surface-variant">
                    {t('cancel')}
                  </button>
                  <button type="submit" className="text-xs px-4 py-1.5 rounded-full bg-primary text-on-primary font-semibold">
                    {editingEp ? t('update') : t('save')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {filteredEpisodes.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6 text-center">{t('noEpisodes')}</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredEpisodes.map((ep) => (
                <div key={ep.id} className="p-4 rounded-xl bg-surface-low flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-on-surface">
                      {ep.title} · {memberName(ep.memberId)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-headline font-bold text-sm text-on-surface tabular-nums" dir="ltr">
                        {formatPkr(ep.outOfPocketPkr)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditEpisode(ep)}
                        aria-label={`${t('edit')} ${ep.title}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span>
                      {ep.visits} {t('visits')} ·{' '}
                      {ep.coveredPkr > 0
                        ? `${ep.coverageSource === 'sehat_card' ? t('sehatCard') : (isUr ? 'انشورنس' : 'Insurance')} ${t('covered')} ${formatPkr(ep.coveredPkr)}`
                        : t('outOfPocket')}
                    </span>
                    <span className="text-primary font-medium tabular-nums" dir="ltr">{formatShortDate(ep.startDate)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Medical Bills */}
        <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-bold text-lg text-on-surface">{t('medicalBills')}</h2>
            <button
              type="button"
              onClick={() => {
                setEditingBill(null);
                setBillProvider('');
                setBillMemberId(state.familyMembers[0]?.id || '');
                setBillDate(todayIso());
                setBillTotal('');
                setBillCov('0');
                setShowBillForm((v) => !v);
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              + {t('logBill')}
            </button>
          </div>

          {showBillForm && (
            <form onSubmit={handleSaveBill} className="p-4 rounded-xl bg-surface-low flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder={isUr ? 'چغتائی / ایکسل / فارمیسی' : 'Chughtai / Excel / IDC / Pharmacy'}
                  value={billProvider}
                  onChange={(e) => setBillProvider(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
                />
                <select
                  value={billCat}
                  onChange={(e) => setBillCat(e.target.value as MedicalSubCategory)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-2 text-sm"
                >
                  <option value="lab">{isUr ? 'لیب ٹیسٹ (چغتائی / ایکسل / IDC)' : 'Lab Tests (Chughtai/Excel/IDC)'}</option>
                  <option value="doctor">{isUr ? 'ڈاکٹر فیس' : 'Doctor Consultation'}</option>
                  <option value="pharmacy">{isUr ? 'فارمیسی / ادویات' : 'Pharmacy (D. Watson/Fazal Din)'}</option>
                  <option value="hospital">{isUr ? 'ہسپتال / سرجری' : 'Hospital / Surgery'}</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0"
                  placeholder={t('gross')}
                  value={billTotal}
                  onChange={(e) => setBillTotal(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0"
                  placeholder={t('covered')}
                  value={billCov}
                  onChange={(e) => setBillCov(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  value={billMemberId}
                  onChange={(e) => setBillMemberId(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs"
                >
                  {state.familyMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowBillForm(false)} className="text-xs px-3 py-1.5 rounded-full text-on-surface-variant">
                    {t('cancel')}
                  </button>
                  <button type="submit" className="text-xs px-4 py-1.5 rounded-full bg-primary text-on-primary font-semibold">
                    {editingBill ? t('update') : t('save')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {filteredBills.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6 text-center">{t('noMedicalBills')}</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {filteredBills.map((b) => (
                <li key={b.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-on-surface truncate">
                      {b.provider} ({memberName(b.memberId)})
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      <span>{subCatLabel(b.subCategory)}</span> ·{' '}
                      {b.coveredPkr > 0 ? `${t('covered')} ${formatPkr(b.coveredPkr)} · ` : ''}
                      <span className="text-primary tabular-nums" dir="ltr">{formatShortDate(b.date)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-headline font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                      -{formatPkr(b.outOfPocketPkr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditBill(b)}
                      aria-label={`${t('edit')} ${b.provider}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
