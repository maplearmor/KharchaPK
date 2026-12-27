/**
 * Non-destructive schema migration layer for KharchaPK.
 * Preserves all existing v2 user data while initializing normalized v2
 * extension collections and audit logging.
 */

import type { KharchaState } from '../types/kharcha';
import type {
  KharchaDomainV2,
  UtilityAccount,
  UtilityServiceType,
} from '../types/domainV2';
import { createDefaultDataSources } from './dataSources';
import { pkrToPaisa } from '../utils/money';

export const CURRENT_SCHEMA_VERSION = 3;

function inferUtilityServiceType(title: string, category: string): UtilityServiceType {
  const text = `${title} ${category}`.toLowerCase();
  if (/k-electric|lesco|mepco|fesco|gepco|iesco|hesco|sepco|pesco|qesco|tesco|electric|bijli/.test(text)) {
    return 'electricity';
  }
  if (/ssgc|sngpl|gas|lpg/.test(text)) return 'gas';
  if (/wasa|kwsb|water|wssp|cda/.test(text)) return 'water';
  if (/stormfiber|ptcl|nayatel|transworld|fiber|internet|broadband/.test(text)) return 'internet';
  if (/jazz|telenor|zong|ufone|sco|mobile|postpaid/.test(text)) return 'mobile_package';
  if (/cable|tv/.test(text)) return 'cable_tv';
  if (/netflix|spotify|youtube|stream/.test(text)) return 'streaming';
  return 'other';
}

export function createEmptyDomainV2(nowIso: string = new Date().toISOString()): KharchaDomainV2 {
  return {
    electricityMeters: [],
    electricityReadings: [],
    electricityBills: [],
    electricityTariffs: [],
    solarSystems: [],
    solarReadings: [],
    groceryProducts: [],
    groceryPrices: [],
    groceryPurchases: [],
    shoppingLists: [],
    educationRecords: [],
    schoolFees: [],
    incomeRecords: [],
    salaryAllocations: [],
    paymentReferences: [],
    reconciliationRecords: [],
    emergencyFunds: [],
    inflationBaskets: [],
    inflationPriceHistory: [],
    utilityAccounts: [],
    subscriptionRecords: [],
    seasonalSavingsGoals: [],
    householdMemberships: [],
    householdPermissions: [],
    financialInsights: [],
    dataSources: createDefaultDataSources(),
    auditLog: [
      {
        id: `aud-init-${Date.now().toString(36)}`,
        entityTable: 'schema',
        entityId: 'root',
        action: 'migrate',
        summary: `Initialized KharchaPK schema v${CURRENT_SCHEMA_VERSION} normalized extension layer.`,
        timestamp: nowIso,
      },
    ],
  };
}

/**
 * Safely migrates any saved KharchaState up to CURRENT_SCHEMA_VERSION.
 * Idempotent: running twice produces no duplicate records.
 */
export function migrateKharchaState(rawState: KharchaState): KharchaState {
  const nowIso = new Date().toISOString();
  const existingVersion = rawState.schemaVersion ?? 2;

  if (existingVersion >= CURRENT_SCHEMA_VERSION && rawState.domainV2) {
    // Ensure dataSources always includes newly registered official sources
    const existingIds = new Set(rawState.domainV2.dataSources.map((s) => s.id));
    const missingSources = createDefaultDataSources().filter((s) => !existingIds.has(s.id));
    if (missingSources.length === 0) return rawState;
    return {
      ...rawState,
      domainV2: {
        ...rawState.domainV2,
        dataSources: [...rawState.domainV2.dataSources, ...missingSources],
      },
    };
  }

  const baseDomain = rawState.domainV2 ?? createEmptyDomainV2(nowIso);

  // Non-destructively mirror existing utility/telecom recurring bills into utilityAccounts
  const existingUtilityIds = new Set(baseDomain.utilityAccounts.map((u) => u.id));
  const migratedUtilities: UtilityAccount[] = [...baseDomain.utilityAccounts];

  for (const bill of rawState.recurringBills ?? []) {
    if (bill.category !== 'utilities' && bill.category !== 'telecom') continue;
    const mappedId = `ua-from-${bill.id}`;
    if (existingUtilityIds.has(mappedId)) continue;
    migratedUtilities.push({
      id: mappedId,
      serviceType: inferUtilityServiceType(bill.title, bill.category),
      provider: bill.provider || bill.title,
      accountTitle: bill.title,
      dueDayOfMonth: bill.dueDayOfMonth,
      usualAmountPaisa: pkrToPaisa(bill.amountPkr),
      walletId: bill.walletId,
      reminderDaysBefore: 3,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      syncStatus: 'local_only',
    });
  }

  const migrationEntry = {
    id: `aud-mig-${Date.now().toString(36)}`,
    entityTable: 'schema',
    entityId: 'root',
    action: 'migrate' as const,
    summary: `Migrated schema v${existingVersion} → v${CURRENT_SCHEMA_VERSION} (${migratedUtilities.length} utility accounts mirrored non-destructively).`,
    timestamp: nowIso,
  };

  return {
    ...rawState,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    domainV2: {
      ...baseDomain,
      utilityAccounts: migratedUtilities,
      dataSources:
        baseDomain.dataSources.length > 0
          ? baseDomain.dataSources
          : createDefaultDataSources(),
      auditLog: [migrationEntry, ...baseDomain.auditLog].slice(0, 200),
    },
  };
}
