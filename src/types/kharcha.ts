import type { KharchaDomainV2 } from './domainV2';

export type ProvinceCode = 'PB' | 'SD' | 'KP' | 'BL' | 'IS' | 'GA';
export type LanguageCode = 'en' | 'ur';
export type FiqhMode = 'sunni' | 'shia';
export type AppScope = 'household' | 'personal';

export type NavRoute =
  | 'dashboard'
  | 'electricity'
  | 'grocery'
  | 'salary'
  | 'solar'
  | 'education'
  | 'resilience'
  | 'advisor'
  | 'family'
  | 'calendar'
  | 'savings'
  | 'medical'
  | 'vehicle'
  | 'zakat'
  | 'wallets'
  | 'settings'
  | 'typography';

export type WalletType = 'cash' | 'bank' | 'mobile_wallet' | 'digital_bank';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  balancePkr: number;
  isAsset: boolean;
  accountHint?: string;
}

export type FamilyRelation = 'self' | 'wife' | 'child' | 'parent' | 'sibling';

export interface FamilyMember {
  id: string;
  name: string;
  age: number;
  relation: FamilyRelation;
  sehatCard: boolean;
}

export type VehicleType = 'car' | 'bike' | 'rickshaw';

export interface Vehicle {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  fuelType: 'Petrol' | 'Hi-Octane' | 'Diesel' | 'Hybrid';
  currentOdometerKm: number;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  station: string;
  liters: number;
  pricePerLiterPkr: number;
  totalPkr: number;
  odometerKm: number;
  walletId: string;
  kmPerLiter?: number;
}

export interface MaintenanceLog {
  id: string;
  vehicleId: string;
  date: string;
  title: string;
  category: string;
  odometerKm: number;
  nextDueKm?: number;
  costPkr: number;
  status: 'completed' | 'upcoming';
  walletId: string;
}

export type TransactionType = 'expense' | 'income' | 'transfer' | 'udhaar' | 'sadaqah' | 'bc';

export type ExpenseCategory =
  | 'kiryana'
  | 'utilities'
  | 'transport'
  | 'telecom'
  | 'medical'
  | 'fuel'
  | 'sadaqah'
  | 'committee'
  | 'education'
  | 'rent'
  | 'dining'
  | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amountPkr: number;
  merchant: string;
  category: ExpenseCategory;
  walletId: string;
  targetWalletId?: string;
  memberId?: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  source: 'manual' | 'sms' | 'receipt' | 'recurring';
  isRecurring?: boolean;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly';
  sehatCoveredPkr?: number;
  episodeId?: string;
  vehicleId?: string;
  udhaarPerson?: string;
  udhaarDueDate?: string;
}

export interface MedicalEpisode {
  id: string;
  memberId: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  status: 'active' | 'recovered';
  visits: number;
  coveredPkr: number;
  coverageSource: 'sehat_card' | 'insurance' | 'none';
  outOfPocketPkr: number;
  notes?: string;
}

export type MedicalSubCategory = 'doctor' | 'pharmacy' | 'lab' | 'hospital';

export interface MedicalExpense {
  id: string;
  episodeId?: string;
  memberId: string;
  subCategory: MedicalSubCategory;
  provider: string;
  date: string; // YYYY-MM-DD
  totalBillPkr: number;
  coverageSource: 'sehat_card' | 'insurance' | 'none';
  coveredPkr: number;
  outOfPocketPkr: number;
  walletId: string;
}

export interface CommitteeMember {
  id: string;
  name: string;
  turnNumber: number;
  paid: boolean;
  paidDate?: string;
  method?: string;
  phone?: string;
  isSelf?: boolean;
}

export interface CommitteePool {
  id: string;
  name: string;
  totalPoolPkr: number;
  installmentPkr: number;
  currentTurn: number;
  totalTurns: number;
  myTurnNumber: number;
  dueDate: string; // YYYY-MM-DD
  payoutRecipient: string;
  members: CommitteeMember[];
}

export interface PsxHolding {
  id: string;
  symbol: string;
  name: string;
  shares: number;
  avgPricePkr: number;
  currentPricePkr: number;
  shariahCompliant: boolean;
}

export interface SavingsAsset {
  id: string;
  type: 'gold' | 'mutual_fund' | 'national_savings' | 'prize_bond';
  title: string;
  subtitle: string;
  currentValuePkr: number;
  weightTola?: number;
  costBasisPkr?: number;
  changePct?: number;
}

export interface MarketStockQuote {
  symbol: string;
  pricePkr: number;
  changePct?: number;
}

export interface MarketSnapshot {
  asOfDate: string;
  syncedAt: string;
  goldPerTolaPkr: number | null;
  silverPerTolaPkr: number | null;
  kse100Current: number | null;
  stocks: MarketStockQuote[];
  goldHistory6m: Array<{ month: string; ratePerTolaPkr: number }>;
  kse100History6m: Array<{ month: string; indexValue: number }>;
  summaryNote?: string;
  sources: Array<{ url: string; title?: string }>;
}

export interface UdhaarEntry {
  id: string;
  personName: string;
  phone: string;
  direction: 'lent' | 'borrowed';
  principalPkr: number;
  settledPkr: number;
  date: string;
  dueDate: string;
  note?: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  category: ExpenseCategory;
  amountPkr: number;
  dueDayOfMonth: number;
  walletId: string;
  provider?: string;
  lastPaidMonth?: string; // YYYY-MM
  autoPay: boolean;
}

export interface EventBudget {
  id: string;
  title: string;
  targetDate: string;
  targetPkr: number;
  savedPkr: number;
  category: 'islamic' | 'trip' | 'family';
}

export interface SadaqahEntry {
  id: string;
  recipient: string;
  purpose: string;
  amountPkr: number;
  date: string;
  walletId: string;
}

export interface AppSettings {
  householdName: string;
  language: LanguageCode;
  darkMode: boolean;
  provinceCode: ProvinceCode;
  scope: AppScope;
  fiqhMode: FiqhMode;
  biometricEnabled: boolean;
  smsAutoParseEnabled: boolean;
  hijriAlertsEnabled: boolean;
  monthlyIncomePkr: number;
  targetSavingsPct: number;
  dailyLimitPkr: number;
  monthlyBudgetPkr: number;
  onboardingCompleted: boolean;
  goldRatePerTolaPkr: number;
  silverNisabPkr: number;
  goldNisabPkr: number;
  khumsPaidPkr: number;
}

export interface KharchaState {
  settings: AppSettings;
  wallets: Wallet[];
  familyMembers: FamilyMember[];
  vehicles: Vehicle[];
  fuelLogs: FuelLog[];
  maintenanceLogs: MaintenanceLog[];
  transactions: Transaction[];
  medicalEpisodes: MedicalEpisode[];
  medicalExpenses: MedicalExpense[];
  committees: CommitteePool[];
  psxHoldings: PsxHolding[];
  savingsAssets: SavingsAsset[];
  udhaarEntries: UdhaarEntry[];
  recurringBills: RecurringBill[];
  eventBudgets: EventBudget[];
  sadaqahEntries: SadaqahEntry[];
  marketSnapshot?: MarketSnapshot;
  schemaVersion?: number;
  domainV2?: KharchaDomainV2;
}
