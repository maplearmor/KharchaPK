import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  MessageSquareText,
  X,
  Plus,
  Car,
  Bike,
  Zap,
  Flame,
  Bus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FamilyMember, ProvinceCode, VehicleType } from '../types/kharcha';
import { PROVINCE_LIST, PROVINCIAL_MATRIX } from '../data/provinces';
import { formatPkr } from '../utils/hijri';

const STEP_TITLES_EN = [
  'Basics & Permissions',
  'Location & Province',
  'Family & Sehat Card',
  'Vehicles & Garage',
  'Financial Wallets',
  'Income & Budget',
  'Fixed Bills & BC',
];

const STEP_TITLES_UR = [
  'بنیادی ترتیبات',
  'صوبہ اور یوٹیلٹیز',
  'خاندان اور صحت کارڈ',
  'گاڑیاں اور بائیک',
  'مالی والٹس',
  'آمدنی اور بجٹ',
  'ماہانہ بل اور کمیٹی',
];

const WALLET_OPTIONS = [
  'Cash in Hand',
  'HBL',
  'Meezan Bank',
  'JazzCash',
  'EasyPaisa',
  'SadaPay',
  'NayaPay',
  'UBL / Alfalah',
];

interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ open, onClose }) => {
  const { state, applyWizardSetup, updateSettings } = useStore();
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(false);

  // Step 1
  const [language, setLanguage] = useState<'en' | 'ur'>(state.settings.language);
  const [biometricEnabled, setBiometricEnabled] = useState(state.settings.biometricEnabled);
  const [smsAutoParseEnabled, setSmsAutoParseEnabled] = useState(state.settings.smsAutoParseEnabled);

  // Step 2
  const [provinceCode, setProvinceCode] = useState<ProvinceCode>(state.settings.provinceCode);

  // Step 3 — Clean starter profile (user can add family members manually)
  const [members, setMembers] = useState<Omit<FamilyMember, 'id'>[]>([
    { name: 'Self', age: 30, relation: 'self', sehatCard: true },
  ]);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newRel, setNewRel] = useState<FamilyMember['relation']>('child');
  const [newSehat, setNewSehat] = useState(true);

  // Step 4 — Start empty so user adds their own vehicles
  const [vehicles, setVehicles] = useState<{ type: VehicleType; make: string; model: string; year: number }[]>([]);
  const [vType, setVType] = useState<VehicleType>('car');
  const [vMake, setVMake] = useState('');
  const [vModel, setVModel] = useState('');
  const [vYear, setVYear] = useState('2024');

  // Step 5
  const [selectedWallets, setSelectedWallets] = useState<string[]>([
    'Cash in Hand',
    'Meezan Bank',
    'JazzCash',
  ]);

  // Step 6 — Start income & budgets at 0 for manual entry
  const [income, setIncome] = useState(0);
  const [savePct, setSavePct] = useState(20);

  // Step 7 — Start fixed bills unchecked & 0 so new profile begins at PKR 0
  const [includeRent, setIncludeRent] = useState(false);
  const [rentAmt, setRentAmt] = useState(0);
  const [includeInternet, setIncludeInternet] = useState(false);
  const [netAmt, setNetAmt] = useState(0);
  const [includeCommittee, setIncludeCommittee] = useState(false);
  const [bcAmt, setBcAmt] = useState(0);

  if (!open) return null;

  const isUr = language === 'ur';
  const stepTitles = isUr ? STEP_TITLES_UR : STEP_TITLES_EN;
  const prov = PROVINCIAL_MATRIX[provinceCode];
  const savingsGoal = Math.round((income * savePct) / 100);
  const monthlyCap = Math.max(0, income - savingsGoal);
  const dailyLimit = Math.round(monthlyCap / 30);

  const toggleWallet = (name: string) => {
    setSelectedWallets((prev) =>
      prev.includes(name) ? prev.filter((w) => w !== name) : [...prev, name]
    );
  };

  const handleFinish = () => {
    applyWizardSetup({
      language,
      biometricEnabled,
      smsAutoParseEnabled,
      provinceCode,
      familyMembers: members,
      vehicles,
      selectedWallets,
      monthlyIncomePkr: income,
      targetSavingsPct: savePct,
      includeRent,
      rentAmountPkr: rentAmt,
      includeInternet,
      internetAmountPkr: netAmt,
      includeCommittee,
      committeeAmountPkr: bcAmt,
    });
    setCompleted(true);
  };

  const handleClose = () => {
    setCompleted(false);
    setStep(1);
    onClose();
  };

  const pct = completed ? 100 : Math.round((step / 7) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        dir={isUr ? 'rtl' : 'ltr'}
        aria-label={isUr ? 'خرچہ پی کے نیا پروفائل سیٹ اپ' : 'KharchaPK New Profile Setup Wizard'}
        className="w-full max-w-2xl h-full sm:h-auto sm:max-h-[90vh] bg-surface sm:rounded-2xl border border-outline-variant flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-surface-lowest border-b border-outline-variant flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/icon.svg"
                alt="KharchaPK logo"
                className="w-10 h-10 rounded-xl shrink-0 shadow-sm object-cover"
              />
              <div className="min-w-0">
                <h2 className="font-headline font-bold text-lg text-on-surface leading-tight truncate">
                  {isUr ? 'نیا پروفائل سیٹ اپ' : 'Create New Profile'}
                </h2>
                <p className="text-xs text-primary font-medium truncate">
                  {completed
                    ? isUr
                      ? 'سیٹ اپ مکمل · اخراجات PKR 0 سے شروع ہیں'
                      : 'Setup Complete · Expenses & Balances Start at PKR 0'
                    : isUr
                      ? `مرحلہ ${step} از 7 · ${stepTitles[step - 1]}`
                      : `Step ${step} of 7 · ${stepTitles[step - 1]}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-on-surface-variant tabular-nums">{pct}%</span>
              <button
                type="button"
                onClick={handleClose}
                aria-label={isUr ? 'بند کریں' : 'Close wizard'}
                className="w-9 h-9 rounded-full bg-surface-low flex items-center justify-center text-on-surface hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>

          {!completed && (
            <div className="grid grid-cols-7 gap-1.5">
              {stepTitles.map((title, i) => (
                <button
                  key={title}
                  type="button"
                  title={title}
                  onClick={() => setStep(i + 1)}
                  className={`h-1.5 rounded-full transition-colors ${
                    i + 1 <= step ? 'bg-primary' : 'bg-surface-highest'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {completed ? (
            <div className="p-6 rounded-2xl bg-secondary-container text-on-secondary-container flex flex-col items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-headline font-bold text-2xl">
                {isUr ? 'آپ کا نیا پروفائل تیار ہے' : 'Your New Profile is Ready'}
              </h3>
              <p className="text-sm leading-relaxed">
                {isUr ? (
                  <>
                    <strong>{prov.urduName}</strong> کے لیے تمام اخراجات، والٹ بیلنس اور پچھلا ریکارڈ{' '}
                    <strong dir="ltr">PKR 0</strong> کر دیا گیا ہے۔ اب آپ اپنے اصل اخراجات خود درج کر سکتے ہیں۔
                  </>
                ) : (
                  <>
                    Your fresh profile for <strong>{prov.name}</strong> has been created with{' '}
                    <strong>{members.length} family member(s)</strong>,{' '}
                    <strong>{selectedWallets.length} wallet(s)</strong>, and all expenses &amp; wallet
                    balances set to <strong dir="ltr">PKR 0</strong> so you can add and track your real
                    entries manually.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-2 px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:opacity-95"
              >
                {isUr ? 'ڈیش بورڈ کھولیں' : 'Open Dashboard'}
              </button>
            </div>
          ) : (
            <>
              {step === 1 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'خرچہ پی کے میں خوش آمدید' : 'Welcome to KharchaPK'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'نئے پروفائل میں تمام اخراجات اور بیلنس PKR 0 سے شروع ہوں گے تاکہ آپ خود اپنے حساب کتاب درج کریں۔'
                        : 'Creating a new profile sets all expenses and wallet balances to PKR 0 so you can track manually.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { code: 'en', label: 'English', sub: 'LTR · Default' },
                      { code: 'ur', label: 'اردو', sub: 'RTL · دائیں سے بائیں' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLanguage(opt.code);
                          updateSettings({ language: opt.code });
                        }}
                        className={`p-4 rounded-xl border text-start transition-colors ${
                          language === opt.code
                            ? 'border-primary bg-secondary-container text-on-secondary-container'
                            : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-low'
                        }`}
                      >
                        <div className="font-semibold text-base">{opt.label}</div>
                        <div className="text-xs opacity-80 mt-0.5">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl bg-surface-lowest border border-outline-variant divide-y divide-outline-variant">
                    <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                      <div className="flex items-start gap-3">
                        <Fingerprint className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-sm text-on-surface">
                            {isUr ? 'بائیومیٹرک ایپ لاک' : 'Biometric App Lock'}
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            {isUr
                              ? 'ایپ کھولتے وقت فنگرپرنٹ یا فیس آئی ڈی لاک۔'
                              : 'Require Fingerprint or Face ID when opening KharchaPK.'}
                          </div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={biometricEnabled}
                        onChange={(e) => setBiometricEnabled(e.target.checked)}
                        className="accent-primary w-5 h-5 shrink-0"
                      />
                    </label>
                    <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                      <div className="flex items-start gap-3">
                        <MessageSquareText className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-sm text-on-surface">
                            {isUr ? 'بینک اور والیٹ SMS ریڈر' : 'Bank & Wallet SMS Reader'}
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            {isUr
                              ? 'HBL، Meezan، Alfalah، UBL، JazzCash اور EasyPaisa الرٹس آف لائن پڑھیں۔'
                              : 'Auto-parse HBL, Meezan, Alfalah, UBL, JazzCash & EasyPaisa offline.'}
                          </div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={smsAutoParseEnabled}
                        onChange={(e) => setSmsAutoParseEnabled(e.target.checked)}
                        className="accent-primary w-5 h-5 shrink-0"
                      />
                    </label>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'آپ کس صوبے میں رہتے ہیں؟' : 'Where do you live?'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'صوبہ منتخب کرنے سے بجلی، گیس، پانی، ٹرانسپورٹ اور گروسری کمپنیاں سیٹ ہو جائیں گی۔'
                        : 'Selecting your province auto-configures electricity DISCOs, gas, water, transit, telecom, and groceries.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {PROVINCE_LIST.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setProvinceCode(p.code)}
                        className={`p-3.5 rounded-xl border text-start transition-colors ${
                          provinceCode === p.code
                            ? 'border-primary bg-secondary-container text-on-secondary-container'
                            : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-low'
                        }`}
                      >
                        <div className="font-semibold text-sm">{isUr ? p.urduName : p.shortName}</div>
                        <div className="text-xs opacity-80 mt-0.5">
                          {p.electricityDiscos[0]} · {p.gasCompanies[0].split(' ')[0]}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-2 text-xs">
                    <div className="font-semibold text-sm text-on-surface">
                      {isUr ? `${prov.urduName} کی سہولیات` : `Auto-Configured for ${prov.name}`}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                        <Zap className="w-3.5 h-3.5 text-primary" /> {isUr ? 'بجلی' : 'DISCOs'}
                      </span>
                      <span className="font-medium text-on-surface text-end">{prov.electricityDiscos.join(', ')}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                        <Flame className="w-3.5 h-3.5 text-primary" /> {isUr ? 'گیس' : 'Gas'}
                      </span>
                      <span className="font-medium text-on-surface text-end">{prov.gasCompanies.join(', ')}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                        <Bus className="w-3.5 h-3.5 text-primary" /> {isUr ? 'ٹرانسپورٹ' : 'Transit'}
                      </span>
                      <span className="font-medium text-on-surface text-end">{prov.transport.slice(0, 3).join(', ')}</span>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'خاندان کے افراد' : 'Household Members'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'میڈیکل اور صحت کارڈ کے لیے اپنے گھر کے افراد شامل کریں۔'
                        : 'Members seed your Family Medical & Sehat Sahulat Card profiles.'}
                    </p>
                  </div>
                  <ul className="rounded-xl bg-surface-lowest border border-outline-variant divide-y divide-outline-variant">
                    {members.map((m, idx) => (
                      <li key={`${m.name}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={m.name}
                              onChange={(e) =>
                                setMembers((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                                )
                              }
                              className="w-40 rounded-lg bg-surface-low px-2 py-1 text-sm font-semibold text-on-surface"
                            />
                            <span className="text-xs text-on-surface-variant capitalize">
                              ({m.relation}) · {m.age}
                            </span>
                          </div>
                          <div className="text-xs text-primary mt-0.5">
                            {m.sehatCard
                              ? isUr ? 'صحت سہولت کارڈ فعال' : 'Sehat Sahulat Card Active'
                              : isUr ? 'نجی / جیب سے' : 'Private / Out-of-Pocket'}
                          </div>
                        </div>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => setMembers((prev) => prev.filter((_, i) => i !== idx))}
                            className="w-8 h-8 rounded-full bg-surface-low flex items-center justify-center text-on-surface-variant hover:text-error"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="p-4 rounded-xl bg-surface-low grid grid-cols-2 sm:grid-cols-4 gap-2 items-center">
                    <input
                      type="text"
                      placeholder={isUr ? 'نام' : 'Name'}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="col-span-2 rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder={isUr ? 'عمر' : 'Age'}
                      value={newAge}
                      onChange={(e) => setNewAge(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
                      dir="ltr"
                    />
                    <select
                      value={newRel}
                      onChange={(e) => setNewRel(e.target.value as FamilyMember['relation'])}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-2 text-sm"
                    >
                      <option value="child">{isUr ? 'بچہ' : 'Child'}</option>
                      <option value="wife">{isUr ? 'اہلیہ' : 'Wife'}</option>
                      <option value="parent">{isUr ? 'والدین' : 'Parent'}</option>
                      <option value="sibling">{isUr ? 'بہن/بھائی' : 'Sibling'}</option>
                    </select>
                    <label className="col-span-2 inline-flex items-center gap-2 text-xs font-medium text-on-surface">
                      <input type="checkbox" checked={newSehat} onChange={(e) => setNewSehat(e.target.checked)} className="accent-primary" />
                      {isUr ? 'صحت سہولت کارڈ ہے' : 'Has Sehat Sahulat Card'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newName.trim()) return;
                        setMembers((prev) => [
                          ...prev,
                          { name: newName.trim(), age: Number(newAge) || 6, relation: newRel, sehatCard: newSehat },
                        ]);
                        setNewName('');
                        setNewAge('');
                      }}
                      className="col-span-2 justify-self-end inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" /> {isUr ? 'فرد شامل کریں' : 'Add Member'}
                    </button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'گاڑیاں اور پیٹرول ٹریکر' : 'Vehicles & Fuel Tracker'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'اختیاری: اپنی گاڑی یا موٹر سائیکل شامل کریں (یا بعد میں شامل کریں)۔'
                        : 'Optional: Add your cars or bikes to track mileage (km/L) and maintenance logs.'}
                    </p>
                  </div>
                  {vehicles.length > 0 ? (
                    <ul className="rounded-xl bg-surface-lowest border border-outline-variant divide-y divide-outline-variant">
                      {vehicles.map((v, idx) => (
                        <li key={`${v.make}-${v.model}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {v.type === 'bike' ? <Bike className="w-5 h-5 text-primary" /> : <Car className="w-5 h-5 text-primary" />}
                            <div>
                              <div className="text-sm font-semibold text-on-surface">
                                {v.make} {v.model} · {v.year}
                              </div>
                              <div className="text-xs text-on-surface-variant capitalize">{v.type} · Petrol</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVehicles((prev) => prev.filter((_, i) => i !== idx))}
                            className="w-8 h-8 rounded-full bg-surface-low flex items-center justify-center text-on-surface-variant hover:text-error"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-4 rounded-xl bg-surface-low text-xs text-on-surface-variant text-center">
                      {isUr ? 'ابھی کوئی گاڑی شامل نہیں کی گئی۔' : 'No vehicles added yet. You can add one below or skip this step.'}
                    </div>
                  )}
                  <div className="p-4 rounded-xl bg-surface-low grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <select
                      value={vType}
                      onChange={(e) => setVType(e.target.value as VehicleType)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-2 text-sm"
                    >
                      <option value="car">{isUr ? 'کار' : 'Car'}</option>
                      <option value="bike">{isUr ? 'بائیک' : 'Bike'}</option>
                      <option value="rickshaw">{isUr ? 'رکشہ' : 'Rickshaw'}</option>
                    </select>
                    <input
                      type="text"
                      placeholder={isUr ? 'کمپنی (Suzuki)' : 'Make (Suzuki)'}
                      value={vMake}
                      onChange={(e) => setVMake(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder={isUr ? 'ماڈل (Alto)' : 'Model (Alto)'}
                      value={vModel}
                      onChange={(e) => setVModel(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder={isUr ? 'سال' : 'Year'}
                      value={vYear}
                      onChange={(e) => setVYear(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!vMake.trim() || !vModel.trim()) return;
                        setVehicles((prev) => [
                          ...prev,
                          { type: vType, make: vMake.trim(), model: vModel.trim(), year: Number(vYear) || 2024 },
                        ]);
                        setVMake('');
                        setVModel('');
                      }}
                      className="col-span-2 sm:col-span-4 justify-self-end inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" /> {isUr ? 'گاڑی شامل کریں' : 'Add Vehicle'}
                    </button>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'آپ کے والٹس اور بینک' : 'Where do you keep your money?'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'تمام منتخب والٹس PKR 0 بیلنس سے شروع ہوں گے۔'
                        : 'Select active Pakistani wallets and banks. All balances start at PKR 0.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {WALLET_OPTIONS.map((name) => {
                      const active = selectedWallets.includes(name);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => toggleWallet(name)}
                          className={`p-3.5 rounded-xl border text-start font-semibold text-sm transition-colors ${
                            active
                              ? 'border-primary bg-secondary-container text-on-secondary-container'
                              : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-low'
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs font-medium text-primary">
                    {isUr
                      ? `${selectedWallets.length} والٹ منتخب`
                      : `${selectedWallets.length} active wallet${selectedWallets.length === 1 ? '' : 's'} selected.`}
                  </p>
                </div>
              )}

              {step === 6 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'ماہانہ آمدنی اور بچت' : 'Monthly Income & Savings'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'صفر رہنے دیں یا اپنی ماہانہ آمدنی لکھیں تاکہ روزانہ بجٹ خودکار حساب ہو۔'
                        : 'Enter your monthly income (or leave at 0 and update anytime in Settings).'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-surface-lowest border border-outline-variant flex flex-col gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-on-surface-variant">
                        {isUr ? 'ماہانہ گھریلو آمدنی (PKR)' : 'Monthly Household Income (PKR)'}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="5000"
                        value={income}
                        onChange={(e) => setIncome(Math.max(0, Number(e.target.value) || 0))}
                        className="rounded-xl bg-surface-low border border-outline-variant px-3.5 py-2.5 text-lg font-mono font-semibold tabular-nums"
                        dir="ltr"
                      />
                    </label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-on-surface-variant">{isUr ? 'بچت کا ہدف' : 'Target Savings Rate'}</span>
                        <span className="text-primary tabular-nums">{savePct}%</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {[10, 20, 30, 40].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setSavePct(p)}
                            className={`py-2 rounded-full border text-xs font-semibold tabular-nums ${
                              savePct === p
                                ? 'border-primary bg-secondary-container text-on-secondary-container'
                                : 'border-outline-variant bg-surface-low text-on-surface'
                            }`}
                          >
                            {p}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="p-5 rounded-xl bg-primary text-on-primary flex flex-col gap-2">
                    <span className="text-xs opacity-80">
                      {isUr ? 'حساب شدہ بجٹ کی حدود' : 'Calculated Baseline Limits'}
                    </span>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm">{isUr ? 'روزانہ خرچ کی حد' : 'Daily Expense Limit'}</span>
                      <span className="font-headline font-bold text-2xl tabular-nums" dir="ltr">{formatPkr(dailyLimit)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs opacity-90 pt-2 border-t border-white/20">
                      <span>{isUr ? 'ماہانہ خرچ کی حد' : 'Monthly Spend Cap'}</span>
                      <span className="font-mono tabular-nums" dir="ltr">{formatPkr(monthlyCap)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs opacity-90">
                      <span>{isUr ? 'ماہانہ بچت کا ہدف' : 'Monthly Savings Goal'}</span>
                      <span className="font-mono tabular-nums" dir="ltr">{formatPkr(savingsGoal)}</span>
                    </div>
                  </div>
                </div>
              )}

              {step === 7 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-headline font-bold text-xl text-on-surface">
                      {isUr ? 'ماہانہ مستقل بل اور کمیٹی (BC)' : 'Fixed Bills & Committee (BC)'}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {isUr
                        ? 'اختیاری: اگر آپ چاہیں تو بل فعال کر کے رقم لکھیں، ورنہ تمام اخراجات صفر رہیں گے۔'
                        : 'Optional: enable only the commitments you want to pre-add. Otherwise everything starts at PKR 0.'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-lowest border border-outline-variant divide-y divide-outline-variant">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-on-surface">{isUr ? 'مکان کرایہ' : 'House Rent'}</div>
                        <input
                          type="number"
                          min="0"
                          disabled={!includeRent}
                          value={rentAmt}
                          onChange={(e) => setRentAmt(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 w-32 rounded-lg bg-surface-low border border-outline-variant px-2 py-1 text-xs font-mono tabular-nums disabled:opacity-50"
                          dir="ltr"
                        />
                      </div>
                      <input type="checkbox" checked={includeRent} onChange={(e) => setIncludeRent(e.target.checked)} className="accent-primary w-5 h-5" />
                    </div>
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-on-surface">
                          {isUr ? 'فائبر انٹرنیٹ (StormFiber / PTCL)' : 'Fiber Internet (StormFiber / PTCL)'}
                        </div>
                        <input
                          type="number"
                          min="0"
                          disabled={!includeInternet}
                          value={netAmt}
                          onChange={(e) => setNetAmt(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 w-32 rounded-lg bg-surface-low border border-outline-variant px-2 py-1 text-xs font-mono tabular-nums disabled:opacity-50"
                          dir="ltr"
                        />
                      </div>
                      <input type="checkbox" checked={includeInternet} onChange={(e) => setIncludeInternet(e.target.checked)} className="accent-primary w-5 h-5" />
                    </div>
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-on-surface">
                          {isUr ? 'کمیٹی (BC) ماہانہ قسط' : 'Active Committee (BC) Installment'}
                        </div>
                        <input
                          type="number"
                          min="0"
                          disabled={!includeCommittee}
                          value={bcAmt}
                          onChange={(e) => setBcAmt(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 w-32 rounded-lg bg-surface-low border border-outline-variant px-2 py-1 text-xs font-mono tabular-nums disabled:opacity-50"
                          dir="ltr"
                        />
                      </div>
                      <input type="checkbox" checked={includeCommittee} onChange={(e) => setIncludeCommittee(e.target.checked)} className="accent-primary w-5 h-5" />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!completed && (
          <div className="px-5 py-3.5 bg-surface-lowest border-t border-outline-variant flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container"
              >
                <ArrowLeft className="w-4 h-4" /> {isUr ? 'پیچھے' : 'Back'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-full text-sm font-semibold text-on-surface-variant hover:bg-surface-container"
              >
                {isUr ? 'منسوخ' : 'Cancel'}
              </button>
            )}
            <button
              type="button"
              onClick={() => (step === 7 ? handleFinish() : setStep((s) => s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:opacity-95"
            >
              <span>
                {step === 7
                  ? isUr ? 'نیا پروفائل بنائیں' : 'Create Profile'
                  : isUr ? 'اگلا مرحلہ' : 'Next Step'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
