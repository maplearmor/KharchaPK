import React, { useEffect, useState } from 'react';
import { X, ScanLine, Trash2, HeartPulse, Fuel, Handshake } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ExpenseCategory, Transaction, TransactionType } from '../types/kharcha';
import { OGRA_RATES, PROVINCIAL_MATRIX } from '../data/provinces';
import { formatHijriShort, todayIso } from '../utils/hijri';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTx?: Transaction | null;
  initialType?: TransactionType;
  initialCategory?: ExpenseCategory;
}

const CATEGORIES: { key: ExpenseCategory; i18nKey: string }[] = [
  { key: 'kiryana', i18nKey: 'catKiryana' },
  { key: 'utilities', i18nKey: 'catUtilities' },
  { key: 'transport', i18nKey: 'catTransport' },
  { key: 'telecom', i18nKey: 'catTelecom' },
  { key: 'medical', i18nKey: 'catMedical' },
  { key: 'fuel', i18nKey: 'catFuel' },
  { key: 'sadaqah', i18nKey: 'catSadaqah' },
  { key: 'committee', i18nKey: 'catCommittee' },
  { key: 'education', i18nKey: 'catEducation' },
  { key: 'rent', i18nKey: 'catRent' },
  { key: 'dining', i18nKey: 'catDining' },
  { key: 'other', i18nKey: 'catOther' },
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  editingTx,
  initialType = 'expense',
  initialCategory = 'kiryana',
}) => {
  const { state, t, addTransaction, updateTransaction, deleteTransaction, addFuelLog, addUdhaarEntry, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const prov = PROVINCIAL_MATRIX[state.settings.provinceCode];

  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState<string>('');
  const [merchant, setMerchant] = useState<string>('');
  const [category, setCategory] = useState<ExpenseCategory>(initialCategory);
  const [walletId, setWalletId] = useState<string>(state.wallets[0]?.id || '');
  const [targetWalletId, setTargetWalletId] = useState<string>(state.wallets[1]?.id || state.wallets[0]?.id || '');
  const [date, setDate] = useState<string>(todayIso());
  const [notes, setNotes] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState(false);

  // Medical fields
  const [memberId, setMemberId] = useState<string>(state.familyMembers[0]?.id || '');
  const [sehatCovered, setSehatCovered] = useState<string>('0');
  const [episodeId, setEpisodeId] = useState<string>(state.medicalEpisodes[0]?.id || '');

  // Fuel fields
  const [vehicleId, setVehicleId] = useState<string>(state.vehicles[0]?.id || '');
  const [liters, setLiters] = useState<string>('10');
  const [pricePerLiter, setPricePerLiter] = useState<string>(String(OGRA_RATES.petrolPkr));
  const [odometer, setOdometer] = useState<string>(String((state.vehicles[0]?.currentOdometerKm || 0) + 150));

  // Udhaar fields
  const [udhaarPerson, setUdhaarPerson] = useState<string>('');
  const [udhaarPhone, setUdhaarPhone] = useState<string>('');
  const [udhaarDue, setUdhaarDue] = useState<string>(todayIso());

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setTxType(editingTx.type);
      setAmount(String(editingTx.amountPkr));
      setMerchant(editingTx.merchant);
      setCategory(editingTx.category);
      setWalletId(editingTx.walletId);
      setTargetWalletId(editingTx.targetWalletId || state.wallets[1]?.id || state.wallets[0]?.id || '');
      setDate(editingTx.date);
      setNotes(editingTx.notes || '');
      setIsRecurring(Boolean(editingTx.isRecurring));
      setMemberId(editingTx.memberId || state.familyMembers[0]?.id || '');
      setSehatCovered(String(editingTx.sehatCoveredPkr || 0));
      setEpisodeId(editingTx.episodeId || '');
      setVehicleId(editingTx.vehicleId || state.vehicles[0]?.id || '');
      setUdhaarPerson(editingTx.udhaarPerson || '');
      setUdhaarDue(editingTx.udhaarDueDate || todayIso());
    } else {
      setTxType(initialType);
      setAmount('');
      setMerchant('');
      setCategory(initialCategory);
      setWalletId(state.wallets[0]?.id || '');
      setTargetWalletId(state.wallets[1]?.id || state.wallets[0]?.id || '');
      setDate(todayIso());
      setNotes('');
      setIsRecurring(false);
      setMemberId(state.familyMembers[0]?.id || '');
      setSehatCovered('0');
      setEpisodeId('');
      setVehicleId(state.vehicles[0]?.id || '');
      setOdometer(String((state.vehicles[0]?.currentOdometerKm || 0) + 150));
      setUdhaarPerson('');
      setUdhaarPhone('');
    }
  }, [open, editingTx, initialType, initialCategory, state.wallets, state.familyMembers, state.vehicles]);

  if (!open) return null;

  const parsedAmt = Math.max(0, Number(amount.replace(/,/g, '')) || 0);
  const parsedSehat = Math.max(0, Number(sehatCovered) || 0);

  const handleScanReceipt = () => {
    const sampleStore = prov.groceryChains[0] || 'Imtiaz Super Market';
    setMerchant(`${sampleStore} (OCR)`);
    setAmount('3840');
    setCategory('kiryana');
    setNotes('Auto-filled via OCR receipt scan');
    notify(isUr ? `رسید اسکین ہو گئی: ${sampleStore} · PKR 3,840` : `Receipt parsed: ${sampleStore} · PKR 3,840`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmt <= 0) return;

    const catMeta = CATEGORIES.find((c) => c.key === category);
    const finalMerchant =
      merchant.trim() ||
      (txType === 'transfer'
        ? `${state.wallets.find((w) => w.id === walletId)?.name || 'Wallet'} → ${state.wallets.find((w) => w.id === targetWalletId)?.name || 'Wallet'}`
        : txType === 'income'
          ? t('incomePresetSalary')
          : txType === 'udhaar'
            ? udhaarPerson.trim() || t('udhaar')
            : catMeta ? t(catMeta.i18nKey) : t('expense'));

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        type: txType,
        amountPkr: parsedAmt,
        merchant: finalMerchant,
        category,
        walletId,
        targetWalletId: txType === 'transfer' ? targetWalletId : undefined,
        memberId: category === 'medical' ? memberId : undefined,
        sehatCoveredPkr: category === 'medical' ? parsedSehat : undefined,
        episodeId: category === 'medical' ? episodeId || undefined : undefined,
        vehicleId: category === 'fuel' ? vehicleId : undefined,
        date,
        notes: notes.trim() || undefined,
        isRecurring,
        recurrenceRule: isRecurring ? 'monthly' : undefined,
      });
    } else if (txType === 'expense' && category === 'fuel' && vehicleId && state.vehicles.length > 0) {
      addFuelLog({
        vehicleId,
        date,
        station: finalMerchant || 'PSO Petrol Station',
        liters: Number(liters) || 10,
        pricePerLiterPkr: Number(pricePerLiter) || OGRA_RATES.petrolPkr,
        odometerKm: Number(odometer) || 0,
        walletId,
      });
    } else {
      addTransaction({
        type: txType,
        amountPkr: parsedAmt,
        merchant: finalMerchant,
        category,
        walletId,
        targetWalletId: txType === 'transfer' ? targetWalletId : undefined,
        memberId: category === 'medical' ? memberId : undefined,
        sehatCoveredPkr: category === 'medical' ? parsedSehat : undefined,
        episodeId: category === 'medical' ? episodeId || undefined : undefined,
        vehicleId: category === 'fuel' && vehicleId ? vehicleId : undefined,
        udhaarPerson: txType === 'udhaar' ? udhaarPerson.trim() || finalMerchant : undefined,
        udhaarDueDate: txType === 'udhaar' ? udhaarDue : undefined,
        date,
        notes: notes.trim() || undefined,
        source: notes.includes('OCR') ? 'receipt' : 'manual',
        isRecurring,
        recurrenceRule: isRecurring ? 'monthly' : undefined,
      });

      if (txType === 'udhaar' && udhaarPerson.trim()) {
        addUdhaarEntry({
          personName: udhaarPerson.trim(),
          phone: udhaarPhone.trim() || '03000000000',
          direction: 'lent',
          principalPkr: parsedAmt,
          settledPkr: 0,
          date,
          dueDate: udhaarDue,
          note: notes.trim() || undefined,
        });
      }
    }
    onClose();
  };

  const applyPreset = (amt: number, label: string, cat: ExpenseCategory) => {
    setTxType('expense');
    setAmount(String(amt));
    setMerchant(label);
    setCategory(cat);
    if (cat === 'fuel') {
      setLiters('10');
      setPricePerLiter(String(OGRA_RATES.petrolPkr));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        dir={isUr ? 'rtl' : 'ltr'}
        aria-label={editingTx ? t('editTransaction') : t('logTransaction')}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-surface-lowest border border-outline-variant text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-surface-lowest border-b border-outline-variant">
          <div>
            <h2 className="font-headline font-bold text-lg text-on-surface leading-tight">
              {editingTx ? t('editTransaction') : t('logTransaction')}
            </h2>
            <p className="text-xs text-on-surface-variant">
              {prov.shortName} · <span dir="ltr">{formatHijriShort(new Date(date ? `${date}T12:00:00` : Date.now()))}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeMenu')}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-surface-low text-on-surface hover:bg-surface-container transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {/* Type segmented tabs */}
          <div role="tablist" aria-label={t('logTransaction')} className="grid grid-cols-4 gap-1 p-1 rounded-full bg-surface-container">
            {(['expense', 'transfer', 'udhaar', 'income'] as TransactionType[]).map((tp) => {
              const active = txType === tp;
              return (
                <button
                  key={tp}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setTxType(tp)}
                  className={`py-2 px-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    active ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t(tp)}
                </button>
              );
            })}
          </div>

          {txType === 'transfer' && (
            <p className="text-xs text-tertiary bg-tertiary-container/60 px-3 py-2 rounded-xl">
              {t('transferNote')}
            </p>
          )}

          {/* Amount & Receipt OCR */}
          <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tx-amount" className="text-xs font-semibold text-on-surface-variant">
                {t('amountPkr')}
              </label>
              <button
                type="button"
                onClick={handleScanReceipt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <ScanLine className="w-3.5 h-3.5" />
                {t('scanReceipt')}
              </button>
            </div>
            <div className="flex items-baseline gap-2 border-b border-outline-variant pb-2" dir="ltr">
              <span className="font-headline font-semibold text-lg text-on-surface-variant">PKR</span>
              <input
                id="tx-amount"
                type="number"
                min="1"
                step="1"
                required
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-transparent text-3xl font-headline font-bold text-on-surface tabular-nums focus:outline-none"
              />
            </div>

            {!editingTx && txType === 'expense' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => applyPreset(3500, prov.groceryChains[0] || 'Imtiaz Super Market', 'kiryana')}
                  className="px-2.5 py-1 rounded-full bg-surface-lowest border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container tabular-nums"
                  dir="ltr"
                >
                  {prov.groceryChains[0]?.split(' ')[0] || 'Imtiaz'} · 3,500
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(350, 'Bykea Ride', 'transport')}
                  className="px-2.5 py-1 rounded-full bg-surface-lowest border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container tabular-nums"
                  dir="ltr"
                >
                  Bykea · 350
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(Math.round(OGRA_RATES.petrolPkr * 10), 'PSO Petrol (10L)', 'fuel')}
                  className="px-2.5 py-1 rounded-full bg-surface-lowest border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container tabular-nums"
                  dir="ltr"
                >
                  PSO 10L · {Math.round(OGRA_RATES.petrolPkr * 10).toLocaleString()}
                </button>
              </div>
            )}
            {!editingTx && txType === 'income' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: t('incomePresetSalary'), amt: state.settings.monthlyIncomePkr > 0 ? state.settings.monthlyIncomePkr : 0 },
                  { label: t('incomePresetFreelance'), amt: 0 },
                  { label: t('incomePresetRental'), amt: 0 },
                  { label: t('incomePresetBonus'), amt: 0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMerchant(preset.label);
                      setCategory('other');
                      if (preset.amt > 0 && !amount) setAmount(String(preset.amt));
                    }}
                    className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium hover:opacity-90"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Merchant */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">{t('merchantDesc')}</span>
            <input
              type="text"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder={
                txType === 'income'
                  ? isUr
                    ? 'مثلاً ماہانہ تنخواہ، فری لانس، کرایہ'
                    : 'e.g. Monthly Salary, Freelance, Rental'
                  : `${prov.groceryChains[0]}, ${prov.electricityDiscos[0]}, Bykea`
              }
              className="rounded-xl bg-surface-low border border-outline-variant px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
            />
          </label>

          {/* Wallets */}
          <div className={txType === 'transfer' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-1.5'}>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {txType === 'income' ? t('depositWallet') : t('fromWallet')}
              </span>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </label>
            {txType === 'transfer' && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">{t('toWallet')}</span>
                <select
                  value={targetWalletId}
                  onChange={(e) => setTargetWalletId(e.target.value)}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {/* Category (hide for transfer & income) */}
          {txType !== 'transfer' && txType !== 'income' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t('categoryLabel')} ({prov.shortName}: {prov.electricityDiscos[0]} / {prov.gasCompanies[0]})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {CATEGORIES.slice(0, 9).map((c) => {
                  const active = category === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium text-start border transition-colors truncate ${
                        active
                          ? 'bg-secondary-container border-primary text-on-secondary-container font-semibold'
                          : 'bg-surface-lowest border-outline-variant text-on-surface hover:bg-surface-low'
                      }`}
                    >
                      {c.key === 'utilities' ? `${prov.electricityDiscos[0]} / ${prov.gasCompanies[0]}` : t(c.i18nKey)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Conditional: Medical */}
          {txType === 'expense' && category === 'medical' && (
            <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                <HeartPulse className="w-4 h-4 text-primary" />
                <span>{t('medicalEpisodeSehat')}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">{t('familyMember')}</span>
                  <select
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                  >
                    {state.familyMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">{t('episode')}</span>
                  <select
                    value={episodeId}
                    onChange={(e) => setEpisodeId(e.target.value)}
                    className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                  >
                    <option value="">{t('generalVisit')}</option>
                    {state.medicalEpisodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">{t('sehatInsuranceCovered')}</span>
                <input
                  type="number"
                  min="0"
                  value={sehatCovered}
                  onChange={(e) => setSehatCovered(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </label>
            </div>
          )}

          {/* Conditional: Fuel */}
          {txType === 'expense' && category === 'fuel' && !editingTx && (
            <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                <Fuel className="w-4 h-4 text-primary" />
                <span>{t('ograFuelLog')}</span>
              </div>
              {state.vehicles.length === 0 ? (
                <p className="text-xs text-on-surface-variant">{t('noVehiclesSub')}</p>
              ) : (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">{t('vehicle')}</span>
                    <select
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                    >
                      {state.vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.make} {v.model} ({v.year})
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs text-on-surface-variant">{t('liters')}</span>
                      <input
                        type="number"
                        step="0.5"
                        value={liters}
                        onChange={(e) => {
                          setLiters(e.target.value);
                          const total = Math.round((Number(e.target.value) || 0) * (Number(pricePerLiter) || 0));
                          if (total > 0) setAmount(String(total));
                        }}
                        className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-sm tabular-nums"
                        dir="ltr"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs text-on-surface-variant">PKR / L</span>
                      <input
                        type="number"
                        step="0.1"
                        value={pricePerLiter}
                        onChange={(e) => {
                          setPricePerLiter(e.target.value);
                          const total = Math.round((Number(liters) || 0) * (Number(e.target.value) || 0));
                          if (total > 0) setAmount(String(total));
                        }}
                        className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-sm tabular-nums"
                        dir="ltr"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs text-on-surface-variant">{t('odometer')}</span>
                      <input
                        type="number"
                        value={odometer}
                        onChange={(e) => setOdometer(e.target.value)}
                        className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-sm tabular-nums"
                        dir="ltr"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Conditional: Udhaar */}
          {txType === 'udhaar' && (
            <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                <Handshake className="w-4 h-4 text-accent" />
                <span>{t('udhaarCounterparty')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">{t('personOrStore')}</span>
                  <input
                    type="text"
                    value={udhaarPerson}
                    onChange={(e) => setUdhaarPerson(e.target.value)}
                    placeholder={isUr ? 'مثلاً طارق بھائی' : 'e.g. Tariq Bhai'}
                    className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">{t('returnDate')}</span>
                  <input
                    type="date"
                    value={udhaarDue}
                    onChange={(e) => setUdhaarDue(e.target.value)}
                    className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface tabular-nums"
                    dir="ltr"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">{t('whatsappPhone')}</span>
                <input
                  type="tel"
                  value={udhaarPhone}
                  onChange={(e) => setUdhaarPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-2 text-xs text-on-surface"
                  dir="ltr"
                />
              </label>
            </div>
          )}

          {/* Date & Recurring */}
          <div className="grid grid-cols-2 gap-3 items-end">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface-variant">{t('dateLabel')}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums text-on-surface"
                dir="ltr"
              />
            </label>
            <label className="inline-flex items-center gap-2 py-2.5 px-3 rounded-xl bg-surface-low text-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="accent-primary w-4 h-4"
              />
              <span className="text-xs font-medium">{t('repeatMonthly')}</span>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">{t('noteOptional')}</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isUr ? 'تفصیل یا رسید نمبر' : 'Add detail or receipt reference'}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface"
            />
          </label>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant">
            {editingTx ? (
              <button
                type="button"
                onClick={() => {
                  deleteTransaction(editingTx.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-error hover:bg-error-container/60 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {t('delete')}
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity tabular-nums"
              >
                {editingTx ? t('saveChanges') : (
                  <span>
                    {t('save')} · <span dir="ltr">PKR {parsedAmt.toLocaleString('en-US')}</span>
                  </span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
