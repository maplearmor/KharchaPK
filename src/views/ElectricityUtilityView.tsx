import React, { useMemo, useState } from 'react';
import {
  Zap,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Receipt,
  Sliders,
  Wifi,
  Upload,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  ALL_PAKISTAN_DISCOS,
  calculateConsumedUnits,
  estimateElectricityBill,
} from '../services/tariffEngine';
import {
  findDuplicateElectricityBill,
  PAKISTAN_ISP_PROVIDERS,
} from '../services/phase2Analytics';
import {
  formatPaisaAsPkr,
  paisaToPkr,
  pkrToPaisa,
  sumPaisa,
} from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type {
  ConsumerCategory,
  ElectricityBill,
  ElectricityDisco,
  ElectricityMeter,
  ElectricityReading,
  ElectricityTariff,
  MeterConnectionType,
  ProtectionStatus,
  SubscriptionRecord,
  TariffSlab,
  UtilityAccount,
  UtilityServiceType,
} from '../types/domainV2';

type SubTab = 'meters' | 'bills' | 'tariffs' | 'utilities';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const ElectricityUtilityView: React.FC = () => {
  const { state, updateDomainV2, addTransaction, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();

  const [tab, setTab] = useState<SubTab>('meters');
  const [selectedMeterId, setSelectedMeterId] = useState<string>(
    domain.electricityMeters.find((m) => !m.archivedAt)?.id || ''
  );

  // Meter form state
  const [showMeterForm, setShowMeterForm] = useState(false);
  const [mLabel, setMLabel] = useState('');
  const [mProvider, setMProvider] = useState<ElectricityDisco>('LESCO');
  const [mRef, setMRef] = useState('');
  const [mConsumerId, setMConsumerId] = useState('');
  const [mConnType, setMConnType] = useState<MeterConnectionType>('single_phase');
  const [mCat, setMCat] = useState<ConsumerCategory>('domestic');
  const [mProt, setMProt] = useState<ProtectionStatus>('non_protected');
  const [mLoad, setMLoad] = useState('5');
  const [mNetMeter, setMNetMeter] = useState(false);

  // Reading form state
  const [rDate, setRDate] = useState(today);
  const [rNormal, setRNormal] = useState('');
  const [rPeak, setRPeak] = useState('');
  const [rOffPeak, setROffPeak] = useState('');
  const [rNotes, setRNotes] = useState('');

  // Bill form state
  const [bMonth, setBMonth] = useState(today.slice(0, 7));
  const [bDue, setBDue] = useState(today);
  const [bUnits, setBUnits] = useState('');
  const [bPeak, setBPeak] = useState('');
  const [bOffPeak, setBOffPeak] = useState('');
  const [bActualPkr, setBActualPkr] = useState('');

  // Tariff form state
  const [tProvider, setTProvider] = useState<ElectricityDisco>('LESCO');
  const [tVersion, setTVersion] = useState('');
  const [tEffDate, setTEffDate] = useState(today);
  const [tCat, setTCat] = useState<ConsumerCategory>('domestic');
  const [tProt, setTProt] = useState<ProtectionStatus>('non_protected');
  const [tSlab1Rate, setTSlab1Rate] = useState('');
  const [tSlab2Rate, setTSlab2Rate] = useState('');
  const [tSlab3Rate, setTSlab3Rate] = useState('');
  const [tFixedPkr, setTFixedPkr] = useState('0');
  const [tPeakRate, setTPeakRate] = useState('');
  const [tOffPeakRate, setTOffPeakRate] = useState('');
  const [tFca, setTFca] = useState('0');
  const [tQta, setTQta] = useState('0');
  const [tDutyPct, setTDutyPct] = useState('1.5');
  const [tGstPct, setTGstPct] = useState('18');
  const [tTvFeePkr, setTTvFeePkr] = useState('35');
  const [tSourceNote, setTSourceNote] = useState('');

  // Utility & Subscription form state
  const [uService, setUService] = useState<UtilityServiceType>('internet');
  const [uProvider, setUProvider] = useState<string>(PAKISTAN_ISP_PROVIDERS[0]);
  const [uTitle, setUTitle] = useState('');
  const [uRef, setURef] = useState('');
  const [uAmount, setUAmount] = useState('');
  const [uDueDay, setUDueDay] = useState('10');

  const [subTitle, setSubTitle] = useState('');
  const [subProvider, setSubProvider] = useState('');
  const [subAmt, setSubAmt] = useState('');
  const [subCycle, setSubCycle] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [subDueDate, setSubDueDate] = useState(today);

  const activeMeters = useMemo(
    () => domain.electricityMeters.filter((m) => !m.archivedAt),
    [domain.electricityMeters]
  );
  const currentMeter =
    activeMeters.find((m) => m.id === selectedMeterId) || activeMeters[0] || null;

  const meterReadings = useMemo(
    () =>
      currentMeter
        ? domain.electricityReadings
            .filter((r) => !r.archivedAt && r.meterId === currentMeter.id)
            .sort((a, b) => b.readingDate.localeCompare(a.readingDate))
        : [],
    [domain.electricityReadings, currentMeter]
  );

  const meterBills = useMemo(
    () =>
      currentMeter
        ? domain.electricityBills
            .filter((b) => !b.archivedAt && b.meterId === currentMeter.id)
            .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth))
        : [],
    [domain.electricityBills, currentMeter]
  );

  const activeTariffs = useMemo(
    () => domain.electricityTariffs.filter((t) => !t.archivedAt),
    [domain.electricityTariffs]
  );

  const activeUtilities = useMemo(
    () => domain.utilityAccounts.filter((u) => !u.archivedAt),
    [domain.utilityAccounts]
  );

  const activeSubs = useMemo(
    () => domain.subscriptionRecords.filter((s) => !s.archivedAt),
    [domain.subscriptionRecords]
  );

  const latestReading = meterReadings[0] || null;

  const liveEstimate = useMemo(() => {
    if (!currentMeter) return null;
    const normal = Number(bUnits) || 0;
    const peak = Number(bPeak) || 0;
    const offPeak = Number(bOffPeak) || 0;
    if (normal <= 0 && peak <= 0 && offPeak <= 0) return null;
    return estimateElectricityBill({
      meter: currentMeter,
      normalUnits: normal,
      peakUnits: peak,
      offPeakUnits: offPeak,
      billingDate: `${bMonth}-28`,
      tariffs: activeTariffs,
    });
  }, [currentMeter, bUnits, bPeak, bOffPeak, bMonth, activeTariffs]);

  const duplicateBillWarning = useMemo(() => {
    if (!currentMeter || !bMonth) return null;
    return findDuplicateElectricityBill(currentMeter.id, bMonth, domain.electricityBills);
  }, [currentMeter, bMonth, domain.electricityBills]);

  const totalActualBillsPaisa = useMemo(
    () => sumPaisa(meterBills.map((b) => b.actualBillPaisa)),
    [meterBills]
  );
  const totalEstimatedBillsPaisa = useMemo(
    () => sumPaisa(meterBills.map((b) => b.estimatedChargePaisa || 0)),
    [meterBills]
  );

  const maxBillPaisa = useMemo(
    () => Math.max(10000, ...meterBills.map((b) => Math.max(b.actualBillPaisa, b.estimatedChargePaisa || 0))),
    [meterBills]
  );

  // Handlers
  const handleAddMeter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mLabel.trim() || !mRef.trim()) return;
    const now = new Date().toISOString();
    const newMeter: ElectricityMeter = {
      id: makeId('mtr'),
      label: mLabel.trim(),
      provider: mProvider,
      referenceNumber: mRef.trim(),
      consumerId: mConsumerId.trim() || undefined,
      provinceCode: state.settings.provinceCode,
      connectionType: mConnType,
      consumerCategory: mCat,
      protectionStatus: mProt,
      sanctionedLoadKw: Math.max(0.5, Number(mLoad) || 5),
      hasNetMetering: mNetMeter,
      linkedWalletId: state.wallets[0]?.id,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, electricityMeters: [newMeter, ...prev.electricityMeters] }),
      {
        entityTable: 'electricity_meters',
        entityId: newMeter.id,
        action: 'create',
        summary: `Added meter ${newMeter.label} (${newMeter.provider})`,
      }
    );
    setSelectedMeterId(newMeter.id);
    setMLabel('');
    setMRef('');
    setMConsumerId('');
    setShowMeterForm(false);
    notify(isUr ? 'بجلی میٹر شامل کر دیا گیا۔' : `Electricity meter "${newMeter.label}" added.`);
  };

  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMeter) return;
    const normalVal = Number(rNormal);
    if (!Number.isFinite(normalVal) || normalVal < 0) {
      notify(isUr ? 'درست ریڈنگ درج کریں۔' : 'Enter a valid non-negative meter reading.');
      return;
    }

    let consumed = normalVal;
    if (latestReading) {
      const delta = calculateConsumedUnits(latestReading.normalUnits, normalVal);
      if (!delta.ok) {
        notify(delta.error);
        return;
      }
      consumed = delta.consumed;
    } else {
      consumed = 0; // First baseline reading
    }

    let consumedPeak: number | undefined;
    let consumedOffPeak: number | undefined;
    const peakVal = rPeak ? Number(rPeak) : undefined;
    const offPeakVal = rOffPeak ? Number(rOffPeak) : undefined;
    if (peakVal !== undefined && latestReading?.peakUnits !== undefined) {
      const dp = calculateConsumedUnits(latestReading.peakUnits, peakVal);
      if (dp.ok) consumedPeak = dp.consumed;
    }
    if (offPeakVal !== undefined && latestReading?.offPeakUnits !== undefined) {
      const dof = calculateConsumedUnits(latestReading.offPeakUnits, offPeakVal);
      if (dof.ok) consumedOffPeak = dof.consumed;
    }

    const now = new Date().toISOString();
    const rec: ElectricityReading = {
      id: makeId('rd'),
      meterId: currentMeter.id,
      readingDate: rDate,
      normalUnits: normalVal,
      peakUnits: peakVal,
      offPeakUnits: offPeakVal,
      consumedUnits: consumed,
      consumedPeakUnits: consumedPeak,
      consumedOffPeakUnits: consumedOffPeak,
      source: 'manual',
      notes: rNotes.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, electricityReadings: [rec, ...prev.electricityReadings] }),
      {
        entityTable: 'electricity_readings',
        entityId: rec.id,
        action: 'create',
        summary: `Recorded ${normalVal} kWh (${consumed} consumed) for ${currentMeter.label}`,
      }
    );
    if (consumed > 0) setBUnits(String(consumed));
    if (consumedPeak !== undefined) setBPeak(String(consumedPeak));
    if (consumedOffPeak !== undefined) setBOffPeak(String(consumedOffPeak));
    setRNormal('');
    setRPeak('');
    setROffPeak('');
    setRNotes('');
    notify(
      latestReading
        ? isUr
          ? `ریڈنگ محفوظ — ${consumed} یونٹس استعمال ہوئے۔`
          : `Reading saved — ${consumed} units consumed since previous reading.`
        : isUr
          ? 'ابتدائی میٹر ریڈنگ محفوظ ہو گئی۔'
          : 'Baseline meter reading saved.'
    );
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMeter) return;
    if (duplicateBillWarning) {
      notify(
        isUr
          ? `${bMonth} کا بل اس میٹر کے لیے پہلے سے موجود ہے۔`
          : `Duplicate blocked: a bill for ${bMonth} already exists for this meter.`
      );
      return;
    }
    const actualPkrNum = Number(bActualPkr) || 0;
    const unitsNum = Number(bUnits) || 0;
    if (actualPkrNum <= 0 && (!liveEstimate || liveEstimate.status !== 'calculated')) {
      notify(isUr ? 'بل کی اصل رقم یا ٹیرف یونٹس درج کریں۔' : 'Enter actual bill amount (PKR) or configure a matching tariff.');
      return;
    }
    const now = new Date().toISOString();
    const bill: ElectricityBill = {
      id: makeId('ebill'),
      meterId: currentMeter.id,
      billingMonth: bMonth,
      dueDate: bDue,
      unitsBilled: unitsNum > 0 ? unitsNum : (Number(bPeak) || 0) + (Number(bOffPeak) || 0),
      peakUnitsBilled: bPeak ? Number(bPeak) : undefined,
      offPeakUnitsBilled: bOffPeak ? Number(bOffPeak) : undefined,
      tariffId: liveEstimate?.tariffId,
      tariffVersion: liveEstimate?.tariffVersion,
      estimatedChargePaisa:
        liveEstimate && liveEstimate.status === 'calculated'
          ? liveEstimate.estimatedTotalPaisa
          : undefined,
      actualBillPaisa: actualPkrNum > 0 ? pkrToPaisa(actualPkrNum) : liveEstimate?.estimatedTotalPaisa || 0,
      status: actualPkrNum > 0 ? 'unpaid' : 'estimated',
      source: 'manual',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, electricityBills: [bill, ...prev.electricityBills] }),
      {
        entityTable: 'electricity_bills',
        entityId: bill.id,
        action: 'create',
        summary: `Saved ${currentMeter.provider} ${bMonth} bill (${formatPaisaAsPkr(bill.actualBillPaisa)})`,
      }
    );
    setBActualPkr('');
    notify(isUr ? 'بجلی کا بل محفوظ کر لیا گیا۔' : `Bill for ${bMonth} saved.`);
  };

  const handleMarkBillPaid = (bill: ElectricityBill) => {
    const meter = activeMeters.find((m) => m.id === bill.meterId);
    const walletId = meter?.linkedWalletId || state.wallets[0]?.id || '';
    const amountPkr = Math.round(paisaToPkr(bill.actualBillPaisa));
    if (walletId && amountPkr > 0) {
      addTransaction({
        type: 'expense',
        amountPkr,
        merchant: `${meter?.provider || 'Electricity'} (${bill.billingMonth})`,
        category: 'utilities',
        walletId,
        date: today,
        source: 'manual',
        notes: `Bill Ref: ${meter?.referenceNumber || 'N/A'} · ${bill.unitsBilled} units`,
      });
    }
    const now = new Date().toISOString();
    updateDomainV2(
      (prev) => ({
        ...prev,
        electricityBills: prev.electricityBills.map((b) =>
          b.id === bill.id ? { ...b, status: 'paid', paidDate: today, updatedAt: now } : b
        ),
      }),
      {
        entityTable: 'electricity_bills',
        entityId: bill.id,
        action: 'update',
        summary: `Marked ${bill.billingMonth} bill paid and logged to wallet ledger`,
      }
    );
    notify(isUr ? 'بل ادا شدہ درج ہو کر کھاتے میں شامل کر دیا گیا۔' : 'Bill marked paid & recorded in expense ledger.');
  };

  const handleSaveTariff = (e: React.FormEvent) => {
    e.preventDefault();
    const r1 = Number(tSlab1Rate);
    const r2 = Number(tSlab2Rate);
    const r3 = Number(tSlab3Rate);
    if (!tVersion.trim() || !Number.isFinite(r1) || r1 <= 0) {
      notify(isUr ? 'ٹیرف ورژن اور کم از کم پہلا سلیب ریٹ درج کریں۔' : 'Provide tariff version name and slab 1 rate (PKR/unit).');
      return;
    }
    const slabs: TariffSlab[] = [{ minUnits: 0, maxUnits: 100, ratePaisaPerUnit: pkrToPaisa(r1) }];
    if (Number.isFinite(r2) && r2 > 0) {
      slabs.push({ minUnits: 101, maxUnits: 200, ratePaisaPerUnit: pkrToPaisa(r2) });
    }
    if (Number.isFinite(r3) && r3 > 0) {
      slabs.push({ minUnits: 201, maxUnits: null, ratePaisaPerUnit: pkrToPaisa(r3) });
    } else if (slabs.length > 0) {
      slabs[slabs.length - 1] = { ...slabs[slabs.length - 1], maxUnits: null };
    }

    const now = new Date().toISOString();
    const tariff: ElectricityTariff = {
      id: makeId('trf'),
      provider: tProvider,
      tariffVersion: tVersion.trim(),
      effectiveDate: tEffDate,
      consumerCategory: tCat,
      protectionStatus: tProt,
      slabs,
      fixedChargePaisa: pkrToPaisa(Number(tFixedPkr) || 0),
      peakRatePaisa: tPeakRate ? pkrToPaisa(Number(tPeakRate)) : undefined,
      offPeakRatePaisa: tOffPeakRate ? pkrToPaisa(Number(tOffPeakRate)) : undefined,
      fcaPaisaPerUnit: pkrToPaisa(Number(tFca) || 0),
      quarterlyAdjPaisaPerUnit: pkrToPaisa(Number(tQta) || 0),
      electricityDutyPct: Number(tDutyPct) || 0,
      gstPct: Number(tGstPct) || 0,
      otherSurchargesPaisa: 0,
      tvFeePaisa: pkrToPaisa(Number(tTvFeePkr) || 0),
      sourceNote: tSourceNote.trim() || 'User-entered from official bill / NEPRA notification',
      confidence: 'user_entered',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, electricityTariffs: [tariff, ...prev.electricityTariffs] }),
      {
        entityTable: 'electricity_tariffs',
        entityId: tariff.id,
        action: 'create',
        summary: `Saved tariff ${tariff.provider} ${tariff.tariffVersion} (eff. ${tariff.effectiveDate})`,
      }
    );
    setTVersion('');
    notify(isUr ? 'ٹیرف ورژن محفوظ ہو گیا۔' : `Tariff "${tariff.tariffVersion}" saved.`);
  };

  const handleCsvBillImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentMeter) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      let imported = 0;
      const now = new Date().toISOString();
      const newBills: ElectricityBill[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim());
        const month = cols[0];
        const units = Number(cols[1]);
        const amountPkr = Number(cols[2]);
        if (!/^\d{4}-\d{2}$/.test(month) || !Number.isFinite(amountPkr) || amountPkr <= 0) continue;
        if (findDuplicateElectricityBill(currentMeter.id, month, [...domain.electricityBills, ...newBills])) continue;
        newBills.push({
          id: makeId('ebill'),
          meterId: currentMeter.id,
          billingMonth: month,
          unitsBilled: Number.isFinite(units) ? units : 0,
          actualBillPaisa: pkrToPaisa(amountPkr),
          status: 'paid',
          source: 'csv',
          createdAt: now,
          updatedAt: now,
          syncStatus: 'local_only',
        });
        imported++;
      }
      if (imported > 0) {
        updateDomainV2(
          (prev) => ({ ...prev, electricityBills: [...newBills, ...prev.electricityBills] }),
          {
            entityTable: 'electricity_bills',
            entityId: currentMeter.id,
            action: 'create',
            summary: `CSV imported ${imported} historical bills for ${currentMeter.label}`,
          }
        );
      }
      notify(isUr ? `${imported} بل CSV سے درآمد ہوئے۔` : `Imported ${imported} historical bill(s) from CSV.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddUtility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uTitle.trim() || !uProvider.trim()) return;
    const now = new Date().toISOString();
    const rec: UtilityAccount = {
      id: makeId('ua'),
      serviceType: uService,
      provider: uProvider.trim(),
      accountTitle: uTitle.trim(),
      referenceNumber: uRef.trim() || undefined,
      dueDayOfMonth: Math.min(28, Math.max(1, Number(uDueDay) || 10)),
      usualAmountPaisa: pkrToPaisa(Number(uAmount) || 0),
      walletId: state.wallets[0]?.id,
      reminderDaysBefore: 3,
      active: true,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, utilityAccounts: [rec, ...prev.utilityAccounts] }),
      { entityTable: 'utility_accounts', entityId: rec.id, action: 'create', summary: `Added utility ${rec.provider}` }
    );
    setUTitle('');
    setURef('');
    setUAmount('');
    notify(isUr ? 'یوٹیلٹی اکاؤنٹ شامل ہو گیا۔' : `Added utility account "${rec.accountTitle}".`);
  };

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim() || !Number(subAmt)) return;
    const now = new Date().toISOString();
    const rec: SubscriptionRecord = {
      id: makeId('sub'),
      title: subTitle.trim(),
      provider: subProvider.trim() || subTitle.trim(),
      billingCycle: subCycle,
      amountPaisa: pkrToPaisa(Number(subAmt)),
      nextDueDate: subDueDate,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, subscriptionRecords: [rec, ...prev.subscriptionRecords] }),
      { entityTable: 'subscription_records', entityId: rec.id, action: 'create', summary: `Added subscription ${rec.title}` }
    );
    setSubTitle('');
    setSubProvider('');
    setSubAmt('');
    notify(isUr ? 'سبسکرپشن شامل کر دی گئی۔' : `Subscription "${rec.title}" added.`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Banner */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-headline font-bold text-xl text-on-surface">
              {isUr ? 'بجلی، میٹرز اور یوٹیلٹی سینٹر' : 'Electricity & Utility Center'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {isUr
                ? 'تمام 11 ڈسکوز، قابلِ ترتیب ٹیرف انجن، TOU ریڈنگز، اور بلز کی ہسٹری (بغیر فرضی ریٹ)۔'
                : 'All 11 Pakistani DISCOs, configurable tariff engine, TOU readings & unified utility subscriptions (no hardcoded rates).'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('meters');
            setShowMeterForm((s) => !s);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {isUr ? 'نیا میٹر شامل کریں' : 'Add Meter'}
        </button>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap self-start p-1 rounded-full bg-surface-container gap-1">
        {(
          [
            { id: 'meters', label: isUr ? 'میٹرز و ریڈنگ' : 'Meters & Readings', icon: Gauge },
            { id: 'bills', label: isUr ? 'بل کیلکولیٹر و ہسٹری' : 'Bill Estimator & History', icon: Receipt },
            { id: 'tariffs', label: isUr ? 'ٹیرف ورژنز' : 'Tariff Versions', icon: Sliders },
            { id: 'utilities', label: isUr ? 'یوٹیلٹیز و سبسکرپشن' : 'Utilities & Subscriptions', icon: Wifi },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Add Meter Form */}
      {showMeterForm && (
        <form
          onSubmit={handleAddMeter}
          className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            required
            placeholder={isUr ? 'میٹر کا نام (مثلاً گراؤنڈ فلور)' : 'Meter label (e.g. Ground Floor)'}
            value={mLabel}
            onChange={(e) => setMLabel(e.target.value)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
          />
          <select
            value={mProvider}
            onChange={(e) => setMProvider(e.target.value as ElectricityDisco)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
          >
            {ALL_PAKISTAN_DISCOS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input
            required
            dir="ltr"
            placeholder={isUr ? 'ریفرنس نمبر (14 ہندسے)' : 'Reference Number (14 digits)'}
            value={mRef}
            onChange={(e) => setMRef(e.target.value)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
          />
          <input
            dir="ltr"
            placeholder={isUr ? 'کنزیومر آئی ڈی (اختیاری)' : 'Consumer ID (optional)'}
            value={mConsumerId}
            onChange={(e) => setMConsumerId(e.target.value)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
          />
          <select
            value={mConnType}
            onChange={(e) => setMConnType(e.target.value as MeterConnectionType)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
          >
            <option value="single_phase">{isUr ? 'سنگل فیز' : 'Single Phase'}</option>
            <option value="three_phase_tou">{isUr ? 'تھری فیز (TOU پیک/آف پیک)' : 'Three Phase (TOU Peak/Off-Peak)'}</option>
          </select>
          <select
            value={mCat}
            onChange={(e) => setMCat(e.target.value as ConsumerCategory)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
          >
            <option value="domestic">{isUr ? 'گھریلو (Domestic)' : 'Domestic'}</option>
            <option value="commercial">{isUr ? 'کمرشل' : 'Commercial'}</option>
            <option value="agricultural">{isUr ? 'زرعی' : 'Agricultural'}</option>
          </select>
          <select
            value={mProt}
            onChange={(e) => setMProt(e.target.value as ProtectionStatus)}
            className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
          >
            <option value="non_protected">{isUr ? 'نان پروٹیکٹڈ' : 'Non-Protected'}</option>
            <option value="protected">{isUr ? 'پروٹیکٹڈ' : 'Protected'}</option>
            <option value="lifeline">{isUr ? 'لائف لائن' : 'Lifeline'}</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min="0.5"
              dir="ltr"
              value={mLoad}
              onChange={(e) => setMLoad(e.target.value)}
              placeholder="kW"
              className="w-24 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-on-surface">
              <input
                type="checkbox"
                checked={mNetMeter}
                onChange={(e) => setMNetMeter(e.target.checked)}
              />
              {isUr ? 'نیٹ میٹرنگ' : 'Net Metering'}
            </label>
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMeterForm(false)}
              className="px-4 py-2 rounded-xl bg-surface-low text-xs font-semibold"
            >
              {isUr ? 'منسوخ' : 'Cancel'}
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
              {isUr ? 'میٹر محفوظ کریں' : 'Save Meter'}
            </button>
          </div>
        </form>
      )}

      {/* Meter Picker Strip */}
      {activeMeters.length > 0 && (tab === 'meters' || tab === 'bills') && (
        <div className="flex flex-wrap gap-2">
          {activeMeters.map((m) => {
            const active = currentMeter?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMeterId(m.id)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-secondary-container border-primary text-on-secondary-container'
                    : 'bg-surface-lowest border-outline-variant text-on-surface-variant'
                }`}
              >
                {m.label} · {m.provider} ({m.sanctionedLoadKw} kW)
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: METERS & READINGS */}
      {tab === 'meters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {!currentMeter ? (
            <div className="lg:col-span-12 rounded-2xl bg-surface-lowest border border-outline-variant p-8 text-center flex flex-col items-center gap-3">
              <Gauge className="w-8 h-8 text-on-surface-variant" />
              <p className="text-sm text-on-surface-variant">
                {isUr
                  ? 'ابھی کوئی بجلی کا میٹر شامل نہیں ہے۔ اپنا DISCO اور ریفرنس نمبر شامل کر کے شروعات کریں۔'
                  : 'No electricity meters added yet. Add your household DISCO meter to start recording monthly readings and bills.'}
              </p>
              <button
                type="button"
                onClick={() => setShowMeterForm(true)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
              >
                + {isUr ? 'پہلا میٹر شامل کریں' : 'Add First Meter'}
              </button>
            </div>
          ) : (
            <>
              <form
                onSubmit={handleAddReading}
                className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-headline font-bold text-base text-on-surface">
                    {isUr ? 'ماہانہ میٹر ریڈنگ درج کریں' : 'Record Meter Reading'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date().toISOString();
                      updateDomainV2(
                        (prev) => ({
                          ...prev,
                          electricityMeters: prev.electricityMeters.map((m) =>
                            m.id === currentMeter.id ? { ...m, archivedAt: now, updatedAt: now } : m
                          ),
                        }),
                        {
                          entityTable: 'electricity_meters',
                          entityId: currentMeter.id,
                          action: 'archive',
                          summary: `Archived meter ${currentMeter.label} (history preserved)`,
                        }
                      );
                      notify(isUr ? 'میٹر محفوظ کر لیا گیا (ہسٹری برقرار ہے)۔' : 'Meter archived (history preserved).');
                    }}
                    className="text-error hover:underline text-xs inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {isUr ? 'محفوظ/ہٹائیں' : 'Archive'}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-surface-low text-xs text-on-surface-variant flex flex-wrap justify-between gap-2">
                  <span>{currentMeter.provider} · Ref: <strong className="text-on-surface" dir="ltr">{currentMeter.referenceNumber}</strong></span>
                  <span className="capitalize">{currentMeter.protectionStatus.replace('_', ' ')}</span>
                </div>

                <label className="text-xs font-medium text-on-surface-variant">
                  {isUr ? 'ریڈنگ کی تاریخ' : 'Reading Date'}
                  <input
                    type="date"
                    dir="ltr"
                    value={rDate}
                    onChange={(e) => setRDate(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface"
                  />
                </label>

                <label className="text-xs font-medium text-on-surface-variant">
                  {isUr ? 'موجودہ میٹر ریڈنگ (kWh)' : 'Cumulative Reading (kWh)'}
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.1"
                    dir="ltr"
                    placeholder={latestReading ? `>= ${latestReading.normalUnits}` : 'e.g. 12450'}
                    value={rNormal}
                    onChange={(e) => setRNormal(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm text-on-surface tabular-nums"
                  />
                </label>

                {currentMeter.connectionType === 'three_phase_tou' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder={isUr ? 'پیک ریڈنگ' : 'Peak kWh'}
                      value={rPeak}
                      onChange={(e) => setRPeak(e.target.value)}
                      className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder={isUr ? 'آف پیک ریڈنگ' : 'Off-Peak kWh'}
                      value={rOffPeak}
                      onChange={(e) => setROffPeak(e.target.value)}
                      className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                )}

                <input
                  placeholder={isUr ? 'نوٹ (اختیاری)' : 'Note (optional)'}
                  value={rNotes}
                  onChange={(e) => setRNotes(e.target.value)}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                />

                <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
                  {isUr ? 'ریڈنگ محفوظ کریں' : 'Save Reading'}
                </button>
              </form>

              <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
                <h3 className="font-headline font-bold text-base text-on-surface">
                  {isUr ? 'ریڈنگ ہسٹری اور استعمال شدہ یونٹس' : 'Reading History & Consumed Units'}
                </h3>
                {meterReadings.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">
                    {isUr ? 'ابھی کوئی ریڈنگ درج نہیں ہے۔' : 'No readings recorded yet for this meter.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-outline-variant text-on-surface-variant">
                          <th className="py-2 text-start font-semibold">{isUr ? 'تاریخ' : 'Date'}</th>
                          <th className="py-2 text-end font-semibold">{isUr ? 'ریڈنگ' : 'Reading'}</th>
                          <th className="py-2 text-end font-semibold">{isUr ? 'استعمال' : 'Consumed'}</th>
                          <th className="py-2 text-start font-semibold ps-3">{isUr ? 'نوٹ' : 'Source'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {meterReadings.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 tabular-nums" dir="ltr">{formatShortDate(r.readingDate)}</td>
                            <td className="py-2.5 text-end font-mono tabular-nums" dir="ltr">{r.normalUnits.toLocaleString()}</td>
                            <td className="py-2.5 text-end font-semibold text-primary tabular-nums" dir="ltr">
                              +{r.consumedUnits.toLocaleString()} kWh
                            </td>
                            <td className="py-2.5 ps-3 text-on-surface-variant capitalize">{r.notes || r.source}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: BILL ESTIMATOR & HISTORY */}
      {tab === 'bills' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {!currentMeter ? (
            <div className="lg:col-span-12 rounded-2xl bg-surface-lowest border border-outline-variant p-8 text-center text-sm text-on-surface-variant">
              {isUr ? 'پہلے میٹرز ٹیب میں ایک میٹر شامل کریں۔' : 'Add a meter in the Meters tab first to estimate and track bills.'}
            </div>
          ) : (
            <>
              <form
                onSubmit={handleSaveBill}
                className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline font-bold text-base text-on-surface">
                    {isUr ? 'بل کا اندازہ اور اندراج' : 'Estimate & Log Bill'}
                  </h3>
                  <label className="inline-flex items-center gap-1 text-xs font-semibold text-primary cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" /> CSV
                    <input type="file" accept=".csv,text/csv" onChange={handleCsvBillImport} className="hidden" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-on-surface-variant">
                    {isUr ? 'بلنگ مہینہ' : 'Billing Month'}
                    <input
                      type="month"
                      dir="ltr"
                      value={bMonth}
                      onChange={(e) => setBMonth(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs text-on-surface-variant">
                    {isUr ? 'آخری تاریخ' : 'Due Date'}
                    <input
                      type="date"
                      dir="ltr"
                      value={bDue}
                      onChange={(e) => setBDue(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm"
                    />
                  </label>
                </div>

                <label className="text-xs text-on-surface-variant">
                  {isUr ? 'کل استعمال شدہ یونٹس' : 'Consumed Units (kWh)'}
                  <input
                    type="number"
                    min="0"
                    dir="ltr"
                    placeholder="e.g. 280"
                    value={bUnits}
                    onChange={(e) => setBUnits(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  />
                </label>

                {currentMeter.connectionType === 'three_phase_tou' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder="Peak units"
                      value={bPeak}
                      onChange={(e) => setBPeak(e.target.value)}
                      className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      placeholder="Off-Peak units"
                      value={bOffPeak}
                      onChange={(e) => setBOffPeak(e.target.value)}
                      className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                )}

                <label className="text-xs text-on-surface-variant">
                  {isUr ? 'اصل بل کی رقم (PKR)' : 'Actual Bill Amount (PKR)'}
                  <input
                    type="number"
                    min="0"
                    dir="ltr"
                    placeholder={isUr ? 'کاغذی بل سے درج کریں' : 'Enter actual printed bill amount'}
                    value={bActualPkr}
                    onChange={(e) => setBActualPkr(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  />
                </label>

                {duplicateBillWarning && (
                  <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {isUr
                        ? `${bMonth} کا بل اس میٹر کے لیے پہلے سے درج ہے (${formatPaisaAsPkr(duplicateBillWarning.actualBillPaisa)})۔`
                        : `Duplicate detected: ${bMonth} bill already exists (${formatPaisaAsPkr(duplicateBillWarning.actualBillPaisa)}).`}
                    </span>
                  </div>
                )}

                {liveEstimate && (
                  <div className="p-3.5 rounded-xl bg-surface-low text-xs space-y-2">
                    {liveEstimate.status === 'needs_tariff_config' ? (
                      <div className="text-tertiary flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{liveEstimate.message}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-on-surface">
                            {isUr ? 'تخمینی بل' : 'Estimated Bill'} ({liveEstimate.tariffVersion})
                          </span>
                          <span className="font-headline font-bold text-sm text-primary tabular-nums" dir="ltr">
                            {formatPaisaAsPkr(liveEstimate.estimatedTotalPaisa)}
                          </span>
                        </div>
                        <ul className="space-y-1 border-t border-outline-variant pt-2 text-[11px] text-on-surface-variant">
                          {liveEstimate.breakdown.map((line, i) => (
                            <li key={i} className="flex justify-between gap-2">
                              <span>{line.label}</span>
                              <span className="tabular-nums font-medium text-on-surface" dir="ltr">
                                {formatPaisaAsPkr(line.amountPaisa)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                )}

                <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
                  {isUr ? 'بل محفوظ کریں' : 'Save Bill'}
                </button>
              </form>

              <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-surface-low">
                    <div className="text-xs text-on-surface-variant">{isUr ? 'کل اصل بلز' : 'Total Actual Bills'}</div>
                    <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
                      {formatPaisaAsPkr(totalActualBillsPaisa)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface-low">
                    <div className="text-xs text-on-surface-variant">{isUr ? 'کل تخمینی بلز' : 'Total Estimated'}</div>
                    <div className="font-headline font-bold text-base text-primary tabular-nums mt-0.5" dir="ltr">
                      {formatPaisaAsPkr(totalEstimatedBillsPaisa)}
                    </div>
                  </div>
                </div>

                {/* Simple Trend Bars */}
                {meterBills.length > 0 && (
                  <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2 border-b border-outline-variant pb-2" dir="ltr">
                    {[...meterBills].slice(0, 6).reverse().map((b) => (
                      <div key={b.id} className="flex flex-col items-center justify-end h-full gap-1">
                        <div className="flex items-end justify-center gap-1 h-20 w-full">
                          <div
                            className="w-3 rounded-t-sm bg-primary"
                            style={{ height: `${Math.max(8, Math.round((b.actualBillPaisa / maxBillPaisa) * 100))}%` }}
                            title={`Actual ${formatPaisaAsPkr(b.actualBillPaisa)}`}
                          />
                          {b.estimatedChargePaisa ? (
                            <div
                              className="w-3 rounded-t-sm"
                              style={{
                                backgroundColor: '#c59b27',
                                height: `${Math.max(8, Math.round((b.estimatedChargePaisa / maxBillPaisa) * 100))}%`,
                              }}
                              title={`Est ${formatPaisaAsPkr(b.estimatedChargePaisa)}`}
                            />
                          ) : null}
                        </div>
                        <span className="text-[10px] text-on-surface-variant">{b.billingMonth.slice(2)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {meterBills.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">
                    {isUr ? 'کوئی تاریخی بل موجود نہیں۔ اوپر سے بل شامل کریں یا CSV درآمد کریں۔' : 'No bills recorded yet. Add a bill or import CSV (month,units,amount_pkr).'}
                  </p>
                ) : (
                  <ul className="divide-y divide-outline-variant">
                    {meterBills.map((b) => (
                      <li key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-on-surface">
                            {b.billingMonth} · {b.unitsBilled} kWh
                          </div>
                          <div className="text-xs text-on-surface-variant tabular-nums">
                            {b.estimatedChargePaisa
                              ? `${isUr ? 'تخمینہ' : 'Est'}: ${formatPaisaAsPkr(b.estimatedChargePaisa)} · `
                              : ''}
                            {b.tariffVersion ? `${b.tariffVersion} · ` : ''}
                            {b.source}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-headline font-bold text-sm text-on-surface tabular-nums" dir="ltr">
                            {formatPaisaAsPkr(b.actualBillPaisa)}
                          </span>
                          {b.status === 'paid' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {isUr ? 'ادا شدہ' : 'Paid'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarkBillPaid(b)}
                              className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                            >
                              {isUr ? 'ادا کریں' : 'Mark Paid'}
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 3: TARIFF VERSIONS */}
      {tab === 'tariffs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveTariff}
            className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3"
          >
            <h3 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'نیا ٹیرف ورژن شامل کریں' : 'Add Verified Tariff Version'}
            </h3>
            <p className="text-xs text-on-surface-variant">
              {isUr
                ? 'اپنے تازہ ترین بل یا NEPRA نوٹیفکیشن سے اصل سلیب ریٹ درج کریں۔ ایپ کوئی فرضی ریٹ فرض نہیں کرتی۔'
                : 'Enter exact slab rates from your latest bill or NEPRA notification. KharchaPK never invents current tariffs.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tProvider}
                onChange={(e) => setTProvider(e.target.value as ElectricityDisco)}
                className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm"
              >
                {ALL_PAKISTAN_DISCOS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                required
                placeholder={isUr ? 'ورژن (مثلاً FY26-Q2)' : 'Version (e.g. FY26-Q2)'}
                value={tVersion}
                onChange={(e) => setTVersion(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="date" dir="ltr" value={tEffDate} onChange={(e) => setTEffDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs" />
              <select value={tCat} onChange={(e) => setTCat(e.target.value as ConsumerCategory)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs">
                <option value="domestic">Domestic</option>
                <option value="commercial">Commercial</option>
              </select>
              <select value={tProt} onChange={(e) => setTProt(e.target.value as ProtectionStatus)} className="rounded-xl bg-surface-low border border-outline-variant px-2 py-2 text-xs">
                <option value="non_protected">Non-Protected</option>
                <option value="protected">Protected</option>
                <option value="lifeline">Lifeline</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.01" required dir="ltr" placeholder="0–100 PKR" value={tSlab1Rate} onChange={(e) => setTSlab1Rate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.01" dir="ltr" placeholder="101–200 PKR" value={tSlab2Rate} onChange={(e) => setTSlab2Rate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.01" dir="ltr" placeholder="201+ PKR" value={tSlab3Rate} onChange={(e) => setTSlab3Rate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" dir="ltr" placeholder="TOU Peak PKR" value={tPeakRate} onChange={(e) => setTPeakRate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.01" dir="ltr" placeholder="TOU Off-Peak PKR" value={tOffPeakRate} onChange={(e) => setTOffPeakRate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.01" dir="ltr" placeholder="Fixed PKR" value={tFixedPkr} onChange={(e) => setTFixedPkr(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.01" dir="ltr" placeholder="FCA/u PKR" value={tFca} onChange={(e) => setTFca(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.01" dir="ltr" placeholder="QTA/u PKR" value={tQta} onChange={(e) => setTQta(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.1" dir="ltr" placeholder="Duty %" value={tDutyPct} onChange={(e) => setTDutyPct(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="0.1" dir="ltr" placeholder="GST %" value={tGstPct} onChange={(e) => setTGstPct(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              <input type="number" step="1" dir="ltr" placeholder="PTV Fee PKR" value={tTvFeePkr} onChange={(e) => setTTvFeePkr(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
            </div>
            <input
              placeholder={isUr ? 'ذریعہ / نوٹیفکیشن نمبر' : 'Source / Notification ref'}
              value={tSourceNote}
              onChange={(e) => setTSourceNote(e.target.value)}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-xs"
            />
            <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
              {isUr ? 'ٹیرف محفوظ کریں' : 'Save Tariff Version'}
            </button>
          </form>

          <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'محفوظ کردہ ٹیرف ورژنز' : 'Saved Tariff Versions'} ({activeTariffs.length})
            </h3>
            {activeTariffs.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                {isUr
                  ? 'ابھی کوئی ٹیرف محفوظ نہیں۔ اپنے تازہ ترین بل سے ریٹس درج کریں تاکہ خودکار تخمینہ چلے۔'
                  : 'No tariff versions configured yet. Add rates from your official bill to unlock automatic bill estimates.'}
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {activeTariffs.map((trf) => (
                  <li key={trf.id} className="py-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">
                        {trf.provider} · {trf.tariffVersion}
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        Eff: {trf.effectiveDate} · {trf.consumerCategory} / {trf.protectionStatus} · GST {trf.gstPct}% · {trf.confidence}
                      </div>
                      <div className="text-[11px] text-on-surface-variant mt-0.5 tabular-nums" dir="ltr">
                        {trf.slabs.map((s) => `${s.minUnits}-${s.maxUnits ?? '+'}: ${formatPaisaAsPkr(s.ratePaisaPerUnit, { showDecimals: true })}`).join(' | ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date().toISOString();
                        updateDomainV2((prev) => ({
                          ...prev,
                          electricityTariffs: prev.electricityTariffs.map((x) =>
                            x.id === trf.id ? { ...x, archivedAt: now, updatedAt: now } : x
                          ),
                        }));
                      }}
                      className="text-xs text-error hover:underline"
                    >
                      {isUr ? 'ہٹائیں' : 'Archive'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: UNIFIED UTILITIES & SUBSCRIPTIONS */}
      {tab === 'utilities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'یوٹیلٹی اور انٹرنیٹ اکاؤنٹس' : 'Utility & Internet Accounts'} ({activeUtilities.length})
            </h3>
            <form onSubmit={handleAddUtility} className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-low">
              <select value={uService} onChange={(e) => setUService(e.target.value as UtilityServiceType)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs">
                <option value="internet">Internet (ISP)</option>
                <option value="electricity">Electricity</option>
                <option value="gas">Gas</option>
                <option value="water">Water / WASA</option>
                <option value="mobile_package">Mobile Package</option>
                <option value="cable_tv">Cable TV</option>
                <option value="landline">Landline</option>
              </select>
              <input placeholder="Provider (PTCL, Nayatel, SSGC...)" value={uProvider} onChange={(e) => setUProvider(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs" list="pk-isps" />
              <datalist id="pk-isps">
                {PAKISTAN_ISP_PROVIDERS.map((p) => <option key={p} value={p} />)}
              </datalist>
              <input required placeholder={isUr ? 'اکاؤنٹ عنوان' : 'Account title'} value={uTitle} onChange={(e) => setUTitle(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs" />
              <input placeholder="Ref / Consumer ID" dir="ltr" value={uRef} onChange={(e) => setURef(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums" />
              <input type="number" min="0" placeholder="Monthly PKR" dir="ltr" value={uAmount} onChange={(e) => setUAmount(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums" />
              <div className="flex gap-2">
                <input type="number" min="1" max="28" dir="ltr" value={uDueDay} onChange={(e) => setUDueDay(e.target.value)} className="w-16 rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums" />
                <button type="submit" className="flex-1 rounded-lg bg-primary text-on-primary text-xs font-semibold">{isUr ? 'شامل کریں' : 'Add'}</button>
              </div>
            </form>
            <ul className="divide-y divide-outline-variant">
              {activeUtilities.map((u) => (
                <li key={u.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-sm text-on-surface">{u.accountTitle}</div>
                    <div className="text-on-surface-variant capitalize">
                      {u.serviceType.replace('_', ' ')} · {u.provider} {u.referenceNumber ? `· #${u.referenceNumber}` : ''} · Due {u.dueDayOfMonth}
                    </div>
                  </div>
                  <span className="font-headline font-semibold text-sm tabular-nums" dir="ltr">
                    {formatPaisaAsPkr(u.usualAmountPaisa)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-on-surface-variant bg-surface-low rounded-xl p-2.5">
              {isUr
                ? 'نوٹ: براہِ راست آن لائن بل ادائیگی صرف مجاز پیمنٹ پرووائیڈر کنکشن کے بعد دستیاب ہوگی۔ یہاں ادائیگی کے ریکارڈ اور یاد دہانیاں منظم ہوتی ہیں۔'
                : 'Note: Direct utility payment initiation requires an authorized payment provider integration. KharchaPK tracks references, reminders, and payment history.'}
            </p>
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-headline font-bold text-base text-on-surface">
              {isUr ? 'سبسکرپشنز اور سٹریمنگ' : 'Subscriptions & Streaming'} ({activeSubs.length})
            </h3>
            <form onSubmit={handleAddSub} className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-low">
              <input required placeholder={isUr ? 'عنوان (مثلاً YouTube Premium)' : 'Title (e.g. YouTube Premium)'} value={subTitle} onChange={(e) => setSubTitle(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs" />
              <input placeholder={isUr ? 'پرووائیڈر' : 'Provider'} value={subProvider} onChange={(e) => setSubProvider(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs" />
              <input type="number" required min="1" dir="ltr" placeholder="Amount PKR" value={subAmt} onChange={(e) => setSubAmt(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs tabular-nums" />
              <select value={subCycle} onChange={(e) => setSubCycle(e.target.value as 'monthly' | 'quarterly' | 'yearly')} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs">
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
              <input type="date" dir="ltr" value={subDueDate} onChange={(e) => setSubDueDate(e.target.value)} className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-1.5 text-xs" />
              <button type="submit" className="rounded-lg bg-primary text-on-primary text-xs font-semibold">{isUr ? 'محفوظ کریں' : 'Add Subscription'}</button>
            </form>
            {activeSubs.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                {isUr ? 'کوئی سبسکرپشن شامل نہیں کی گئی۔' : 'No subscriptions tracked yet.'}
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {activeSubs.map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">{s.title}</div>
                      <div className="text-on-surface-variant capitalize">
                        {s.provider} · {s.billingCycle} · Next {formatShortDate(s.nextDueDate)}
                      </div>
                    </div>
                    <span className="font-headline font-semibold text-sm tabular-nums" dir="ltr">
                      {formatPaisaAsPkr(s.amountPaisa)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
