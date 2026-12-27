import React, { useMemo, useState } from 'react';
import { GraduationCap, Plus, CheckCircle2, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { computeEducationSummary } from '../services/phase3Analytics';
import { formatPaisaAsPkr, paisaToPkr, pkrToPaisa } from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type { EducationRecord, SchoolFee, SchoolFeeType } from '../types/domainV2';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const EducationView: React.FC = () => {
  const { state, updateDomainV2, addTransaction, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();
  const currentYear = today.slice(0, 4);
  const currentMonth = today.slice(0, 7);

  const students = useMemo(
    () => state.familyMembers.filter((m) => m.relation === 'child'),
    [state.familyMembers]
  );
  const allCandidates = students.length > 0 ? students : state.familyMembers;

  // School record form
  const [eduMemberId, setEduMemberId] = useState(allCandidates[0]?.id || '');
  const [schoolName, setSchoolName] = useState('');
  const [grade, setGrade] = useState('');
  const [tuition, setTuition] = useState('');
  const [transport, setTransport] = useState('0');
  const [academy, setAcademy] = useState('0');
  const [dueDay, setDueDay] = useState('5');

  // Fee form
  const [feeEduId, setFeeEduId] = useState(domain.educationRecords[0]?.id || '');
  const [feeType, setFeeType] = useState<SchoolFeeType>('tuition');
  const [feeAmt, setFeeAmt] = useState('');
  const [feeDue, setFeeDue] = useState(today);
  const [feeNotes, setFeeNotes] = useState('');

  const activeRecords = useMemo(
    () => domain.educationRecords.filter((r) => !r.archivedAt),
    [domain.educationRecords]
  );
  const activeFees = useMemo(
    () =>
      domain.schoolFees
        .filter((f) => !f.archivedAt)
        .sort((a, b) => b.dueDate.localeCompare(a.dueDate)),
    [domain.schoolFees]
  );

  const summary = useMemo(
    () => computeEducationSummary(activeFees, currentYear, state.settings.monthlyIncomePkr),
    [activeFees, currentYear, state.settings.monthlyIncomePkr]
  );

  const maxStudentBilled = Math.max(10000, ...summary.byStudent.map((s) => s.billedPaisa));

  const handleAddSchool = (e: React.FormEvent) => {
    e.preventDefault();
    const memberId = eduMemberId || allCandidates[0]?.id;
    if (!memberId || !schoolName.trim()) return;
    const now = new Date().toISOString();
    const rec: EducationRecord = {
      id: makeId('edu'),
      studentMemberId: memberId,
      schoolName: schoolName.trim(),
      gradeOrClass: grade.trim() || undefined,
      monthlyTuitionPaisa: pkrToPaisa(Number(tuition) || 0),
      transportFeePaisa: Number(transport) > 0 ? pkrToPaisa(Number(transport)) : undefined,
      academyFeePaisa: Number(academy) > 0 ? pkrToPaisa(Number(academy)) : undefined,
      dueDayOfMonth: Math.max(1, Math.min(28, Number(dueDay) || 5)),
      active: true,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, educationRecords: [rec, ...prev.educationRecords] }),
      { entityTable: 'education_records', entityId: rec.id, action: 'create', summary: `Added school profile ${rec.schoolName}` }
    );
    setFeeEduId(rec.id);
    setSchoolName('');
    setGrade('');
    setTuition('');
    notify(isUr ? 'اسکول پروفائل محفوظ ہو گئی۔' : `Added school profile "${rec.schoolName}".`);
  };

  const handleGenerateMonthlyFees = () => {
    const now = new Date().toISOString();
    const existingKeys = new Set(
      activeFees.map((f) => `${f.educationRecordId}-${f.feeType}-${f.billingMonth}`)
    );
    const created: SchoolFee[] = [];
    for (const r of activeRecords) {
      if (!r.active) continue;
      const dueDate = `${currentMonth}-${String(r.dueDayOfMonth).padStart(2, '0')}`;
      const pairs: Array<{ type: SchoolFeeType; amountPaisa: number }> = [
        { type: 'tuition', amountPaisa: r.monthlyTuitionPaisa },
        { type: 'transport', amountPaisa: r.transportFeePaisa || 0 },
        { type: 'academy', amountPaisa: r.academyFeePaisa || 0 },
      ];
      for (const p of pairs) {
        if (p.amountPaisa <= 0) continue;
        const key = `${r.id}-${p.type}-${currentMonth}`;
        if (existingKeys.has(key)) continue;
        created.push({
          id: makeId('sfee'),
          educationRecordId: r.id,
          studentMemberId: r.studentMemberId,
          feeType: p.type,
          billingMonth: currentMonth,
          amountPaisa: p.amountPaisa,
          paidPaisa: 0,
          dueDate,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          syncStatus: 'local_only',
        });
      }
    }
    if (created.length === 0) {
      notify(isUr ? 'اس ماہ کی تمام فیسیں پہلے سے تیار ہیں۔' : `All recurring fees for ${currentMonth} already exist.`);
      return;
    }
    updateDomainV2(
      (prev) => ({ ...prev, schoolFees: [...created, ...prev.schoolFees] }),
      { entityTable: 'school_fees', entityId: currentMonth, action: 'create', summary: `Generated ${created.length} recurring fees for ${currentMonth}` }
    );
    notify(isUr ? `${created.length} ماہانہ فیسیں تیار ہو گئیں۔` : `Generated ${created.length} fee entry(ies) for ${currentMonth}.`);
  };

  const handleAddFee = (e: React.FormEvent) => {
    e.preventDefault();
    const recId = feeEduId || activeRecords[0]?.id;
    const rec = activeRecords.find((r) => r.id === recId);
    const amt = Number(feeAmt) || 0;
    if (!rec || amt <= 0) return;
    const now = new Date().toISOString();
    const fee: SchoolFee = {
      id: makeId('sfee'),
      educationRecordId: rec.id,
      studentMemberId: rec.studentMemberId,
      feeType,
      billingMonth: feeDue.slice(0, 7),
      amountPaisa: pkrToPaisa(amt),
      paidPaisa: 0,
      dueDate: feeDue,
      status: 'pending',
      notes: feeNotes.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2((prev) => ({ ...prev, schoolFees: [fee, ...prev.schoolFees] }));
    setFeeAmt('');
    setFeeNotes('');
    notify(isUr ? 'فیس کا اندراج محفوظ ہو گیا۔' : 'School fee entry added.');
  };

  const handleRecordPayment = (fee: SchoolFee, payRatio: number) => {
    const remaining = Math.max(0, fee.amountPaisa - fee.paidPaisa);
    const payPaisa = payRatio >= 1 ? remaining : Math.round(remaining * payRatio);
    if (payPaisa <= 0) return;
    const newPaid = Math.min(fee.amountPaisa, fee.paidPaisa + payPaisa);
    const status: SchoolFee['status'] = newPaid >= fee.amountPaisa ? 'paid' : 'partial';
    const studentName = state.familyMembers.find((m) => m.id === fee.studentMemberId)?.name || 'Student';
    const walletId = state.wallets[0]?.id || '';
    if (walletId) {
      addTransaction({
        type: 'expense',
        amountPkr: Math.round(paisaToPkr(payPaisa)),
        merchant: `${studentName} — ${fee.feeType.replace('_', ' ')}`,
        category: 'education',
        walletId,
        memberId: fee.studentMemberId,
        date: today,
        source: 'manual',
      });
    }
    const now = new Date().toISOString();
    updateDomainV2((prev) => ({
      ...prev,
      schoolFees: prev.schoolFees.map((f) =>
        f.id === fee.id ? { ...f, paidPaisa: newPaid, status, paidDate: today, updatedAt: now } : f
      ),
    }));
    notify(isUr ? 'فیس کی ادائیگی کھاتے میں درج ہو گئی۔' : `Recorded ${formatPaisaAsPkr(payPaisa)} fee payment.`);
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-headline font-bold text-xl text-on-surface">
                {isUr ? 'تعلیم اور بچوں کی فیس مینیجر' : "Education & Children's Expenses"}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {isUr
                  ? 'خاندان کے افراد سے منسلک اسکول فیس، کتابیں، یونیفارم، ٹرانسپورٹ اور اکیڈمی اخراجات۔'
                  : 'Connected to your family members — track tuition, admission, exams, books, uniforms & transport.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleGenerateMonthlyFees}
            disabled={activeRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {isUr ? `${currentMonth} کی فیسیں بنائیں` : `Generate ${currentMonth} Fees`}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{currentYear} {isUr ? 'کل فیس' : 'Annual Billed'}</div>
            <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">{formatPaisaAsPkr(summary.totalBilledPaisa)}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'ادا شدہ' : 'Paid'}</div>
            <div className="font-headline font-bold text-base text-primary tabular-nums mt-0.5" dir="ltr">{formatPaisaAsPkr(summary.totalPaidPaisa)}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'بقایا فیس' : 'Outstanding'}</div>
            <div className={`font-headline font-bold text-base tabular-nums mt-0.5 ${summary.totalOutstandingPaisa > 0 ? 'text-error' : 'text-primary'}`} dir="ltr">
              {formatPaisaAsPkr(summary.totalOutstandingPaisa)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-xs text-on-surface-variant">{isUr ? 'آمدنی کا فیصد' : '% of Household Income'}</div>
            <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
              {summary.pctOfAnnualIncome}%
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <form onSubmit={handleAddSchool} className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-primary" /> {isUr ? 'اسکول پروفائل شامل کریں' : 'Add Student School Profile'}
            </h3>
            <select value={eduMemberId} onChange={(e) => setEduMemberId(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
              {allCandidates.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.relation})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder={isUr ? 'اسکول کا نام' : 'School name'} value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
              <input placeholder={isUr ? 'جماعت' : 'Grade / Class'} value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min="0" required dir="ltr" placeholder="Tuition PKR" value={tuition} onChange={(e) => setTuition(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs tabular-nums" />
              <input type="number" min="0" dir="ltr" placeholder="Transport" value={transport} onChange={(e) => setTransport(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs tabular-nums" />
              <input type="number" min="0" dir="ltr" placeholder="Academy" value={academy} onChange={(e) => setAcademy(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs tabular-nums" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-on-surface-variant inline-flex items-center gap-2">
                {isUr ? 'آخری تاریخ دن:' : 'Due Day:'}
                <input type="number" min={1} max={28} dir="ltr" value={dueDay} onChange={(e) => setDueDay(e.target.value)} className="w-16 rounded-lg bg-surface-low border border-outline-variant px-2 py-1 text-xs tabular-nums" />
              </label>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">{isUr ? 'محفوظ کریں' : 'Save School'}</button>
            </div>
          </form>

          {activeRecords.length > 0 && (
            <form onSubmit={handleAddFee} className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-headline font-bold text-sm text-on-surface">{isUr ? 'اضافی فیس / کتابیں / یونیفارم' : 'Add One-Time Fee'}</h3>
              <select value={feeEduId || activeRecords[0]?.id || ''} onChange={(e) => setFeeEduId(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm">
                {activeRecords.map((r) => {
                  const st = state.familyMembers.find((m) => m.id === r.studentMemberId);
                  return <option key={r.id} value={r.id}>{st?.name || 'Student'} — {r.schoolName}</option>;
                })}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={feeType} onChange={(e) => setFeeType(e.target.value as SchoolFeeType)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs">
                  <option value="tuition">Tuition</option>
                  <option value="admission">Admission Fee</option>
                  <option value="examination">Exam Fee</option>
                  <option value="books_stationery">Books & Stationery</option>
                  <option value="uniform">Uniform</option>
                  <option value="transport">Transport</option>
                  <option value="academy">Academy</option>
                </select>
                <input type="number" min="1" required dir="ltr" placeholder="Amount PKR" value={feeAmt} onChange={(e) => setFeeAmt(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" dir="ltr" value={feeDue} onChange={(e) => setFeeDue(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs" />
                <input placeholder="Note" value={feeNotes} onChange={(e) => setFeeNotes(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs" />
              </div>
              <button type="submit" className="py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-semibold">{isUr ? 'فیس شامل کریں' : 'Add Fee Entry'}</button>
            </form>
          )}
        </div>

        <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          {summary.byStudent.length > 0 && (
            <div className="flex flex-col gap-2 pb-3 border-b border-outline-variant">
              <div className="text-xs font-semibold text-on-surface-variant">{currentYear} {isUr ? 'طالب علم کے لحاظ سے خرچ' : 'Annual Cost by Child'}</div>
              {summary.byStudent.map((s) => {
                const name = state.familyMembers.find((m) => m.id === s.studentMemberId)?.name || 'Student';
                const pct = Math.max(4, Math.round((s.billedPaisa / maxStudentBilled) * 100));
                return (
                  <div key={s.studentMemberId} className="flex flex-col gap-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-on-surface">{name}</span>
                      <span className="tabular-nums text-primary font-semibold" dir="ltr">{formatPaisaAsPkr(s.billedPaisa)}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'فیس لیجر' : 'Fee Ledger'} ({activeFees.length})</h3>
          {activeFees.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6 text-center">{isUr ? 'ابھی کوئی اسکول فیس درج نہیں ہے۔' : 'No school fees recorded yet.'}</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {activeFees.map((f) => {
                const stName = state.familyMembers.find((m) => m.id === f.studentMemberId)?.name || 'Student';
                const remaining = Math.max(0, f.amountPaisa - f.paidPaisa);
                return (
                  <li key={f.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-sm text-on-surface capitalize">
                        {stName} · {f.feeType.replace('_', ' ')}
                      </div>
                      <div className="text-on-surface-variant tabular-nums">
                        Due {formatShortDate(f.dueDate)} · Paid {formatPaisaAsPkr(f.paidPaisa)} / {formatPaisaAsPkr(f.amountPaisa)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {f.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {isUr ? 'ادا شدہ' : 'Paid'}
                        </span>
                      ) : (
                        <>
                          <button type="button" onClick={() => handleRecordPayment(f, 0.5)} className="px-2 py-1 rounded-full bg-surface-low text-[11px] font-semibold">
                            50%
                          </button>
                          <button type="button" onClick={() => handleRecordPayment(f, 1)} className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                            {isUr ? 'مکمل ادا' : `Pay ${formatPaisaAsPkr(remaining)}`}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
