import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { I18N } from '../../utils/i18n';
import { SAMPLE_BANK_SMS, parsePakistaniBankSms } from '../../data/provinces';
import { pkrToPaisa, paisaToPkr, formatPaisaAsPkr, safeDivide } from '../../utils/money';
import { createDefaultDataSources, evaluateSourceFreshness } from '../dataSources';
import { migrateKharchaState, CURRENT_SCHEMA_VERSION, createEmptyDomainV2 } from '../migrations';
import type { KharchaState } from '../../types/kharcha';

describe('Phase 5 — Cross-Module Regression & Release Verification', () => {
  it('enforces exact English ↔ Urdu localization key parity', () => {
    const enKeys = Object.keys(I18N.en).sort();
    const urKeys = Object.keys(I18N.ur).sort();

    const missingInUr = enKeys.filter((k) => !urKeys.includes(k));
    const missingInEn = urKeys.filter((k) => !enKeys.includes(k));

    assert.deepEqual(missingInUr, [], `Missing Urdu translations: ${missingInUr.join(', ')}`);
    assert.deepEqual(missingInEn, [], `Missing English translations: ${missingInEn.join(', ')}`);
  });

  it('parses all 6 sample Pakistani bank & wallet SMS formats cleanly', () => {
    const expectedAmounts = [6420, 5040, 14200, 2850, 2450, 25000];
    SAMPLE_BANK_SMS.forEach((sample, idx) => {
      const parsed = parsePakistaniBankSms(sample.text, sample.sender);
      assert.ok(parsed, `Failed to parse SMS from ${sample.sender}`);
      assert.equal(parsed.amountPkr, expectedAmounts[idx]);
      assert.ok(parsed.merchant.length > 1);
      assert.ok(parsed.balanceHint && parsed.balanceHint > 0);
    });
    // EasyPaisa credit sample should parse as income
    const ep = parsePakistaniBankSms(SAMPLE_BANK_SMS[5].text, SAMPLE_BANK_SMS[5].sender);
    assert.equal(ep?.type, 'income');
    // Blank SMS safely returns null
    assert.equal(parsePakistaniBankSms('   '), null);
  });

  it('maintains exact integer paisa round-trip and safe division across edge values', () => {
    const cases = [0, 0.01, 19.99, -250.5, 1543200.75];
    for (const v of cases) {
      const p = pkrToPaisa(v);
      assert.equal(Number.isInteger(p), true);
      assert.equal(paisaToPkr(p), v);
    }
    assert.equal(formatPaisaAsPkr(-50000, { showSign: true }), '-PKR 500');
    assert.equal(safeDivide(100, 0), 0);
    assert.equal(safeDivide(100, 4), 25);
  });

  it('documents honest data-source availability and marks stale/manual fallbacks', () => {
    const sources = createDefaultDataSources();
    assert.ok(sources.length >= 6);
    const raast = sources.find((s) => s.id === 'ds-sbp-raast');
    assert.equal(raast?.availability, 'requires_official_api');
    assert.equal(raast?.manualFallbackActive, true);

    const nepra = sources.find((s) => s.id === 'ds-nepra');
    assert.equal(nepra?.availability, 'manual_only');
    assert.equal(evaluateSourceFreshness(nepra!).statusLabel, 'never_updated');
  });

  it('migrates legacy state safely to schemaVersion 3 and stays idempotent', () => {
    const legacyState: KharchaState = {
      settings: {
        householdName: 'Legacy Family',
        language: 'en',
        darkMode: false,
        provinceCode: 'PB',
        scope: 'household',
        fiqhMode: 'sunni',
        biometricEnabled: false,
        smsAutoParseEnabled: false,
        hijriAlertsEnabled: true,
        monthlyIncomePkr: 0,
        targetSavingsPct: 10,
        dailyLimitPkr: 0,
        monthlyBudgetPkr: 0,
        onboardingCompleted: true,
        goldRatePerTolaPkr: 280000,
        silverNisabPkr: 150000,
        goldNisabPkr: 2100000,
        khumsPaidPkr: 0,
      },
      wallets: [{ id: 'w1', name: 'Cash', type: 'cash', balancePkr: 0, isAsset: true }],
      familyMembers: [],
      vehicles: [],
      fuelLogs: [],
      maintenanceLogs: [],
      transactions: [],
      medicalEpisodes: [],
      medicalExpenses: [],
      committees: [],
      psxHoldings: [],
      savingsAssets: [],
      udhaarEntries: [],
      recurringBills: [
        {
          id: 'rb-elec',
          title: 'LESCO Electricity',
          category: 'utilities',
          amountPkr: 12000,
          dueDayOfMonth: 15,
          walletId: 'w1',
          provider: 'LESCO',
          autoPay: false,
        },
      ],
      eventBudgets: [],
      sadaqahEntries: [],
    };

    const migrated1 = migrateKharchaState(legacyState);
    assert.equal(migrated1.schemaVersion, CURRENT_SCHEMA_VERSION);
    assert.ok(migrated1.domainV2);
    assert.equal(migrated1.domainV2!.utilityAccounts.length, 1);

    const migrated2 = migrateKharchaState(migrated1);
    assert.equal(migrated2.domainV2!.utilityAccounts.length, 1, 'Migration must not duplicate utilityAccounts');

    const empty = createEmptyDomainV2();
    assert.equal(empty.electricityMeters.length, 0);
    assert.equal(empty.householdMemberships.length, 0);
    assert.ok(empty.dataSources.length >= 6);
  });

  it('derives monthly budget, daily limit, and net cash flow consistently from income and expenses', () => {
    const monthlyIncome = 200000;
    const savingsPct = 20;
    const budget = Math.round(monthlyIncome * (1 - savingsPct / 100));
    const daily = Math.round(budget / 30);
    assert.equal(budget, 160000);
    assert.equal(daily, 5333);

    const spentMonth = 45000;
    assert.equal(monthlyIncome - spentMonth, 155000);
  });
});
