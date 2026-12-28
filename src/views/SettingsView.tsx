import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Car,
  FileJson,
  FileSpreadsheet,
  Fingerprint,
  MapPin,
  MessageSquareText,
  Moon,
  Printer,
  RotateCcw,
  Scale,
  Sparkles,
  Sun,
  Type,
  Upload,
  Wallet,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PROVINCE_LIST, PROVINCIAL_MATRIX } from '../data/provinces';
import { NavRoute } from '../types/kharcha';
import { downloadTextFile, formatPkr, toCsv, todayIso } from '../utils/hijri';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsViewProps {
  onOpenWizard: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenWizard, onNavigate }) => {
  const { state, t, updateSettings, importStateJson, resetAllData, notify } = useStore();
  const { settings } = state;
  const prov = PROVINCIAL_MATRIX[settings.provinceCode];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [householdName, setHouseholdName] = useState(settings.householdName);
  const [monthlyIncome, setMonthlyIncome] = useState(String(settings.monthlyIncomePkr));
  const [targetSavingsPct, setTargetSavingsPct] = useState(String(settings.targetSavingsPct));
  const [dailyLimit, setDailyLimit] = useState(String(settings.dailyLimitPkr));
  const [monthlyBudget, setMonthlyBudget] = useState(String(settings.monthlyBudgetPkr));
  const [autoDeriveBudget, setAutoDeriveBudget] = useState(true);

  useEffect(() => {
    setHouseholdName(settings.householdName);
    setMonthlyIncome(String(settings.monthlyIncomePkr));
    setTargetSavingsPct(String(settings.targetSavingsPct));
    setDailyLimit(String(settings.dailyLimitPkr));
    setMonthlyBudget(String(settings.monthlyBudgetPkr));
  }, [
    settings.householdName,
    settings.monthlyIncomePkr,
    settings.targetSavingsPct,
    settings.dailyLimitPkr,
    settings.monthlyBudgetPkr,
  ]);

  const deriveFromIncome = (incomeVal: number, pctVal: number) => {
    const cleanIncome = Math.max(0, incomeVal);
    const cleanPct = Math.max(0, Math.min(80, pctVal));
    const derivedBudget = Math.max(0, Math.round(cleanIncome * (1 - cleanPct / 100)));
    const derivedDaily = Math.max(0, Math.round(derivedBudget / 30));
    return { cleanIncome, cleanPct, derivedBudget, derivedDaily };
  };

  const handleIncomeChange = (raw: string) => {
    setMonthlyIncome(raw);
    if (autoDeriveBudget) {
      const { derivedBudget, derivedDaily } = deriveFromIncome(
        Number(raw) || 0,
        Number(targetSavingsPct) || 0
      );
      setMonthlyBudget(String(derivedBudget));
      setDailyLimit(String(derivedDaily));
    }
  };

  const handleSavingsPctChange = (raw: string) => {
    setTargetSavingsPct(raw);
    if (autoDeriveBudget) {
      const { derivedBudget, derivedDaily } = deriveFromIncome(
        Number(monthlyIncome) || 0,
        Number(raw) || 0
      );
      setMonthlyBudget(String(derivedBudget));
      setDailyLimit(String(derivedDaily));
    }
  };

  const handleApplyAutoCalc = () => {
    const { derivedBudget, derivedDaily } = deriveFromIncome(
      Number(monthlyIncome) || 0,
      Number(targetSavingsPct) || 0
    );
    setAutoDeriveBudget(true);
    setMonthlyBudget(String(derivedBudget));
    setDailyLimit(String(derivedDaily));
  };

  const saveBudgetProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const { cleanIncome, cleanPct, derivedBudget, derivedDaily } = deriveFromIncome(
      Number(monthlyIncome) || 0,
      Number(targetSavingsPct) || 0
    );
    const parsedBudget = Number(monthlyBudget);
    const parsedDaily = Number(dailyLimit);
    const budget = autoDeriveBudget
      ? derivedBudget
      : Number.isFinite(parsedBudget) && parsedBudget >= 0
        ? Math.round(parsedBudget)
        : derivedBudget;
    const daily = autoDeriveBudget
      ? derivedDaily
      : Number.isFinite(parsedDaily) && parsedDaily >= 0
        ? Math.round(parsedDaily)
        : Math.round(budget / 30);

    updateSettings({
      householdName: householdName.trim() || settings.householdName,
      monthlyIncomePkr: cleanIncome,
      targetSavingsPct: cleanPct,
      monthlyBudgetPkr: budget,
      dailyLimitPkr: daily,
    });
    notify(
      settings.language === 'ur'
        ? `محفوظ ہو گیا: آمدنی ${formatPkr(cleanIncome)} · ماہانہ بجٹ ${formatPkr(budget)} · یومیہ حد ${formatPkr(daily)}`
        : `Saved: Income ${formatPkr(cleanIncome)} · Monthly Budget ${formatPkr(budget)} · Daily Limit ${formatPkr(daily)}`
    );
  };

  const handleJsonBackup = () => {
    downloadTextFile(
      `kharchapk-backup-${todayIso()}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    notify(settings.language === 'ur' ? 'JSON بیک اپ ڈاؤن لوڈ ہو گیا۔' : 'JSON backup downloaded.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importStateJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const walletMap = Object.fromEntries(state.wallets.map((w) => [w.id, w.name]));
    const rows = state.transactions.map((tx) => ({
      Date: tx.date,
      Type: tx.type,
      Merchant: tx.merchant,
      Category: tx.category,
      AmountPKR: tx.amountPkr,
      Wallet: walletMap[tx.walletId] || tx.walletId,
      TargetWallet: tx.targetWalletId ? walletMap[tx.targetWalletId] || tx.targetWalletId : '',
      Source: tx.source,
      Notes: tx.notes || '',
    }));
    downloadTextFile(`kharchapk-ledger-${todayIso()}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
    notify(settings.language === 'ur' ? 'کھاتہ CSV میں برآمد ہو گیا۔' : 'Full ledger exported to CSV.');
  };

  const ToggleRow: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    checked: boolean;
    onChange: (next: boolean) => void;
  }> = ({ icon, title, subtitle, checked, onChange }) => (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-on-surface truncate">{title}</div>
          <div className="text-xs text-on-surface-variant">{subtitle}</div>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-primary' : 'bg-outline-variant'
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-surface-lowest shadow transition-transform ${
            checked ? 'start-5' : 'start-0.5'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header / Create New Profile */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-on-surface">
              {t('settingsTitle')}
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">
              {settings.language === 'ur' ? prov.urduName : prov.name} ·{' '}
              {prov.electricityDiscos[0]} · {prov.gasCompanies[0]} · {state.wallets.length}{' '}
              {t('walletsLabel')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWizard}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {t('runWizard')}
          </button>
        </div>

        {/* Quick jump links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={() => onNavigate('wallets')}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/60 text-start transition-colors"
          >
            <Wallet className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-on-surface truncate">{t('navWalletsFull')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vehicle')}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/60 text-start transition-colors"
          >
            <Car className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-on-surface truncate">{t('navVehicleFull')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('zakat')}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/60 text-start transition-colors"
          >
            <Scale className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-on-surface truncate">{t('navZakatFull')}</span>
          </button>
        </div>
      </section>

      {/* Install App (Android & iPhone PWA) */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5">
        <PWAInstallButton variant="card" />
      </section>

      {/* Main 2-col Preferences Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Household Budget Profile */}
        <form
          onSubmit={saveBudgetProfile}
          className="bg-surface-lowest border border-outline-variant rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-on-surface">
              {t('householdBudgetProfile')}
            </h3>
            <span className="text-xs font-medium text-primary tabular-nums" dir="ltr">
              {formatPkr(settings.monthlyIncomePkr)} / {settings.language === 'ur' ? 'ماہ' : 'mo'}
            </span>
          </div>

          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-medium text-on-surface-variant">{t('householdName')}</span>
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-surface-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-on-surface-variant">{t('monthlyIncomePkr')}</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={monthlyIncome}
                  onChange={(e) => handleIncomeChange(e.target.value)}
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-surface-low text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-on-surface-variant">{t('targetSavingsPct')}</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={targetSavingsPct}
                  onChange={(e) => handleSavingsPctChange(e.target.value)}
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-surface-low text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-low">
              <label className="inline-flex items-center gap-2 text-xs text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDeriveBudget}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setAutoDeriveBudget(next);
                    if (next) handleApplyAutoCalc();
                  }}
                  className="accent-primary w-4 h-4"
                />
                <span>{t('recalculateFromIncome')}</span>
              </label>
              <button
                type="button"
                onClick={handleApplyAutoCalc}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                {settings.language === 'ur' ? 'دوبارہ حساب لگائیں' : 'Recalculate'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-on-surface-variant">{t('monthlyBudgetCap')}</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={monthlyBudget}
                  onChange={(e) => {
                    setAutoDeriveBudget(false);
                    setMonthlyBudget(e.target.value);
                  }}
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-surface-low text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-on-surface-variant">{t('dailyLimitPkr')}</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={dailyLimit}
                  onChange={(e) => {
                    setAutoDeriveBudget(false);
                    setDailyLimit(e.target.value);
                  }}
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-surface-low text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            {t('saveBudgetTargets')}
          </button>
        </form>

        {/* Localization & Islamic Preferences */}
        <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <h3 className="font-display text-base font-bold text-on-surface">
              {t('provinceAndPreferences')}
            </h3>
          </div>

          <div>
            <div className="text-xs font-medium text-on-surface-variant mb-2">
              {t('activeProvinceLabel')}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PROVINCE_LIST.map((p) => {
                const active = settings.provinceCode === p.code;
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => {
                      updateSettings({ provinceCode: p.code });
                      notify(
                        settings.language === 'ur'
                          ? `صوبہ ${p.urduName} منتخب ہو گیا۔`
                          : `Switched region to ${p.name} (${p.electricityDiscos[0]} / ${p.gasCompanies[0]}).`
                      );
                    }}
                    className={`px-3 py-2 rounded-xl text-start transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-low text-on-surface hover:bg-secondary-container/70'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">
                      {settings.language === 'ur' ? p.urduName : p.shortName}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        active ? 'text-on-primary/80' : 'text-on-surface-variant'
                      }`}
                    >
                      {p.electricityDiscos[0]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <div className="text-xs font-medium text-on-surface-variant mb-1.5">{t('languageLabel')}</div>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ language: 'en' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.language === 'en'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  EN (LTR)
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ language: 'ur' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.language === 'ur'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  اردو (RTL)
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('typography')}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <Type className="w-3.5 h-3.5" />
                {t('typographyPreviewBtn')}
              </button>
            </div>

            <div>
              <div className="text-xs font-medium text-on-surface-variant mb-1.5">{t('appearanceLabel')}</div>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ darkMode: false })}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    !settings.darkMode
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> {t('lightMode')}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ darkMode: true })}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    settings.darkMode
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> {t('darkMode')}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-medium text-on-surface-variant mb-1.5">{t('trackingScope')}</div>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ scope: 'household' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.scope === 'household'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {t('household')}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ scope: 'personal' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.scope === 'personal'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {t('personal')}
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-on-surface-variant mb-1.5">{t('zakatFiqhMode')}</div>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ fiqhMode: 'sunni' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.fiqhMode === 'sunni'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {settings.language === 'ur' ? 'سنی 2.5%' : 'Sunni 2.5%'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ fiqhMode: 'shia' })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.fiqhMode === 'shia'
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {settings.language === 'ur' ? 'شیعہ CZ-50' : 'Shia CZ-50'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Automation & Data Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5">
          <h3 className="font-display text-base font-bold text-on-surface mb-1">
            {t('deviceSecurity')}
          </h3>
          <div className="divide-y divide-outline-variant">
            <ToggleRow
              icon={<Fingerprint className="w-4 h-4" />}
              title={t('biometricLock')}
              subtitle={t('biometricLockSub')}
              checked={settings.biometricEnabled}
              onChange={(val) => updateSettings({ biometricEnabled: val })}
            />
            <ToggleRow
              icon={<MessageSquareText className="w-4 h-4" />}
              title={t('smsAutoParseLabel')}
              subtitle={t('smsAutoParseSub')}
              checked={settings.smsAutoParseEnabled}
              onChange={(val) => updateSettings({ smsAutoParseEnabled: val })}
            />
            <ToggleRow
              icon={<Bell className="w-4 h-4" />}
              title={t('hijriAlertsLabel')}
              subtitle={t('hijriAlertsSub')}
              checked={settings.hijriAlertsEnabled}
              onChange={(val) => updateSettings({ hijriAlertsEnabled: val })}
            />
          </div>
        </section>

        <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-on-surface">
              {t('backupAndExports')}
            </h3>
            <p className="text-xs text-on-surface-variant mt-1">
              {t('backupSub')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleJsonBackup}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/70 text-xs font-semibold text-on-surface transition-colors"
            >
              <FileJson className="w-4 h-4 text-primary" />
              {t('backupJson')}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/70 text-xs font-semibold text-on-surface transition-colors"
            >
              <Upload className="w-4 h-4 text-primary" />
              {t('restoreJson')}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/70 text-xs font-semibold text-on-surface transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-primary" />
              {t('exportCsv')}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/70 text-xs font-semibold text-on-surface transition-colors"
            >
              <Printer className="w-4 h-4 text-primary" />
              {t('printPdf')}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={resetAllData}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-error-container text-error text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('resetSampleData')}
          </button>
        </section>
      </div>
    </div>
  );
};
