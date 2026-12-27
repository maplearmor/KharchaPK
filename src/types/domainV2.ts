/**
 * KharchaPK Normalized Domain Schema v2
 *
 * Designed for:
 * - Integer paisa currency precision (*Paisa fields)
 * - Full auditability (createdAt, updatedAt, archivedAt, syncStatus)
 * - Non-destructive history preservation (never hard-delete financial history)
 * - Offline-first persistence with clear sync conflict states
 *
 * Maps 1:1 to future Drift/SQLite/SQLCipher tables when ported to Flutter.
 */

import type { ExpenseCategory, ProvinceCode } from './kharcha';
import type { Paisa } from '../utils/money';

export type SyncStatus = 'local_only' | 'pending' | 'synced' | 'conflict';

export interface BaseRecord {
  id: string;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
  archivedAt?: string; // Soft-delete timestamp to preserve financial history
  syncStatus: SyncStatus;
}

export interface AuditLogEntry {
  id: string;
  entityTable: string;
  entityId: string;
  action: 'create' | 'update' | 'archive' | 'reconcile' | 'migrate';
  summary: string;
  previousValueJson?: string;
  nextValueJson?: string;
  actorMemberId?: string;
  timestamp: string; // ISO-8601
}

// ---------------------------------------------------------------------------
// Module A — Smart Electricity & Bijli Bill Manager
// ---------------------------------------------------------------------------

export type ElectricityDisco =
  | 'LESCO'
  | 'MEPCO'
  | 'FESCO'
  | 'GEPCO'
  | 'IESCO'
  | 'K-Electric'
  | 'HESCO'
  | 'SEPCO'
  | 'PESCO'
  | 'QESCO'
  | 'TESCO';

export type ConsumerCategory = 'domestic' | 'commercial' | 'agricultural' | 'industrial';
export type ProtectionStatus = 'lifeline' | 'protected' | 'non_protected';
export type MeterConnectionType = 'single_phase' | 'three_phase_tou';

export interface ElectricityMeter extends BaseRecord {
  label: string;
  provider: ElectricityDisco;
  referenceNumber: string;
  consumerId?: string;
  provinceCode: ProvinceCode;
  connectionType: MeterConnectionType;
  consumerCategory: ConsumerCategory;
  protectionStatus: ProtectionStatus;
  sanctionedLoadKw: number;
  hasNetMetering: boolean;
  linkedWalletId?: string;
}

export interface ElectricityReading extends BaseRecord {
  meterId: string;
  readingDate: string; // YYYY-MM-DD
  normalUnits: number; // kWh cumulative meter reading
  peakUnits?: number; // TOU peak cumulative reading
  offPeakUnits?: number; // TOU off-peak cumulative reading
  consumedUnits: number; // Calculated delta vs previous reading
  consumedPeakUnits?: number;
  consumedOffPeakUnits?: number;
  source: 'manual' | 'ocr' | 'csv';
  notes?: string;
}

export interface TariffSlab {
  minUnits: number;
  maxUnits: number | null; // null = unbounded
  ratePaisaPerUnit: Paisa;
}

export type TariffConfidence = 'verified_official' | 'user_entered' | 'unavailable';

export interface ElectricityTariff extends BaseRecord {
  provider: ElectricityDisco;
  tariffVersion: string;
  effectiveDate: string; // YYYY-MM-DD
  consumerCategory: ConsumerCategory;
  protectionStatus: ProtectionStatus;
  slabs: TariffSlab[];
  fixedChargePaisa: Paisa;
  peakRatePaisa?: Paisa;
  offPeakRatePaisa?: Paisa;
  fcaPaisaPerUnit: Paisa;
  quarterlyAdjPaisaPerUnit: Paisa;
  electricityDutyPct: number;
  gstPct: number;
  otherSurchargesPaisa: Paisa;
  tvFeePaisa: Paisa;
  sourceNote: string; // Notification/source reference
  confidence: TariffConfidence;
}

export interface ElectricityBill extends BaseRecord {
  meterId: string;
  billingMonth: string; // YYYY-MM
  issueDate?: string;
  dueDate?: string;
  paidDate?: string;
  unitsBilled: number;
  peakUnitsBilled?: number;
  offPeakUnitsBilled?: number;
  tariffId?: string;
  tariffVersion?: string;
  estimatedChargePaisa?: Paisa;
  actualBillPaisa: Paisa;
  withinDuePaisa?: Paisa;
  afterDuePaisa?: Paisa;
  status: 'estimated' | 'unpaid' | 'paid' | 'overdue';
  receiptUri?: string;
  linkedTransactionId?: string;
  source: 'manual' | 'ocr' | 'csv';
}

// ---------------------------------------------------------------------------
// Module B — Solar & Net Metering Manager
// ---------------------------------------------------------------------------

export interface SolarSystem extends BaseRecord {
  name: string;
  capacityKw: number;
  inverterBrand: string;
  inverterModel: string;
  installationDate: string; // YYYY-MM-DD
  installationCostPaisa: Paisa;
  batteryCapacityKwh?: number;
  netMeteringEnabled: boolean;
  linkedMeterId?: string;
  importRatePaisaPerUnit?: Paisa;
  exportRatePaisaPerUnit?: Paisa;
  agreementNote?: string;
}

export interface SolarReading extends BaseRecord {
  systemId: string;
  readingDate: string; // YYYY-MM-DD
  generatedKwh: number;
  gridImportKwh: number;
  gridExportKwh: number;
  batteryChargeKwh?: number;
  batteryDischargeKwh?: number;
  estimatedSavingPaisa?: Paisa;
  errorNotes?: string;
  maintenanceNote?: string;
  source: 'manual' | 'csv' | 'inverter_api';
}

// ---------------------------------------------------------------------------
// Module C — Kiryana & Grocery Intelligence
// ---------------------------------------------------------------------------

export type GroceryCategory = 'food' | 'household' | 'gas_cylinder' | 'other';
export type GroceryUnit = 'kg' | 'g' | 'litre' | 'ml' | 'dozen' | 'packet' | 'unit' | 'cylinder';

export interface GroceryProduct extends BaseRecord {
  name: string;
  urduName?: string;
  category: GroceryCategory;
  defaultUnit: GroceryUnit;
  isEssentialBasketItem: boolean;
}

export interface GroceryPriceRecord extends BaseRecord {
  productId: string;
  storeName: string;
  pricePaisa: Paisa;
  quantity: number;
  unit: GroceryUnit;
  unitPricePaisa: Paisa; // Normalized per 1 unit
  recordedDate: string; // YYYY-MM-DD
  source: 'manual' | 'ocr' | 'csv';
}

export interface GroceryPurchase extends BaseRecord {
  storeName: string;
  purchaseDate: string; // YYYY-MM-DD
  totalPaisa: Paisa;
  walletId?: string;
  isSharedHousehold: boolean;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unit: GroceryUnit;
    lineTotalPaisa: Paisa;
  }>;
  linkedTransactionId?: string;
  receiptUri?: string;
}

export interface ShoppingList extends BaseRecord {
  title: string;
  isRecurring: boolean;
  recurrenceRule?: 'weekly' | 'biweekly' | 'monthly';
  items: Array<{
    productId?: string;
    name: string;
    quantity: number;
    unit: GroceryUnit;
    estimatedUnitPricePaisa?: Paisa;
    checked: boolean;
  }>;
}

// ---------------------------------------------------------------------------
// Module D — Education & Children's Expense Manager
// ---------------------------------------------------------------------------

export interface EducationRecord extends BaseRecord {
  studentMemberId: string;
  schoolName: string;
  gradeOrClass?: string;
  monthlyTuitionPaisa: Paisa;
  transportFeePaisa?: Paisa;
  academyFeePaisa?: Paisa;
  dueDayOfMonth: number;
  active: boolean;
}

export type SchoolFeeType =
  | 'tuition'
  | 'admission'
  | 'examination'
  | 'books_stationery'
  | 'uniform'
  | 'transport'
  | 'academy'
  | 'other';

export interface SchoolFee extends BaseRecord {
  educationRecordId: string;
  studentMemberId: string;
  feeType: SchoolFeeType;
  billingMonth?: string; // YYYY-MM
  amountPaisa: Paisa;
  paidPaisa: Paisa;
  dueDate: string; // YYYY-MM-DD
  paidDate?: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  linkedTransactionId?: string;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Module E — Salary, Payday & Cash Flow Intelligence
// ---------------------------------------------------------------------------

export type IncomeType =
  | 'monthly_salary'
  | 'weekly_income'
  | 'daily_wage'
  | 'freelance'
  | 'business'
  | 'rental'
  | 'remittance'
  | 'bonus'
  | 'advance'
  | 'other';

export interface IncomeRecord extends BaseRecord {
  title: string;
  incomeType: IncomeType;
  expectedAmountPaisa: Paisa;
  actualAmountPaisa: Paisa;
  deductionsPaisa: Paisa;
  expectedDate: string; // YYYY-MM-DD
  receivedDate?: string;
  walletId?: string;
  delayDays: number;
  status: 'expected' | 'received' | 'delayed' | 'partial';
  linkedTransactionId?: string;
  notes?: string;
}

export type AllocationBucket =
  | 'bills'
  | 'grocery'
  | 'school'
  | 'medical'
  | 'transport'
  | 'savings'
  | 'committee'
  | 'zakat_sadaqah'
  | 'personal';

export interface SalaryAllocation extends BaseRecord {
  name: string;
  paydayOfMonth: number; // 1..31
  allocations: Array<{
    bucket: AllocationBucket;
    percentage: number;
    fixedPaisa?: Paisa;
  }>;
}

// ---------------------------------------------------------------------------
// Module F — Pakistan Digital Payment & Reconciliation
// ---------------------------------------------------------------------------

export type PaymentRail = 'raast_p2p' | 'raast_p2m' | 'ibft' | 'pos' | 'wallet_transfer' | 'cash' | 'cheque';

export interface PaymentReference extends BaseRecord {
  transactionId?: string;
  walletId: string;
  rail: PaymentRail;
  referenceCode: string;
  senderOrReceiver?: string;
  amountPaisa: Paisa;
  direction: 'in' | 'out';
  valueDate: string; // YYYY-MM-DD
  source: 'manual' | 'sms_paste' | 'csv_statement';
  matchedTransactionId?: string;
  duplicateOfId?: string;
}

export interface ReconciliationRecord extends BaseRecord {
  walletId: string;
  statementDate: string; // YYYY-MM-DD
  statementBalancePaisa: Paisa;
  ledgerBalancePaisa: Paisa;
  differencePaisa: Paisa;
  matchedCount: number;
  unmatchedCount: number;
  duplicateCount: number;
  status: 'balanced' | 'discrepancy';
  notes?: string;
}

// ---------------------------------------------------------------------------
// Module H — Emergency Fund & Inflation Tracker
// ---------------------------------------------------------------------------

export interface EmergencyFund extends BaseRecord {
  name: string;
  targetPaisa: Paisa;
  currentPaisa: Paisa;
  monthlyContributionPaisa: Paisa;
  linkedWalletId?: string;
  targetDate?: string;
  history: Array<{
    id: string;
    date: string;
    type: 'contribution' | 'withdrawal';
    amountPaisa: Paisa;
    note?: string;
  }>;
}

export interface InflationBasket extends BaseRecord {
  name: string;
  itemKeys: Array<{
    key: string;
    label: string;
    unit: string;
    monthlyQuantity: number;
  }>;
}

export interface InflationPriceHistory extends BaseRecord {
  basketId: string;
  itemKey: string;
  month: string; // YYYY-MM
  unitPricePaisa: Paisa;
  source: 'recorded' | 'manual' | 'official_cpi_ref';
}

// ---------------------------------------------------------------------------
// Module I — Smart Utility & Subscription Center
// ---------------------------------------------------------------------------

export type UtilityServiceType =
  | 'electricity'
  | 'gas'
  | 'water'
  | 'internet'
  | 'mobile_package'
  | 'cable_tv'
  | 'streaming'
  | 'landline'
  | 'other';

export interface UtilityAccount extends BaseRecord {
  serviceType: UtilityServiceType;
  provider: string; // e.g. K-Electric, SSGC, PTCL, Nayatel, StormFiber, Transworld
  accountTitle: string;
  referenceNumber?: string;
  consumerId?: string;
  dueDayOfMonth: number;
  usualAmountPaisa: Paisa;
  walletId?: string;
  reminderDaysBefore: number;
  active: boolean;
}

export interface SubscriptionRecord extends BaseRecord {
  utilityAccountId?: string;
  title: string;
  provider: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
  amountPaisa: Paisa;
  nextDueDate: string; // YYYY-MM-DD
  status: 'active' | 'paused' | 'cancelled';
  lastPaidDate?: string;
  receiptUri?: string;
}

// ---------------------------------------------------------------------------
// Module J — Pakistani Family & Seasonal Planner
// ---------------------------------------------------------------------------

export type SeasonalEventType =
  | 'ramadan'
  | 'eid_ul_fitr'
  | 'eid_ul_adha'
  | 'chand_raat'
  | 'ashura'
  | 'shab_e_barat'
  | 'pakistan_day'
  | 'independence_day'
  | 'school_admission'
  | 'wedding'
  | 'winter_heating'
  | 'summer_electricity'
  | 'vacation'
  | 'renovation'
  | 'custom';

export interface SeasonalSavingsGoal extends BaseRecord {
  title: string;
  eventType: SeasonalEventType;
  targetDate: string; // YYYY-MM-DD
  isDateConfirmedByAuthority: boolean; // False for unconfirmed moon-sighting dates
  hijriDateNote?: string;
  targetPaisa: Paisa;
  savedPaisa: Paisa;
  monthlyContributionPaisa: Paisa;
  category: ExpenseCategory;
}

// ---------------------------------------------------------------------------
// Family Finance & Access Permissions
// ---------------------------------------------------------------------------

export type HouseholdRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface HouseholdMembership extends BaseRecord {
  memberId: string;
  displayName: string;
  role: HouseholdRole;
  privateWalletIds: string[];
  inviteStatus: 'active' | 'invited' | 'revoked';
}

export interface HouseholdPermission extends BaseRecord {
  membershipId: string;
  canViewSharedLedger: boolean;
  canEditSharedBills: boolean;
  canManageBudgets: boolean;
  canManageMembers: boolean;
  canViewPrivateWallets: boolean;
  canExportReports: boolean;
}

// ---------------------------------------------------------------------------
// Smart Advisor Insights
// ---------------------------------------------------------------------------

export type InsightKind =
  | 'anomaly'
  | 'budget_recommendation'
  | 'cash_flow_warning'
  | 'grocery_price_alert'
  | 'utility_comparison'
  | 'savings_tip'
  | 'duplicate_alert'
  | 'monthly_summary';

export type InsightBasis = 'actual_records' | 'calculated_estimate' | 'ai_suggestion';

export interface FinancialInsight extends BaseRecord {
  kind: InsightKind;
  basis: InsightBasis;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'critical';
  relatedEntityId?: string;
  dismissed: boolean;
}

// ---------------------------------------------------------------------------
// Centralized Data Source Registry
// ---------------------------------------------------------------------------

export type DataSourceAvailability = 'available' | 'manual_only' | 'requires_official_api' | 'unavailable';

export interface DataSourceRecord {
  id: string;
  name: string;
  organization: string;
  category: 'electricity' | 'fuel_gas' | 'cpi_inflation' | 'payments' | 'calendar' | 'markets';
  officialUrl: string;
  availability: DataSourceAvailability;
  termsNote: string;
  staleAfterDays: number;
  lastSuccessfulUpdate?: string; // ISO-8601
  lastAttemptAt?: string;
  lastError?: string;
  manualFallbackActive: boolean;
}

// ---------------------------------------------------------------------------
// Aggregate v2 Extension Container inside KharchaState
// ---------------------------------------------------------------------------

export interface KharchaDomainV2 {
  electricityMeters: ElectricityMeter[];
  electricityReadings: ElectricityReading[];
  electricityBills: ElectricityBill[];
  electricityTariffs: ElectricityTariff[];
  solarSystems: SolarSystem[];
  solarReadings: SolarReading[];
  groceryProducts: GroceryProduct[];
  groceryPrices: GroceryPriceRecord[];
  groceryPurchases: GroceryPurchase[];
  shoppingLists: ShoppingList[];
  educationRecords: EducationRecord[];
  schoolFees: SchoolFee[];
  incomeRecords: IncomeRecord[];
  salaryAllocations: SalaryAllocation[];
  paymentReferences: PaymentReference[];
  reconciliationRecords: ReconciliationRecord[];
  emergencyFunds: EmergencyFund[];
  inflationBaskets: InflationBasket[];
  inflationPriceHistory: InflationPriceHistory[];
  utilityAccounts: UtilityAccount[];
  subscriptionRecords: SubscriptionRecord[];
  seasonalSavingsGoals: SeasonalSavingsGoal[];
  householdMemberships: HouseholdMembership[];
  householdPermissions: HouseholdPermission[];
  financialInsights: FinancialInsight[];
  dataSources: DataSourceRecord[];
  auditLog: AuditLogEntry[];
}
