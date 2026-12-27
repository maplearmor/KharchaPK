import React, { useMemo, useState } from 'react';
import {
  Wallet as WalletIcon,
  Smartphone,
  Repeat,
  Plus,
  ArrowLeftRight,
  CheckCircle2,
  Upload,
  Scale,
  AlertTriangle,
  Info,
  Receipt,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SAMPLE_BANK_SMS, parsePakistaniBankSms } from '../data/provinces';
import { formatPkr, todayIso } from '../utils/hijri';
import { formatPaisaAsPkr, pkrToPaisa } from '../utils/money';
import {
  detectDuplicateTransactions,
  reconcileWalletBalance,
} from '../services/duplicateDetector';
import { WalletType } from '../types/kharcha';
import type { PaymentRail } from '../types/domainV2';

interface WalletsSmsViewProps {
  onOpenTransfer: () => void;
}

export const WalletsSmsView: React.FC<WalletsSmsViewProps> = ({ onOpenTransfer }) => {
  const {
    state,
    t,
    addWallet,
    addTransaction,
    addRecurringBill,
    payRecurringBill,
    toggleRecurringAutoPay,
    updateDomainV2,
    notify,
  } = useStore();

  const isUr = state.settings.language === 'ur';
  const [smsText, setSmsText] = useState(SAMPLE_BANK_SMS[0].text);
  const [smsSender, setSmsSender] = useState(SAMPLE_BANK_SMS[0].sender);

  // Add wallet form
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<WalletType>('bank');
  const [wBal, setWBal] = useState('0');

  // Add recurring bill
  const [showAddBill, setShowAddBill] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bAmt, setBAmt] = useState('');
  const [bDay, setBDay] = useState('5');

  const parsed = useMemo(() => parsePakistaniBankSms(smsText, smsSender), [smsText, smsSender]);
  const currentMonth = todayIso().slice(0, 7);
  const totalBalance = state.wallets.reduce((s, w) => s + w.balancePkr, 0);

  // Payment reference logger state (Raast / IBFT / POS)
  const [refWalletId, setRefWalletId] = useState(state.wallets[0]?.id || '');
  const [refRail, setRefRail] = useState<PaymentRail>('raast_p2p');
  const [refCode, setRefCode] = useState('');
  const [refParty, setRefParty] = useState('');
  const [refDirection, setRefDirection] = useState<'in' | 'out'>('out');
  const [refAmount, setRefAmount] = useState('');
  const [refDate, setRefDate] = useState(todayIso());
  const [refDupWarning, setRefDupWarning] = useState<string | null>(null);

  // CSV statement importer state
  const [csvWalletId, setCsvWalletId] = useState(state.wallets[0]?.id || '');
  const [csvSummary, setCsvSummary] = useState<{ imported: number; skippedDuplicates: number; invalidRows: number } | null>(null);

  // Wallet reconciliation state
  const [recWalletId, setRecWalletId] = useState(state.wallets[0]?.id || '');
  const [recStatementBal, setRecStatementBal] = useState('');
  const [recDate, setRecDate] = useState(todayIso());
  const [recNotes, setRecNotes] = useState('');

  const paymentRefs = state.domainV2?.paymentReferences ?? [];
  const reconRecords = state.domainV2?.reconciliationRecords ?? [];
  const selectedRecWallet = state.wallets.find((w) => w.id === recWalletId) || state.wallets[0];
  const liveReconPreview = useMemo(() => {
    if (!selectedRecWallet || recStatementBal.trim() === '') return null;
    const stmt = Number(recStatementBal);
    if (!Number.isFinite(stmt)) return null;
    return reconcileWalletBalance(stmt, selectedRecWallet.balancePkr);
  }, [selectedRecWallet, recStatementBal]);

  const handleSavePaymentRef = (forceSave = false) => {
    const code = refCode.trim();
    const amt = Number(refAmount);
    const walletId = refWalletId || state.wallets[0]?.id || '';
    if (!code || !Number.isFinite(amt) || amt <= 0 || !walletId) {
      notify(isUr ? 'درست حوالہ نمبر، رقم اور والٹ منتخب کریں۔' : 'Enter a valid reference code, amount, and wallet.');
      return;
    }

    const dupMatches = detectDuplicateTransactions(
      {
        amountPkr: amt,
        date: refDate,
        merchant: refParty.trim() || code,
        walletId,
        type: refDirection === 'in' ? 'income' : 'expense',
        referenceCode: code,
      },
      state.transactions
    );

    if (!forceSave && dupMatches.length > 0) {
      setRefDupWarning(
        isUr
          ? `ممکنہ ڈبل اندراج ملا (${dupMatches[0].score}% مماثلت: ${dupMatches[0].reasons.join('، ')})۔ پھر بھی محفوظ کرنا ہے؟`
          : `Possible duplicate detected (${dupMatches[0].score}% match: ${dupMatches[0].reasons.join(', ')}). Confirm to save anyway.`
      );
      return;
    }

    const now = new Date().toISOString();
    const newId = `pref-${Date.now()}`;
    updateDomainV2(
      (domain) => ({
        ...domain,
        paymentReferences: [
          {
            id: newId,
            walletId,
            rail: refRail,
            referenceCode: code,
            senderOrReceiver: refParty.trim() || undefined,
            amountPaisa: pkrToPaisa(amt),
            direction: refDirection,
            valueDate: refDate,
            source: 'manual',
            matchedTransactionId: dupMatches[0]?.transactionId,
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          },
          ...domain.paymentReferences,
        ],
      }),
      {
        entityTable: 'paymentReferences',
        entityId: newId,
        action: 'create',
        summary: `Logged ${refRail.toUpperCase()} ref ${code} (${formatPkr(amt)})`,
      }
    );

    setRefCode('');
    setRefParty('');
    setRefAmount('');
    setRefDupWarning(null);
    notify(isUr ? 'ادائیگی کا حوالہ محفوظ ہو گیا۔' : 'Payment reference logged.');
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const targetWalletId = csvWalletId || state.wallets[0]?.id || '';
    if (!targetWalletId) {
      notify(isUr ? 'پہلے والٹ شامل کریں۔' : 'Add a wallet first.');
      e.target.value = '';
      return;
    }

    let imported = 0;
    let skippedDuplicates = 0;
    let invalidRows = 0;
    const existingSnapshot = [...state.transactions];
    const now = new Date().toISOString();
    const newRefs: NonNullable<typeof state.domainV2>['paymentReferences'] = [];

    for (let i = 0; i < lines.length; i++) {
      const row = lines[i];
      // Skip header row if present
      if (i === 0 && /date/i.test(row) && /amount/i.test(row)) continue;
      const cols = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3) {
        invalidRows++;
        continue;
      }
      const [rawDate, rawMerchant, rawAmount, rawType = 'expense', rawRef = ''] = cols;
      const amountPkr = Math.abs(Number(rawAmount.replace(/[^0-9.-]/g, '')));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || !Number.isFinite(amountPkr) || amountPkr <= 0) {
        invalidRows++;
        continue;
      }
      const isIncome = /in|credit|cr|deposit|salary/i.test(rawType) || Number(rawAmount) > 0 && /credit|cr/i.test(rawType);
      const txType = isIncome ? 'income' : 'expense';
      const merchant = rawMerchant || (isIncome ? 'Statement Credit' : 'Statement Debit');

      const dups = detectDuplicateTransactions(
        {
          amountPkr,
          date: rawDate,
          merchant,
          walletId: targetWalletId,
          type: txType,
          referenceCode: rawRef || undefined,
        },
        existingSnapshot,
        { maxDayWindow: 2, minScore: 70 }
      );

      if (dups.length > 0) {
        skippedDuplicates++;
        continue;
      }

      addTransaction({
        type: txType,
        amountPkr,
        merchant,
        category: txType === 'income' ? 'other' : 'other',
        walletId: targetWalletId,
        date: rawDate,
        source: 'manual',
        notes: rawRef ? `CSV Import · Ref: ${rawRef}` : 'CSV Bank Statement Import',
      });
      existingSnapshot.push({
        id: `csv-tmp-${i}`,
        type: txType,
        amountPkr,
        merchant,
        category: 'other',
        walletId: targetWalletId,
        date: rawDate,
        source: 'manual',
        notes: rawRef ? `CSV Import · Ref: ${rawRef}` : 'CSV Bank Statement Import',
      });

      if (rawRef) {
        newRefs.push({
          id: `pref-csv-${Date.now()}-${i}`,
          walletId: targetWalletId,
          rail: /raast/i.test(rawRef) ? 'raast_p2p' : 'ibft',
          referenceCode: rawRef,
          senderOrReceiver: merchant,
          amountPaisa: pkrToPaisa(amountPkr),
          direction: txType === 'income' ? 'in' : 'out',
          valueDate: rawDate,
          source: 'csv_statement',
          createdAt: now,
          updatedAt: now,
          syncStatus: 'local_only',
        });
      }
      imported++;
    }

    if (newRefs.length > 0) {
      updateDomainV2(
        (domain) => ({
          ...domain,
          paymentReferences: [...newRefs, ...domain.paymentReferences],
        }),
        {
          entityTable: 'paymentReferences',
          entityId: 'csv-batch',
          action: 'create',
          summary: `CSV statement import logged ${newRefs.length} reference(s)`,
        }
      );
    }

    setCsvSummary({ imported, skippedDuplicates, invalidRows });
    notify(
      isUr
        ? `CSV مکمل: ${imported} شامل، ${skippedDuplicates} ڈبل چھوڑے گئے۔`
        : `CSV done: ${imported} imported, ${skippedDuplicates} duplicate(s) skipped.`
    );
    e.target.value = '';
  };

  const handleSaveReconciliation = () => {
    if (!selectedRecWallet || !liveReconPreview) {
      notify(isUr ? 'اسٹیٹمنٹ بیلنس درج کریں۔' : 'Enter a valid statement balance.');
      return;
    }
    const now = new Date().toISOString();
    const recId = `rec-${Date.now()}`;
    const walletRefs = paymentRefs.filter((p) => p.walletId === selectedRecWallet.id);
    const matchedCount = walletRefs.filter((p) => Boolean(p.matchedTransactionId)).length;
    const unmatchedCount = walletRefs.length - matchedCount;
    const duplicateCount = walletRefs.filter((p) => Boolean(p.duplicateOfId)).length;

    updateDomainV2(
      (domain) => ({
        ...domain,
        reconciliationRecords: [
          {
            id: recId,
            walletId: selectedRecWallet.id,
            statementDate: recDate,
            statementBalancePaisa: liveReconPreview.statementBalancePaisa,
            ledgerBalancePaisa: liveReconPreview.ledgerBalancePaisa,
            differencePaisa: liveReconPreview.differencePaisa,
            matchedCount,
            unmatchedCount,
            duplicateCount,
            status: liveReconPreview.status,
            notes: recNotes.trim() || undefined,
            createdAt: now,
            updatedAt: now,
            syncStatus: 'local_only',
          },
          ...domain.reconciliationRecords,
        ],
      }),
      {
        entityTable: 'reconciliationRecords',
        entityId: recId,
        action: 'reconcile',
        summary: `Reconciled ${selectedRecWallet.name}: ${liveReconPreview.status} (diff ${formatPaisaAsPkr(liveReconPreview.differencePaisa, { showSign: true })})`,
      }
    );
    setRecStatementBal('');
    setRecNotes('');
    notify(
      liveReconPreview.status === 'balanced'
        ? isUr
          ? 'والٹ بیلنس برابر ہے۔'
          : 'Wallet reconciled — balanced!'
        : isUr
          ? 'فرق ریکارڈ کر لیا گیا ہے۔'
          : 'Reconciliation discrepancy logged.'
    );
  };

  const walletTypeLabel = (tp: WalletType) => {
    if (!isUr) return tp.replace('_', ' ');
    if (tp === 'bank') return 'بینک اکاؤنٹ';
    if (tp === 'mobile_wallet') return 'موبائل والٹ';
    if (tp === 'digital_bank') return 'ڈیجیٹل بینک';
    return 'کیش';
  };

  const handleImportSms = () => {
    if (!parsed) {
      notify(
        isUr
          ? 'SMS میں رقم نہیں ملی۔'
          : 'Could not parse amount from SMS text.'
      );
      return;
    }
    const matchedWallet =
      state.wallets.find((w) => w.name.toLowerCase().includes(parsed.bank.toLowerCase().split(' ')[0])) ||
      state.wallets[0];
    addTransaction({
      type: parsed.type,
      amountPkr: parsed.amountPkr,
      merchant: parsed.merchant,
      category: parsed.category,
      walletId: matchedWallet?.id || '',
      date: todayIso(),
      source: 'sms',
      notes: `Parsed from ${parsed.rawSender || parsed.bank}`,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Multi-Wallet Ledger */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-on-surface-variant">
              {t('combinedBalance')} {state.wallets.length} {t('walletsLabel')}
            </span>
            <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
              {formatPkr(totalBalance)}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenTransfer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> {t('transferNotExpBtn')}
            </button>
            <button
              type="button"
              onClick={() => setShowAddWallet((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> {t('addWallet')}
            </button>
          </div>
        </div>

        {showAddWallet && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!wName.trim()) return;
              addWallet({
                name: wName.trim(),
                type: wType,
                balancePkr: Math.max(0, Number(wBal) || 0),
                isAsset: true,
              });
              setWName('');
              setWBal('0');
              setShowAddWallet(false);
            }}
            className="p-4 rounded-xl bg-surface-low grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <input
              type="text"
              required
              placeholder={isUr ? 'مثلاً NayaPay، UBL' : 'e.g. NayaPay, UBL'}
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
            />
            <select
              value={wType}
              onChange={(e) => setWType(e.target.value as WalletType)}
              className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-sm"
            >
              <option value="bank">{isUr ? 'بینک اکاؤنٹ' : 'Bank Account'}</option>
              <option value="mobile_wallet">{isUr ? 'موبائل والٹ (JazzCash/EasyPaisa)' : 'Mobile Wallet (JazzCash/EasyPaisa)'}</option>
              <option value="digital_bank">{isUr ? 'ڈیجیٹل بینک (SadaPay/NayaPay)' : 'Digital Bank (SadaPay/NayaPay)'}</option>
              <option value="cash">{isUr ? 'کیش / نقد رقم' : 'Cash in Hand'}</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder={isUr ? 'بیلنس PKR' : 'Balance PKR'}
              value={wBal}
              onChange={(e) => setWBal(e.target.value)}
              className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
              dir="ltr"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
              {t('save')}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.wallets.map((w) => (
            <div key={w.id} className="p-4 rounded-xl bg-surface-low flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-surface-lowest border border-outline-variant flex items-center justify-center shrink-0">
                  <WalletIcon className="w-4 h-4 text-primary" />
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-on-surface truncate">{w.name}</div>
                  <div className="text-xs text-on-surface-variant capitalize">
                    {walletTypeLabel(w.type)}
                    {w.accountHint ? ` · ${w.accountHint}` : ''}
                  </div>
                </div>
              </div>
              <span className="font-headline font-bold text-sm text-on-surface tabular-nums shrink-0" dir="ltr">
                {formatPkr(w.balancePkr)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Live Pakistani Bank SMS Parser */}
        <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-primary shrink-0" />
            <div>
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('bankSmsParser')}</h2>
              <p className="text-xs text-on-surface-variant">{t('bankSmsSub')}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_BANK_SMS.map((sample) => (
              <button
                key={sample.sender}
                type="button"
                onClick={() => {
                  setSmsSender(sample.sender);
                  setSmsText(sample.text);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  smsSender === sample.sender
                    ? 'bg-secondary-container border-primary text-on-secondary-container'
                    : 'bg-surface-low border-outline-variant text-on-surface'
                }`}
              >
                {sample.sender}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            dir="ltr"
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            className="w-full rounded-xl bg-surface-low border border-outline-variant p-3 text-xs font-mono text-on-surface focus:border-primary focus:outline-none"
          />

          {parsed ? (
            <div className="p-4 rounded-xl bg-surface-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-1 text-xs">
                <div className="font-semibold text-sm text-on-surface">
                  {parsed.bank} · {parsed.merchant}
                </div>
                <div className="text-on-surface-variant tabular-nums">
                  {isUr ? 'قسم' : 'Type'}: <span className="font-medium text-on-surface">{t(parsed.type)}</span> ·{' '}
                  {t('categoryLabel')}: <span className="capitalize font-medium text-on-surface">{parsed.category}</span>
                  {parsed.balanceHint ? ` · ${isUr ? 'بیلنس' : 'Bal'}: ${formatPkr(parsed.balanceHint)}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-headline font-bold text-base tabular-nums ${
                    parsed.type === 'income' ? 'text-primary' : 'text-on-surface'
                  }`}
                  dir="ltr"
                >
                  {parsed.type === 'income' ? '+' : '-'}
                  {formatPkr(parsed.amountPkr)}
                </span>
                <button
                  type="button"
                  onClick={handleImportSms}
                  className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
                >
                  {t('importToLedger')}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs">
              {isUr
                ? 'کوئی PKR / Rs رقم نہیں ملی۔ پاکستانی بینک یا والٹ الرٹ درج کریں۔'
                : 'No PKR/Rs amount matched. Try pasting a standard Pakistani bank debit/credit alert.'}
            </div>
          )}
        </section>

        {/* Recurring Bills Manager */}
        <section className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-primary" />
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('recurringBills')}</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddBill((s) => !s)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              + {t('addBill')}
            </button>
          </div>

          {showAddBill && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bTitle.trim()) return;
                const amt = Math.max(0, Number(bAmt) || 0);
                if (amt <= 0) return;
                addRecurringBill({
                  title: bTitle.trim(),
                  category: 'other',
                  amountPkr: amt,
                  dueDayOfMonth: Math.min(28, Math.max(1, Number(bDay) || 5)),
                  walletId: state.wallets[0]?.id || '',
                  autoPay: false,
                });
                setBTitle('');
                setBAmt('');
                setShowAddBill(false);
              }}
              className="p-3.5 rounded-xl bg-surface-low flex flex-col gap-2"
            >
              <input
                type="text"
                required
                placeholder={isUr ? 'مثلاً اسکول فیس / کار لیز' : 'e.g. School Fees / Car Lease'}
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="PKR"
                  value={bAmt}
                  onChange={(e) => setBAmt(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="1"
                  max="28"
                  placeholder={isUr ? 'تاریخ' : 'Day'}
                  value={bDay}
                  onChange={(e) => setBDay(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums"
                  dir="ltr"
                />
                <button type="submit" className="rounded-lg bg-primary text-on-primary text-xs font-semibold">
                  {t('save')}
                </button>
              </div>
            </form>
          )}

          {state.recurringBills.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6 text-center">{t('noRecurringBills')}</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {state.recurringBills.map((b) => {
                const paid = b.lastPaidMonth === currentMonth;
                return (
                  <li key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-on-surface truncate">{b.title}</div>
                      <div className="text-xs text-on-surface-variant">
                        {t('dueDay')} {b.dueDayOfMonth} ·{' '}
                        <button
                          type="button"
                          onClick={() => toggleRecurringAutoPay(b.id)}
                          className="underline hover:text-primary"
                        >
                          {b.autoPay ? t('autoPayOn') : t('manual')}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-headline font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                        {formatPkr(b.amountPkr)}
                      </span>
                      {paid ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t('paid')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => payRecurringBill(b.id)}
                          className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                        >
                          {t('pay')}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Module F: Raast References, CSV Statement Import & Reconciliation */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Scale className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <h2 className="font-headline font-bold text-lg text-on-surface">
                {isUr
                  ? 'راست حوالہ جات، CSV اسٹیٹمنٹ اور بیلنس مطابقت'
                  : 'Raast References, CSV Import & Wallet Reconciliation'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {isUr
                  ? 'Raast P2P/P2M حوالہ محفوظ کریں، بینک CSV درآمد کریں (ڈبل اندراج کی روک تھام کے ساتھ)، اور بیلنس ملائیں۔'
                  : 'Track Raast P2P/P2M references, import CSV bank statements with duplicate protection, and reconcile wallet balances.'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-low text-xs text-on-surface-variant flex items-start gap-2.5">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>
            {isUr
              ? 'نوٹ: براہِ راست Raast ادائیگی اور خودکار SMS رسائی (Google Play READ_SMS پالیسی) صرف مجاز بینکنگ API / اجازت کے ساتھ فعال ہوتی ہے۔ فی الحال محفوظ SMS پیسٹ، حوالہ اندراج اور CSV درآمد کا طریقہ دستیاب ہے۔'
              : 'Direct Raast payment initiation and automated Google Play READ_SMS access require authorized partner APIs/permissions and are not enabled. Use manual SMS paste, reference logging, and CSV statement import.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 1. Raast / IBFT Reference Logger */}
          <div className="lg:col-span-6 p-4 rounded-xl bg-surface-low flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm text-on-surface">
                {isUr ? 'ادائیگی کا حوالہ (Raast / IBFT)' : 'Log Payment Reference'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={refRail}
                onChange={(e) => setRefRail(e.target.value as PaymentRail)}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
              >
                <option value="raast_p2p">Raast P2P</option>
                <option value="raast_p2m">Raast P2M</option>
                <option value="ibft">IBFT</option>
                <option value="pos">POS Card</option>
                <option value="wallet_transfer">Wallet Transfer</option>
                <option value="cash">Cash</option>
              </select>
              <select
                value={refWalletId || state.wallets[0]?.id || ''}
                onChange={(e) => setRefWalletId(e.target.value)}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                dir="ltr"
                value={refCode}
                onChange={(e) => {
                  setRefCode(e.target.value);
                  setRefDupWarning(null);
                }}
                placeholder={isUr ? 'حوالہ / STAN کوڈ' : 'Raast / IBFT Ref Code'}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface"
              />
              <input
                type="text"
                value={refParty}
                onChange={(e) => setRefParty(e.target.value)}
                placeholder={isUr ? 'بھیجنے والا / دکاندار' : 'Sender / Merchant'}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface"
              />
              <select
                value={refDirection}
                onChange={(e) => setRefDirection(e.target.value as 'in' | 'out')}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
              >
                <option value="out">{isUr ? 'ادائیگی (Out)' : 'Outgoing (Debit)'}</option>
                <option value="in">{isUr ? 'وصولی (In)' : 'Incoming (Credit)'}</option>
              </select>
              <input
                type="number"
                min="1"
                dir="ltr"
                value={refAmount}
                onChange={(e) => {
                  setRefAmount(e.target.value);
                  setRefDupWarning(null);
                }}
                placeholder={isUr ? 'رقم (PKR)' : 'Amount (PKR)'}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-xs tabular-nums text-on-surface"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="date"
                dir="ltr"
                value={refDate}
                onChange={(e) => setRefDate(e.target.value)}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-xs text-on-surface"
              />
              <button
                type="button"
                onClick={() => handleSavePaymentRef(false)}
                className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
              >
                {isUr ? 'حوالہ محفوظ کریں' : 'Save Reference'}
              </button>
            </div>

            {refDupWarning && (
              <div className="p-3 rounded-lg bg-tertiary-container text-on-tertiary-container text-xs flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{refDupWarning}</span>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setRefDupWarning(null)}
                    className="px-3 py-1 rounded-full bg-surface-lowest text-on-surface font-semibold"
                  >
                    {isUr ? 'منسوخ' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePaymentRef(true)}
                    className="px-3 py-1 rounded-full bg-primary text-on-primary font-semibold"
                  >
                    {isUr ? 'پھر بھی محفوظ کریں' : 'Save Anyway'}
                  </button>
                </div>
              </div>
            )}

            {paymentRefs.length > 0 && (
              <ul className="divide-y divide-outline-variant pt-1 max-h-40 overflow-y-auto">
                {paymentRefs.slice(0, 6).map((pr) => (
                  <li key={pr.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-on-surface" dir="ltr">
                        {pr.referenceCode}
                      </span>{' '}
                      <span className="text-on-surface-variant uppercase">{pr.rail.replace('_', ' ')}</span>
                      {pr.senderOrReceiver ? ` · ${pr.senderOrReceiver}` : ''}
                    </div>
                    <span className="font-headline font-semibold tabular-nums shrink-0" dir="ltr">
                      {pr.direction === 'in' ? '+' : '-'}
                      {formatPaisaAsPkr(pr.amountPaisa)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 2. CSV Statement Importer & Balance Reconciliation */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* CSV Import Box */}
            <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm text-on-surface">
                  {isUr ? 'بینک اسٹیٹمنٹ CSV درآمد' : 'CSV Statement Import'}
                </h3>
              </div>
              <p className="text-[11px] text-on-surface-variant font-mono" dir="ltr">
                Format: date,merchant,amount,type,ref
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={csvWalletId || state.wallets[0]?.id || ''}
                  onChange={(e) => setCsvWalletId(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold cursor-pointer hover:opacity-90">
                  <Upload className="w-3.5 h-3.5" />
                  {isUr ? 'CSV فائل منتخب کریں' : 'Upload CSV File'}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFile}
                    className="hidden"
                  />
                </label>
              </div>
              {csvSummary && (
                <div className="p-2.5 rounded-lg bg-surface-lowest text-xs text-on-surface flex flex-wrap gap-3 tabular-nums">
                  <span className="text-primary font-semibold">
                    {isUr ? 'درآمد' : 'Imported'}: {csvSummary.imported}
                  </span>
                  <span className="text-on-surface-variant">
                    {isUr ? 'ڈبل چھوڑے گئے' : 'Duplicates Skipped'}: {csvSummary.skippedDuplicates}
                  </span>
                  {csvSummary.invalidRows > 0 && (
                    <span className="text-error">
                      {isUr ? 'ناقص قطاریں' : 'Invalid Rows'}: {csvSummary.invalidRows}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Balance Reconciliation Box */}
            <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm text-on-surface">
                  {isUr ? 'والٹ بیلنس کی مطابقت (Reconciliation)' : 'Wallet Balance Reconciliation'}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={recWalletId || state.wallets[0]?.id || ''}
                  onChange={(e) => setRecWalletId(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  dir="ltr"
                  value={recStatementBal}
                  onChange={(e) => setRecStatementBal(e.target.value)}
                  placeholder={isUr ? 'اسٹیٹمنٹ بیلنس' : 'Statement Bal (PKR)'}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-xs tabular-nums text-on-surface"
                />
                <input
                  type="date"
                  dir="ltr"
                  value={recDate}
                  onChange={(e) => setRecDate(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                />
              </div>

              {selectedRecWallet && liveReconPreview && (
                <div
                  className={`p-2.5 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums ${
                    liveReconPreview.status === 'balanced'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-tertiary-container text-on-tertiary-container'
                  }`}
                >
                  <span>
                    {isUr ? 'لیجر بیلنس' : 'Ledger'}:{' '}
                    <strong dir="ltr">{formatPaisaAsPkr(liveReconPreview.ledgerBalancePaisa)}</strong>
                  </span>
                  <span>
                    {isUr ? 'فرق' : 'Difference'}:{' '}
                    <strong dir="ltr">
                      {formatPaisaAsPkr(liveReconPreview.differencePaisa, { showSign: true })}
                    </strong>
                  </span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                  placeholder={isUr ? 'اختیاری نوٹ' : 'Optional note'}
                  className="flex-1 rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-xs text-on-surface"
                />
                <button
                  type="button"
                  onClick={handleSaveReconciliation}
                  className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 shrink-0"
                >
                  {isUr ? 'مطابقت محفوظ کریں' : 'Save Check'}
                </button>
              </div>

              {reconRecords.length > 0 && (
                <ul className="divide-y divide-outline-variant pt-1 max-h-32 overflow-y-auto">
                  {reconRecords.slice(0, 4).map((rr) => {
                    const wName = state.wallets.find((w) => w.id === rr.walletId)?.name || 'Wallet';
                    return (
                      <li key={rr.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate">
                          {wName} · <span dir="ltr">{rr.statementDate}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                            rr.status === 'balanced'
                              ? 'bg-secondary-container text-on-secondary-container'
                              : 'bg-error-container text-on-error-container'
                          }`}
                          dir="ltr"
                        >
                          {rr.status === 'balanced'
                            ? isUr
                              ? 'برابر'
                              : 'Balanced'
                            : formatPaisaAsPkr(rr.differencePaisa, { showSign: true })}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
