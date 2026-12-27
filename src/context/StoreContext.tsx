import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  AppSettings,
  CommitteePool,
  EventBudget,
  FamilyMember,
  FuelLog,
  KharchaState,
  MaintenanceLog,
  MarketSnapshot,
  MedicalEpisode,
  MedicalExpense,
  ProvinceCode,
  PsxHolding,
  RecurringBill,
  SadaqahEntry,
  SavingsAsset,
  Transaction,
  UdhaarEntry,
  Vehicle,
  Wallet,
} from '../types/kharcha';
import { createInitialSeedState } from '../data/seed';
import { PROVINCIAL_MATRIX } from '../data/provinces';
import { todayIso } from '../utils/hijri';
import { I18N } from '../utils/i18n';
import { createEmptyDomainV2, migrateKharchaState } from '../services/migrations';
import type { AuditLogEntry, KharchaDomainV2 } from '../types/domainV2';

const STORAGE_KEY = 'kharchapk_state_v2';

function loadState(): KharchaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KharchaState;
      if (parsed && parsed.settings && Array.isArray(parsed.wallets)) {
        return migrateKharchaState(parsed);
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return migrateKharchaState(createInitialSeedState());
}

export interface WizardSeedPayload {
  language: 'en' | 'ur';
  biometricEnabled: boolean;
  smsAutoParseEnabled: boolean;
  provinceCode: ProvinceCode;
  familyMembers: Omit<FamilyMember, 'id'>[];
  vehicles: Omit<Vehicle, 'id' | 'currentOdometerKm' | 'fuelType'>[];
  selectedWallets: string[];
  monthlyIncomePkr: number;
  targetSavingsPct: number;
  includeRent: boolean;
  rentAmountPkr: number;
  includeInternet: boolean;
  internetAmountPkr: number;
  includeCommittee: boolean;
  committeeAmountPkr: number;
}

interface StoreContextValue {
  state: KharchaState;
  t: (key: string) => string;
  toast: string | null;
  notify: (msg: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  applyWizardSetup: (payload: WizardSeedPayload) => void;
  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  // Wallets
  addWallet: (wallet: Omit<Wallet, 'id'>) => void;
  // Family & Medical
  addFamilyMember: (member: Omit<FamilyMember, 'id'>) => void;
  updateFamilyMember: (member: FamilyMember) => void;
  deleteFamilyMember: (id: string) => void;
  setKidsCount: (count: number) => void;
  addMedicalEpisode: (ep: Omit<MedicalEpisode, 'id'>) => void;
  updateMedicalEpisode: (ep: MedicalEpisode) => void;
  addMedicalExpense: (exp: Omit<MedicalExpense, 'id'>) => void;
  updateMedicalExpense: (exp: MedicalExpense) => void;
  // Vehicles & Fuel
  addVehicle: (v: Omit<Vehicle, 'id'>) => void;
  addFuelLog: (log: Omit<FuelLog, 'id' | 'kmPerLiter' | 'totalPkr'>) => void;
  updateFuelLog: (log: FuelLog) => void;
  addMaintenanceLog: (log: Omit<MaintenanceLog, 'id'>) => void;
  toggleMaintenanceStatus: (id: string) => void;
  // Committee, PSX & Savings
  toggleCommitteeMemberPaid: (poolId: string, memberId: string) => void;
  addCommitteePool: (pool: Omit<CommitteePool, 'id'>) => void;
  updateCommitteePool: (pool: CommitteePool) => void;
  deleteCommitteePool: (id: string) => void;
  addPsxHolding: (holding: Omit<PsxHolding, 'id'>) => void;
  updatePsxHolding: (holding: PsxHolding) => void;
  deletePsxHolding: (id: string) => void;
  addSavingsAsset: (asset: Omit<SavingsAsset, 'id'>) => void;
  updateSavingsAsset: (asset: SavingsAsset) => void;
  deleteSavingsAsset: (id: string) => void;
  applyMarketSnapshot: (snapshot: MarketSnapshot) => void;
  // Udhaar & Sadaqah
  addUdhaarEntry: (entry: Omit<UdhaarEntry, 'id'>) => void;
  settleUdhaar: (id: string, amountPkr: number) => void;
  deleteUdhaar: (id: string) => void;
  addSadaqah: (entry: Omit<SadaqahEntry, 'id'>) => void;
  // Recurring Bills
  addRecurringBill: (bill: Omit<RecurringBill, 'id'>) => void;
  payRecurringBill: (id: string) => void;
  toggleRecurringAutoPay: (id: string) => void;
  // Event Budgets
  addEventBudget: (budget: Omit<EventBudget, 'id'>) => void;
  contributeEventBudget: (id: string, amountPkr: number) => void;
  // Domain v2 extension updater (with automatic audit trail)
  updateDomainV2: (
    updater: (prev: KharchaDomainV2) => KharchaDomainV2,
    audit?: Omit<AuditLogEntry, 'id' | 'timestamp'>
  ) => void;
  // Backup / Reset
  importStateJson: (jsonText: string) => boolean;
  resetAllData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const genId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<KharchaState>(loadState);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Sync HTML dir/lang & dark mode class
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('lang', state.settings.language);
    html.setAttribute('dir', state.settings.language === 'ur' ? 'rtl' : 'ltr');
    if (state.settings.darkMode) html.classList.add('dark');
    else html.classList.remove('dark');
  }, [state.settings.language, state.settings.darkMode]);

  const t = useCallback(
    (key: string) => I18N[state.settings.language][key] || I18N.en[key] || key,
    [state.settings.language]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const applyWizardSetup = useCallback(
    (payload: WizardSeedPayload) => {
      const prov = PROVINCIAL_MATRIX[payload.provinceCode];
      const monthlySavings = Math.round((payload.monthlyIncomePkr * payload.targetSavingsPct) / 100);
      const monthlyBudgetPkr = Math.max(0, payload.monthlyIncomePkr - monthlySavings);
      const dailyLimitPkr = Math.round(monthlyBudgetPkr / 30);
      const today = todayIso();

      // Start all selected wallets at PKR 0 so the user tracks real balances manually
      const wallets: Wallet[] = payload.selectedWallets.map((name, idx) => ({
        id: `w-wiz-${idx}-${name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        name,
        type:
          name.toLowerCase().includes('cash') && !name.toLowerCase().includes('jazz')
            ? 'cash'
            : name.toLowerCase().includes('jazz') || name.toLowerCase().includes('easy')
              ? 'mobile_wallet'
              : name.toLowerCase().includes('sada') || name.toLowerCase().includes('naya')
                ? 'digital_bank'
                : 'bank',
        balancePkr: 0,
        isAsset: true,
      }));
      if (wallets.length === 0) {
        wallets.push({ id: 'w-cash-default', name: 'Cash in Hand', type: 'cash', balancePkr: 0, isAsset: true });
      }

      const familyMembers: FamilyMember[] =
        payload.familyMembers.length > 0
          ? payload.familyMembers.map((m, i) => ({
              ...m,
              name: m.name.trim() || (i === 0 ? 'Self' : `Member ${i + 1}`),
              id: `m-wiz-${i}`,
            }))
          : [{ id: 'm-wiz-0', name: 'Self', age: 30, relation: 'self', sehatCard: true }];

      const vehicles: Vehicle[] = payload.vehicles.map((v, i) => ({
        ...v,
        id: `v-wiz-${i}`,
        fuelType: 'Petrol',
        currentOdometerKm: 0,
      }));

      // Only add recurring bills the user explicitly enabled with a positive amount
      const primaryWalletId = wallets[0].id;
      const recurringBills: RecurringBill[] = [];
      if (payload.includeRent && payload.rentAmountPkr > 0) {
        recurringBills.push({
          id: genId('rb'),
          title: 'House Rent',
          category: 'rent',
          amountPkr: payload.rentAmountPkr,
          dueDayOfMonth: 1,
          walletId: primaryWalletId,
          autoPay: false,
        });
      }
      if (payload.includeInternet && payload.internetAmountPkr > 0) {
        recurringBills.push({
          id: genId('rb'),
          title: 'Fiber Internet (StormFiber / PTCL)',
          category: 'telecom',
          amountPkr: payload.internetAmountPkr,
          dueDayOfMonth: 10,
          walletId: primaryWalletId,
          autoPay: false,
        });
      }

      const committees: CommitteePool[] =
        payload.includeCommittee && payload.committeeAmountPkr > 0
          ? [
              {
                id: genId('bc'),
                name: 'My Family BC',
                totalPoolPkr: payload.committeeAmountPkr * 10,
                installmentPkr: payload.committeeAmountPkr,
                currentTurn: 1,
                totalTurns: 10,
                myTurnNumber: 1,
                dueDate: today,
                payoutRecipient: familyMembers[0].name,
                members: [
                  {
                    id: genId('cm'),
                    name: `Self (${familyMembers[0].name})`,
                    turnNumber: 1,
                    paid: false,
                    isSelf: true,
                  },
                ],
              },
            ]
          : [];

      // Fresh zeroed profile: clear all sample expenses and records
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          language: payload.language,
          biometricEnabled: payload.biometricEnabled,
          smsAutoParseEnabled: payload.smsAutoParseEnabled,
          provinceCode: payload.provinceCode,
          monthlyIncomePkr: Math.max(0, payload.monthlyIncomePkr),
          targetSavingsPct: payload.targetSavingsPct,
          monthlyBudgetPkr,
          dailyLimitPkr,
          khumsPaidPkr: 0,
          householdName:
            payload.language === 'ur'
              ? `${familyMembers[0].name} کا گھرانہ`
              : `${familyMembers[0].name}'s Household`,
          onboardingCompleted: true,
        },
        wallets,
        familyMembers,
        vehicles,
        fuelLogs: [],
        maintenanceLogs: [],
        transactions: [],
        medicalEpisodes: [],
        medicalExpenses: [],
        committees,
        psxHoldings: [],
        savingsAssets: [],
        udhaarEntries: [],
        recurringBills,
        eventBudgets: [],
        sadaqahEntries: [],
        domainV2: createEmptyDomainV2(),
      }));

      notify(
        payload.language === 'ur'
          ? `نیا پروفائل تیار ہے (${prov.urduName}) — تمام اخراجات اور بیلنس صفر سے شروع ہیں۔`
          : `New profile ready for ${prov.name} — all expenses & balances start at PKR 0.`
      );
    },
    [notify]
  );

  const adjustWalletsForTx = (wallets: Wallet[], tx: Omit<Transaction, 'id'>, factor: 1 | -1): Wallet[] =>
    wallets.map((w) => {
      let delta = 0;
      if (tx.type === 'income') {
        if (w.id === tx.walletId) delta += tx.amountPkr * factor;
      } else if (tx.type === 'transfer') {
        if (w.id === tx.walletId) delta -= tx.amountPkr * factor;
        if (w.id === tx.targetWalletId) delta += tx.amountPkr * factor;
      } else {
        if (w.id === tx.walletId) delta -= tx.amountPkr * factor;
      }
      return delta === 0 ? w : { ...w, balancePkr: w.balancePkr + delta };
    });

  const addTransaction = useCallback(
    (txData: Omit<Transaction, 'id'>) => {
      const newTx: Transaction = { ...txData, id: genId('tx') };
      setState((prev) => ({
        ...prev,
        wallets: adjustWalletsForTx(prev.wallets, txData, 1),
        transactions: [newTx, ...prev.transactions],
        sadaqahEntries:
          txData.type === 'sadaqah'
            ? [
                {
                  id: genId('sq'),
                  recipient: txData.merchant,
                  purpose: txData.notes || 'Sadaqah',
                  amountPkr: txData.amountPkr,
                  date: txData.date,
                  walletId: txData.walletId,
                },
                ...prev.sadaqahEntries,
              ]
            : prev.sadaqahEntries,
      }));
      notify(`${txData.type === 'transfer' ? 'Transfer' : txData.type === 'income' ? 'Income' : 'Entry'} saved: PKR ${txData.amountPkr.toLocaleString('en-US')}`);
    },
    [notify]
  );

  const updateTransaction = useCallback(
    (updated: Transaction) => {
      setState((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === updated.id);
        let wallets = prev.wallets;
        if (oldTx) wallets = adjustWalletsForTx(wallets, oldTx, -1);
        wallets = adjustWalletsForTx(wallets, updated, 1);
        return {
          ...prev,
          wallets,
          transactions: prev.transactions.map((t) => (t.id === updated.id ? updated : t)),
        };
      });
      notify('Transaction updated.');
    },
    [notify]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === id);
        return {
          ...prev,
          wallets: oldTx ? adjustWalletsForTx(prev.wallets, oldTx, -1) : prev.wallets,
          transactions: prev.transactions.filter((t) => t.id !== id),
        };
      });
      notify('Transaction deleted.');
    },
    [notify]
  );

  const addWallet = useCallback(
    (wallet: Omit<Wallet, 'id'>) => {
      setState((prev) => ({ ...prev, wallets: [...prev.wallets, { ...wallet, id: genId('w') }] }));
      notify(`Wallet "${wallet.name}" added.`);
    },
    [notify]
  );

  const addFamilyMember = useCallback((member: Omit<FamilyMember, 'id'>) => {
    setState((prev) => ({
      ...prev,
      familyMembers: [...prev.familyMembers, { ...member, id: genId('m') }],
    }));
  }, []);

  const updateFamilyMember = useCallback((member: FamilyMember) => {
    setState((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.map((m) => (m.id === member.id ? member : m)),
    }));
  }, []);

  const deleteFamilyMember = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.filter((m) => m.id !== id),
    }));
  }, []);

  const setKidsCount = useCallback((count: number) => {
    const clamped = Math.max(0, Math.min(6, count));
    setState((prev) => {
      const nonKids = prev.familyMembers.filter((m) => m.relation !== 'child');
      const existingKids = prev.familyMembers.filter((m) => m.relation === 'child');
      const defaultNames = ['Ali', 'Sara', 'Hamza', 'Zoya', 'Bilal', 'Hina'];
      const nextKids = [...existingKids];
      if (clamped > existingKids.length) {
        for (let i = existingKids.length; i < clamped; i++) {
          nextKids.push({
            id: genId('m-kid'),
            name: defaultNames[i] || `Kid ${i + 1}`,
            age: Math.max(1, 10 - i * 2),
            relation: 'child',
            sehatCard: true,
          });
        }
      } else {
        nextKids.length = clamped;
      }
      return { ...prev, familyMembers: [...nonKids, ...nextKids] };
    });
  }, []);

  const addMedicalEpisode = useCallback(
    (ep: Omit<MedicalEpisode, 'id'>) => {
      setState((prev) => ({
        ...prev,
        medicalEpisodes: [{ ...ep, id: genId('ep') }, ...prev.medicalEpisodes],
      }));
      notify(`Episode "${ep.title}" saved.`);
    },
    [notify]
  );

  const updateMedicalEpisode = useCallback(
    (ep: MedicalEpisode) => {
      setState((prev) => ({
        ...prev,
        medicalEpisodes: prev.medicalEpisodes.map((e) => (e.id === ep.id ? ep : e)),
      }));
      notify('Episode updated.');
    },
    [notify]
  );

  const addMedicalExpense = useCallback(
    (exp: Omit<MedicalExpense, 'id'>) => {
      setState((prev) => ({
        ...prev,
        medicalExpenses: [{ ...exp, id: genId('mx') }, ...prev.medicalExpenses],
      }));
      notify(`Medical bill logged: PKR ${exp.outOfPocketPkr.toLocaleString('en-US')} out-of-pocket.`);
    },
    [notify]
  );

  const updateMedicalExpense = useCallback(
    (exp: MedicalExpense) => {
      setState((prev) => ({
        ...prev,
        medicalExpenses: prev.medicalExpenses.map((e) => (e.id === exp.id ? exp : e)),
      }));
      notify('Medical bill updated.');
    },
    [notify]
  );

  const addVehicle = useCallback(
    (v: Omit<Vehicle, 'id'>) => {
      setState((prev) => ({ ...prev, vehicles: [...prev.vehicles, { ...v, id: genId('v') }] }));
      notify(`Added ${v.make} ${v.model} (${v.year}).`);
    },
    [notify]
  );

  const addFuelLog = useCallback(
    (log: Omit<FuelLog, 'id' | 'kmPerLiter' | 'totalPkr'>) => {
      setState((prev) => {
        const prevLogs = prev.fuelLogs
          .filter((l) => l.vehicleId === log.vehicleId && l.odometerKm < log.odometerKm)
          .sort((a, b) => b.odometerKm - a.odometerKm);
        const totalPkr = Math.round(log.liters * log.pricePerLiterPkr);
        let kmPerLiter: number | undefined;
        if (prevLogs.length > 0 && log.liters > 0) {
          const distance = log.odometerKm - prevLogs[0].odometerKm;
          if (distance > 0 && distance < 3000) {
            kmPerLiter = Math.round((distance / log.liters) * 10) / 10;
          }
        }
        const entry: FuelLog = { ...log, totalPkr, kmPerLiter, id: genId('fl') };
        const vehicles = prev.vehicles.map((v) =>
          v.id === log.vehicleId ? { ...v, currentOdometerKm: Math.max(v.currentOdometerKm, log.odometerKm) } : v
        );
        const wallets = prev.wallets.map((w) =>
          w.id === log.walletId ? { ...w, balancePkr: w.balancePkr - totalPkr } : w
        );
        const tx: Transaction = {
          id: genId('tx'),
          type: 'expense',
          amountPkr: totalPkr,
          merchant: `${log.station} (${log.liters}L)`,
          category: 'fuel',
          walletId: log.walletId,
          vehicleId: log.vehicleId,
          date: log.date,
          source: 'manual',
          notes: kmPerLiter ? `${kmPerLiter} km/L @ ${log.odometerKm.toLocaleString()} km` : `Odo ${log.odometerKm.toLocaleString()} km`,
        };
        return {
          ...prev,
          vehicles,
          wallets,
          fuelLogs: [entry, ...prev.fuelLogs],
          transactions: [tx, ...prev.transactions],
        };
      });
      notify('Fuel refill logged and odometer updated.');
    },
    [notify]
  );

  const updateFuelLog = useCallback(
    (updated: FuelLog) => {
      setState((prev) => ({
        ...prev,
        fuelLogs: prev.fuelLogs.map((l) => (l.id === updated.id ? updated : l)),
      }));
      notify('Fuel log updated.');
    },
    [notify]
  );

  const addMaintenanceLog = useCallback(
    (log: Omit<MaintenanceLog, 'id'>) => {
      setState((prev) => ({
        ...prev,
        maintenanceLogs: [{ ...log, id: genId('ml') }, ...prev.maintenanceLogs],
      }));
      notify(`Maintenance "${log.title}" added.`);
    },
    [notify]
  );

  const toggleMaintenanceStatus = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      maintenanceLogs: prev.maintenanceLogs.map((m) =>
        m.id === id ? { ...m, status: m.status === 'completed' ? 'upcoming' : 'completed' } : m
      ),
    }));
  }, []);

  const toggleCommitteeMemberPaid = useCallback((poolId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      committees: prev.committees.map((c) =>
        c.id !== poolId
          ? c
          : {
              ...c,
              members: c.members.map((m) =>
                m.id === memberId
                  ? { ...m, paid: !m.paid, paidDate: !m.paid ? todayIso() : undefined, method: !m.paid ? 'Meezan' : undefined }
                  : m
              ),
            }
      ),
    }));
  }, []);

  const addCommitteePool = useCallback(
    (pool: Omit<CommitteePool, 'id'>) => {
      setState((prev) => ({
        ...prev,
        committees: [{ ...pool, id: genId('bc') }, ...prev.committees],
      }));
      notify(`Committee "${pool.name}" created.`);
    },
    [notify]
  );

  const updateCommitteePool = useCallback(
    (pool: CommitteePool) => {
      setState((prev) => ({
        ...prev,
        committees: prev.committees.map((c) => (c.id === pool.id ? pool : c)),
      }));
      notify(`Committee "${pool.name}" updated.`);
    },
    [notify]
  );

  const deleteCommitteePool = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        committees: prev.committees.filter((c) => c.id !== id),
      }));
      notify('Committee deleted.');
    },
    [notify]
  );

  const addPsxHolding = useCallback(
    (holding: Omit<PsxHolding, 'id'>) => {
      setState((prev) => ({
        ...prev,
        psxHoldings: [{ ...holding, id: genId('psx') }, ...prev.psxHoldings],
      }));
      notify(`Added ${holding.symbol} to PSX portfolio.`);
    },
    [notify]
  );

  const updatePsxHolding = useCallback(
    (holding: PsxHolding) => {
      setState((prev) => ({
        ...prev,
        psxHoldings: prev.psxHoldings.map((h) => (h.id === holding.id ? holding : h)),
      }));
      notify(`Updated ${holding.symbol}.`);
    },
    [notify]
  );

  const deletePsxHolding = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        psxHoldings: prev.psxHoldings.filter((h) => h.id !== id),
      }));
      notify('PSX holding removed.');
    },
    [notify]
  );

  const addSavingsAsset = useCallback(
    (asset: Omit<SavingsAsset, 'id'>) => {
      setState((prev) => ({
        ...prev,
        savingsAssets: [{ ...asset, id: genId('sa') }, ...prev.savingsAssets],
      }));
      notify(`Added "${asset.title}" to Savings & Gold.`);
    },
    [notify]
  );

  const updateSavingsAsset = useCallback(
    (asset: SavingsAsset) => {
      setState((prev) => ({
        ...prev,
        savingsAssets: prev.savingsAssets.map((a) => (a.id === asset.id ? asset : a)),
      }));
      notify(`Updated "${asset.title}".`);
    },
    [notify]
  );

  const deleteSavingsAsset = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        savingsAssets: prev.savingsAssets.filter((a) => a.id !== id),
      }));
      notify('Asset removed.');
    },
    [notify]
  );

  const applyMarketSnapshot = useCallback(
    (snapshot: MarketSnapshot) => {
      setState((prev) => {
        const nextGoldRate = snapshot.goldPerTolaPkr ?? prev.settings.goldRatePerTolaPkr;
        const nextSilverNisab = snapshot.silverPerTolaPkr
          ? Math.round(snapshot.silverPerTolaPkr * 52.5)
          : prev.settings.silverNisabPkr;
        const nextGoldNisab = snapshot.goldPerTolaPkr
          ? Math.round(snapshot.goldPerTolaPkr * 7.5)
          : prev.settings.goldNisabPkr;

        const priceBySymbol = new Map<string, number>();
        for (const q of snapshot.stocks) {
          priceBySymbol.set(q.symbol.toUpperCase(), q.pricePkr);
        }

        const psxHoldings = prev.psxHoldings.map((h) => {
          const live = priceBySymbol.get(h.symbol.toUpperCase());
          return live ? { ...h, currentPricePkr: live } : h;
        });

        const savingsAssets = prev.savingsAssets.map((a) => {
          if (a.type !== 'gold' || !snapshot.goldPerTolaPkr) return a;
          let tola = a.weightTola;
          if (!tola) {
            const match = a.title.match(/(\d+(?:\.\d+)?)\s*tola/i);
            if (match) tola = Number(match[1]);
          }
          if (tola && tola > 0) {
            const newVal = Math.round(tola * snapshot.goldPerTolaPkr);
            const changePct =
              a.costBasisPkr && a.costBasisPkr > 0
                ? Math.round(((newVal - a.costBasisPkr) / a.costBasisPkr) * 1000) / 10
                : a.changePct;
            return { ...a, weightTola: tola, currentValuePkr: newVal, changePct };
          }
          return a;
        });

        return {
          ...prev,
          settings: {
            ...prev.settings,
            goldRatePerTolaPkr: nextGoldRate,
            silverNisabPkr: nextSilverNisab,
            goldNisabPkr: nextGoldNisab,
          },
          psxHoldings,
          savingsAssets,
          marketSnapshot: snapshot,
        };
      });
      notify(
        snapshot.goldPerTolaPkr
          ? `Live market rates synced (24K Gold PKR ${snapshot.goldPerTolaPkr.toLocaleString('en-US')}/tola).`
          : 'Live market rates synced.'
      );
    },
    [notify]
  );

  const addUdhaarEntry = useCallback(
    (entry: Omit<UdhaarEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        udhaarEntries: [{ ...entry, id: genId('ud') }, ...prev.udhaarEntries],
      }));
      notify(`Udhaar entry recorded for ${entry.personName}.`);
    },
    [notify]
  );

  const settleUdhaar = useCallback(
    (id: string, amountPkr: number) => {
      setState((prev) => ({
        ...prev,
        udhaarEntries: prev.udhaarEntries.map((u) =>
          u.id === id ? { ...u, settledPkr: Math.min(u.principalPkr, u.settledPkr + amountPkr) } : u
        ),
      }));
      notify(`Recorded settlement of PKR ${amountPkr.toLocaleString('en-US')}.`);
    },
    [notify]
  );

  const deleteUdhaar = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      udhaarEntries: prev.udhaarEntries.filter((u) => u.id !== id),
    }));
  }, []);

  const addSadaqah = useCallback(
    (entry: Omit<SadaqahEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        wallets: prev.wallets.map((w) =>
          w.id === entry.walletId ? { ...w, balancePkr: w.balancePkr - entry.amountPkr } : w
        ),
        sadaqahEntries: [{ ...entry, id: genId('sq') }, ...prev.sadaqahEntries],
      }));
      notify(`Sadaqah logged: PKR ${entry.amountPkr.toLocaleString('en-US')} to ${entry.recipient}.`);
    },
    [notify]
  );

  const addRecurringBill = useCallback(
    (bill: Omit<RecurringBill, 'id'>) => {
      setState((prev) => ({
        ...prev,
        recurringBills: [...prev.recurringBills, { ...bill, id: genId('rb') }],
      }));
      notify(`Recurring bill "${bill.title}" added.`);
    },
    [notify]
  );

  const payRecurringBill = useCallback(
    (id: string) => {
      const monthKey = todayIso().slice(0, 7);
      setState((prev) => {
        const bill = prev.recurringBills.find((b) => b.id === id);
        if (!bill) return prev;
        const tx: Transaction = {
          id: genId('tx'),
          type: 'expense',
          amountPkr: bill.amountPkr,
          merchant: bill.title,
          category: bill.category,
          walletId: bill.walletId,
          date: todayIso(),
          source: 'recurring',
          isRecurring: true,
          recurrenceRule: 'monthly',
        };
        return {
          ...prev,
          wallets: prev.wallets.map((w) =>
            w.id === bill.walletId ? { ...w, balancePkr: w.balancePkr - bill.amountPkr } : w
          ),
          transactions: [tx, ...prev.transactions],
          recurringBills: prev.recurringBills.map((b) =>
            b.id === id ? { ...b, lastPaidMonth: monthKey } : b
          ),
        };
      });
      notify('Bill marked as paid and recorded in ledger.');
    },
    [notify]
  );

  const toggleRecurringAutoPay = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recurringBills: prev.recurringBills.map((b) =>
        b.id === id ? { ...b, autoPay: !b.autoPay } : b
      ),
    }));
  }, []);

  const addEventBudget = useCallback(
    (budget: Omit<EventBudget, 'id'>) => {
      setState((prev) => ({
        ...prev,
        eventBudgets: [...prev.eventBudgets, { ...budget, id: genId('eb') }],
      }));
      notify(`Event budget "${budget.title}" created.`);
    },
    [notify]
  );

  const contributeEventBudget = useCallback(
    (id: string, amountPkr: number) => {
      setState((prev) => ({
        ...prev,
        eventBudgets: prev.eventBudgets.map((eb) =>
          eb.id === id ? { ...eb, savedPkr: Math.min(eb.targetPkr, eb.savedPkr + amountPkr) } : eb
        ),
      }));
      notify(`Added PKR ${amountPkr.toLocaleString('en-US')} toward goal.`);
    },
    [notify]
  );

  const updateDomainV2 = useCallback(
    (
      updater: (prev: KharchaDomainV2) => KharchaDomainV2,
      audit?: Omit<AuditLogEntry, 'id' | 'timestamp'>
    ) => {
      setState((prev) => {
        const base = prev.domainV2 ?? createEmptyDomainV2();
        const next = updater(base);
        const auditLog = audit
          ? [
              {
                ...audit,
                id: genId('aud'),
                timestamp: new Date().toISOString(),
              },
              ...next.auditLog,
            ].slice(0, 200)
          : next.auditLog;
        return {
          ...prev,
          domainV2: {
            ...next,
            auditLog,
          },
        };
      });
    },
    []
  );

  const importStateJson = useCallback(
    (jsonText: string) => {
      if (jsonText.length > 5_000_000) {
        notify(
          state.settings.language === 'ur'
            ? 'بیک اپ فائل بہت بڑی ہے (زیادہ سے زیادہ 5 MB)۔'
            : 'Backup file exceeds maximum allowed size (5 MB).'
        );
        return false;
      }
      try {
        const parsed = JSON.parse(jsonText, (key, value) => {
          if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
            return undefined;
          }
          return value;
        }) as KharchaState;
        if (
          parsed &&
          typeof parsed === 'object' &&
          !Array.isArray(parsed) &&
          parsed.settings &&
          typeof parsed.settings === 'object' &&
          !Array.isArray(parsed.settings) &&
          Array.isArray(parsed.wallets) &&
          (parsed.transactions === undefined || Array.isArray(parsed.transactions))
        ) {
          setState(migrateKharchaState(parsed));
          notify(
            state.settings.language === 'ur'
              ? 'بیک اپ کامیابی سے بحال ہو گیا۔'
              : 'Backup restored successfully.'
          );
          return true;
        }
      } catch {
        // invalid json
      }
      notify(
        state.settings.language === 'ur'
          ? 'غلط KharchaPK بیک اپ فائل۔'
          : 'Invalid KharchaPK backup file.'
      );
      return false;
    },
    [notify, state.settings.language]
  );

  const resetAllData = useCallback(() => {
    const fresh = migrateKharchaState(createInitialSeedState());
    setState(fresh);
    notify('Sample household data restored.');
  }, [notify]);

  const value = useMemo<StoreContextValue>(
    () => ({
      state,
      t,
      toast,
      notify,
      updateSettings,
      applyWizardSetup,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      addFamilyMember,
      updateFamilyMember,
      deleteFamilyMember,
      setKidsCount,
      addMedicalEpisode,
      updateMedicalEpisode,
      addMedicalExpense,
      updateMedicalExpense,
      addVehicle,
      addFuelLog,
      updateFuelLog,
      addMaintenanceLog,
      toggleMaintenanceStatus,
      toggleCommitteeMemberPaid,
      addCommitteePool,
      updateCommitteePool,
      deleteCommitteePool,
      addPsxHolding,
      updatePsxHolding,
      deletePsxHolding,
      addSavingsAsset,
      updateSavingsAsset,
      deleteSavingsAsset,
      applyMarketSnapshot,
      addUdhaarEntry,
      settleUdhaar,
      deleteUdhaar,
      addSadaqah,
      addRecurringBill,
      payRecurringBill,
      toggleRecurringAutoPay,
      addEventBudget,
      contributeEventBudget,
      updateDomainV2,
      importStateJson,
      resetAllData,
    }),
    [
      state,
      t,
      toast,
      notify,
      updateSettings,
      applyWizardSetup,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      addFamilyMember,
      updateFamilyMember,
      deleteFamilyMember,
      setKidsCount,
      addMedicalEpisode,
      updateMedicalEpisode,
      addMedicalExpense,
      updateMedicalExpense,
      addVehicle,
      addFuelLog,
      updateFuelLog,
      addMaintenanceLog,
      toggleMaintenanceStatus,
      toggleCommitteeMemberPaid,
      addCommitteePool,
      updateCommitteePool,
      deleteCommitteePool,
      addPsxHolding,
      updatePsxHolding,
      deletePsxHolding,
      addSavingsAsset,
      updateSavingsAsset,
      deleteSavingsAsset,
      applyMarketSnapshot,
      addUdhaarEntry,
      settleUdhaar,
      deleteUdhaar,
      addSadaqah,
      addRecurringBill,
      payRecurringBill,
      toggleRecurringAutoPay,
      addEventBudget,
      contributeEventBudget,
      updateDomainV2,
      importStateJson,
      resetAllData,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
