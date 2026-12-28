import React, { useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Calendar,
  Car,
  GraduationCap,
  HeartPulse,
  Home,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Scale,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sun,
  Type,
  Users,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { PROVINCIAL_MATRIX } from './data/provinces';
import { formatHijriShort } from './utils/hijri';
import { NavRoute, Transaction, TransactionType } from './types/kharcha';
import { DashboardView } from './views/DashboardView';
import { ElectricityUtilityView } from './views/ElectricityUtilityView';
import { GroceryView } from './views/GroceryView';
import { SalaryCashFlowView } from './views/SalaryCashFlowView';
import { SolarView } from './views/SolarView';
import { EducationView } from './views/EducationView';
import { ResiliencePlannerView } from './views/ResiliencePlannerView';
import { SmartAdvisorView } from './views/SmartAdvisorView';
import { FamilyFinanceView } from './views/FamilyFinanceView';
import { CalendarView } from './views/CalendarView';
import { SavingsHubView } from './views/SavingsHubView';
import { MedicalView } from './views/MedicalView';
import { VehicleView } from './views/VehicleView';
import { ZakatUdhaarView } from './views/ZakatUdhaarView';
import { WalletsSmsView } from './views/WalletsSmsView';
import { SettingsView } from './views/SettingsView';
import { UrduTypographyView } from './views/UrduTypographyView';
import { TransactionModal } from './components/TransactionModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

interface NavItem {
  id: NavRoute;
  labelKey: string;
  shortKey: string;
  icon: React.FC<{ className?: string }>;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', labelKey: 'navDashboard', shortKey: 'navDashboard', icon: Home },
  { id: 'electricity', labelKey: 'navElectricityFull', shortKey: 'navElectricity', icon: Zap },
  { id: 'solar', labelKey: 'navSolarFull', shortKey: 'navSolar', icon: Sun },
  { id: 'grocery', labelKey: 'navGroceryFull', shortKey: 'navGrocery', icon: ShoppingBasket },
  { id: 'education', labelKey: 'navEducationFull', shortKey: 'navEducation', icon: GraduationCap },
  { id: 'salary', labelKey: 'navSalaryFull', shortKey: 'navSalary', icon: Banknote },
  { id: 'resilience', labelKey: 'navResilienceFull', shortKey: 'navResilience', icon: ShieldAlert },
  { id: 'advisor', labelKey: 'navAdvisorFull', shortKey: 'navAdvisor', icon: Sparkles },
  { id: 'family', labelKey: 'navFamilyFull', shortKey: 'navFamily', icon: ShieldCheck },
  { id: 'calendar', labelKey: 'navCalendarFull', shortKey: 'navCalendar', icon: Calendar },
  { id: 'savings', labelKey: 'navSavingsFull', shortKey: 'navSavings', icon: PiggyBank },
  { id: 'medical', labelKey: 'navMedicalFull', shortKey: 'navMedical', icon: HeartPulse },
  { id: 'vehicle', labelKey: 'navVehicleFull', shortKey: 'navVehicle', icon: Car },
  { id: 'zakat', labelKey: 'navZakatFull', shortKey: 'navZakat', icon: Scale },
  { id: 'wallets', labelKey: 'navWalletsFull', shortKey: 'navWallets', icon: Wallet },
  { id: 'settings', labelKey: 'navSettingsFull', shortKey: 'navSettings', icon: Settings },
  { id: 'typography', labelKey: 'navTypographyFull', shortKey: 'navTypographyFull', icon: Type },
];

const MOBILE_BOTTOM_TABS: NavRoute[] = ['dashboard', 'calendar', 'savings', 'medical', 'settings'];
const VALID_ROUTES = new Set<NavRoute>(ALL_NAV_ITEMS.map((i) => i.id));

function AppShell() {
  const { state, t, updateSettings, toast } = useStore();
  const { settings } = state;
  const prov = PROVINCIAL_MATRIX[settings.provinceCode];
  const todayHijri = formatHijriShort(new Date());

  const [route, setRoute] = useState<NavRoute>(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const hash = window.location.hash.replace(/^#/, '') as NavRoute;
    return VALID_ROUTES.has(hash) ? hash : 'dashboard';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined);
  const [initialTxType, setInitialTxType] = useState<TransactionType>('expense');

  const [wizardOpen, setWizardOpen] = useState(false);

  const overlayStateRef = useRef({ mobileMenuOpen, txModalOpen, wizardOpen, route });
  overlayStateRef.current = { mobileMenuOpen, txModalOpen, wizardOpen, route };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.history.state || !window.history.state.kharchaPk) {
      window.history.replaceState({ kharchaPk: true, route }, '', route === 'dashboard' ? window.location.pathname : `#${route}`);
    }

    const handlePopState = (event: PopStateEvent) => {
      const current = overlayStateRef.current;
      // Close active overlays cleanly before navigating back on Android.
      if (current.wizardOpen) {
        setWizardOpen(false);
        window.history.pushState({ kharchaPk: true, route: current.route }, '', current.route === 'dashboard' ? window.location.pathname : `#${current.route}`);
        return;
      }
      if (current.txModalOpen) {
        setTxModalOpen(false);
        setEditingTx(undefined);
        window.history.pushState({ kharchaPk: true, route: current.route }, '', current.route === 'dashboard' ? window.location.pathname : `#${current.route}`);
        return;
      }
      if (current.mobileMenuOpen) {
        setMobileMenuOpen(false);
        window.history.pushState({ kharchaPk: true, route: current.route }, '', current.route === 'dashboard' ? window.location.pathname : `#${current.route}`);
        return;
      }

      const targetRoute = event.state?.route as NavRoute | undefined;
      if (targetRoute && VALID_ROUTES.has(targetRoute)) {
        setRoute(targetRoute);
      } else if (current.route !== 'dashboard') {
        setRoute('dashboard');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeNav = ALL_NAV_ITEMS.find((i) => i.id === route) || ALL_NAV_ITEMS[0];

  const openNewTx = (type: TransactionType = 'expense') => {
    setEditingTx(undefined);
    setInitialTxType(type);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setInitialTxType(tx.type);
    setTxModalOpen(true);
  };

  const navigate = (next: NavRoute) => {
    setMobileMenuOpen(false);
    if (next !== route) {
      window.history.pushState(
        { kharchaPk: true, route: next },
        '',
        next === 'dashboard' ? window.location.pathname : `#${next}`
      );
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderBrandMark = () => (
    <img
      src="/icon.svg"
      alt="KharchaPK logo"
      className="w-9 h-9 rounded-xl shrink-0 shadow-sm object-cover"
    />
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-e border-outline-variant bg-surface-lowest sticky top-0 h-screen">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-outline-variant">
          {renderBrandMark()}
          <div className="min-w-0">
            <div className="font-display text-lg font-bold leading-tight text-on-surface truncate">
              {t('appName')}
            </div>
            <div className="text-[11px] text-on-surface-variant truncate">
              {settings.language === 'ur' ? prov.urduName : prov.shortName} · {todayHijri}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                  active
                    ? 'bg-secondary-container text-on-secondary-container font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                <span className="truncate whitespace-nowrap">
                  {t(item.labelKey)}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-low hover:bg-secondary-container/70 text-xs font-semibold text-on-surface transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
            {t('createNewProfile')}
          </button>
          <div className="text-[11px] text-on-surface-variant text-center pt-0.5">
            {settings.householdName}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full bg-surface-lowest border-e border-outline-variant flex flex-col z-10">
            <div className="px-4 py-4 flex items-center justify-between border-b border-outline-variant">
              <div className="flex items-center gap-2.5">
                {renderBrandMark()}
                <div>
                  <div className="font-display text-base font-bold text-on-surface">{t('appName')}</div>
                  <div className="text-[11px] text-on-surface-variant">
                    {settings.language === 'ur' ? prov.urduName : prov.name}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t('closeMenu')}
                className="w-9 h-9 rounded-xl bg-surface-low flex items-center justify-center text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface-variant hover:bg-surface-low font-medium'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {t(item.labelKey)}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-outline-variant space-y-2">
              <PWAInstallButton variant="sidebar" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setWizardOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t('createNewProfile')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Header */}
        <header className="sticky top-0 z-20 bg-surface-lowest/90 backdrop-blur-md border-b border-outline-variant/80 pt-[env(safe-area-inset-top)]">
          <OfflineIndicator />
          <div className="h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('openMenu')}
              className="lg:hidden w-9 h-9 rounded-xl bg-surface-low flex items-center justify-center text-on-surface shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-on-surface truncate leading-tight">
                {t(activeNav.labelKey)}
              </h1>
              <div className="text-[11px] text-on-surface-variant truncate leading-tight">
                {settings.language === 'ur' ? prov.urduName : prov.shortName} · {todayHijri}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  scope: settings.scope === 'household' ? 'personal' : 'household',
                })
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {settings.scope === 'household' ? (
                <Users className="w-3.5 h-3.5" />
              ) : (
                <User className="w-3.5 h-3.5" />
              )}
              {settings.scope === 'household' ? t('household') : t('personal')}
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  language: settings.language === 'en' ? 'ur' : 'en',
                })
              }
              className="px-2.5 py-1.5 rounded-xl bg-surface-low text-xs font-semibold text-on-surface hover:bg-secondary-container/70 transition-colors whitespace-nowrap shrink-0"
            >
              {settings.language === 'en' ? 'اردو / EN' : 'EN / اردو'}
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !settings.darkMode })}
              aria-label="Toggle color theme"
              className="w-8 h-8 rounded-xl bg-surface-low flex items-center justify-center text-on-surface hover:bg-secondary-container/70 transition-colors shrink-0"
            >
              {settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => openNewTx('expense')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {t('logExpense')}
              </span>
            </button>
          </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-12">
          {route === 'dashboard' && (
            <DashboardView
              onNavigate={navigate}
              onEditTransaction={openEditTx}
              onOpenNewExpense={() => openNewTx('expense')}
              onOpenNewIncome={() => openNewTx('income')}
            />
          )}
          {route === 'electricity' && <ElectricityUtilityView />}
          {route === 'solar' && <SolarView />}
          {route === 'grocery' && <GroceryView />}
          {route === 'education' && <EducationView />}
          {route === 'salary' && <SalaryCashFlowView />}
          {route === 'resilience' && <ResiliencePlannerView />}
          {route === 'advisor' && <SmartAdvisorView />}
          {route === 'family' && <FamilyFinanceView />}
          {route === 'calendar' && <CalendarView />}
          {route === 'savings' && <SavingsHubView />}
          {route === 'medical' && <MedicalView />}
          {route === 'vehicle' && <VehicleView />}
          {route === 'zakat' && <ZakatUdhaarView />}
          {route === 'wallets' && <WalletsSmsView onOpenTransfer={() => openNewTx('transfer')} />}
          {route === 'settings' && (
            <SettingsView onOpenWizard={() => setWizardOpen(true)} onNavigate={navigate} />
          )}
          {route === 'typography' && <UrduTypographyView />}
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation (iPhone & Android Safe-Area Ready) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface-lowest/95 backdrop-blur-md border-t border-outline-variant/80 pb-[env(safe-area-inset-bottom)]">
        <div className="h-16 grid grid-cols-5">
        {MOBILE_BOTTOM_TABS.map((id) => {
          const item = ALL_NAV_ITEMS.find((i) => i.id === id)!;
          const Icon = item.icon;
          const active = route === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  active ? 'bg-secondary-container text-on-secondary-container' : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium whitespace-nowrap">
                {t(item.shortKey)}
              </span>
            </button>
          );
        })}
        </div>
      </nav>

      {/* Toast Banner */}
      {toast && (
        <div
          role="status"
          dir="auto"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-on-surface text-surface text-xs font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}

      {/* Transaction Add / Edit Modal */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(undefined);
        }}
        editingTx={editingTx}
        initialType={initialTxType}
      />

      {/* 7-Step Smart Setup Wizard */}
      <OnboardingWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
