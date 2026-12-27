import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { answerAdvisorQuestion, generateLocalInsights } from '../smartAdvisor';
import { ROLE_TEMPLATES, canViewWallet, filterVisibleWallets } from '../familyPermissions';
import { createEmptyDomainV2 } from '../migrations';
import { todayIso } from '../../utils/hijri';
import type { KharchaState } from '../../types/kharcha';
import type { HouseholdMembership, HouseholdPermission } from '../../types/domainV2';

function makeTestState(): KharchaState {
  const today = todayIso();
  const year = today.slice(0, 4);
  const month = today.slice(0, 7);
  const now = new Date().toISOString();

  const domainV2 = createEmptyDomainV2();
  domainV2.seasonalSavingsGoals.push({
    id: 'goal-eid',
    title: 'Eid-ul-Fitr Clothes',
    eventType: 'eid_ul_fitr',
    targetDate: `${Number(year) + 1}-03-20`,
    isDateConfirmedByAuthority: false,
    targetPaisa: 6000000, // 60,000 PKR
    savedPaisa: 2000000, // 20,000 PKR
    monthlyContributionPaisa: 0,
    category: 'other',
    createdAt: now,
    updatedAt: now,
    syncStatus: 'local_only',
  });

  return {
    schemaVersion: 3,
    settings: {
      householdName: 'Test Home',
      provinceCode: 'PB',
      language: 'en',
      darkMode: false,
      scope: 'household',
      fiqhMode: 'sunni',
      biometricEnabled: false,
      smsAutoParseEnabled: false,
      hijriAlertsEnabled: true,
      monthlyIncomePkr: 200000,
      targetSavingsPct: 20,
      monthlyBudgetPkr: 50000,
      dailyLimitPkr: 3000,
      onboardingCompleted: true,
      goldRatePerTolaPkr: 280000,
      silverNisabPkr: 150000,
      goldNisabPkr: 2100000,
      khumsPaidPkr: 0,
    },
    familyMembers: [
      { id: 'fm-self', name: 'Ali', age: 36, relation: 'self', sehatCard: true },
      { id: 'fm-kid', name: 'Ayesha', age: 8, relation: 'child', sehatCard: true },
    ],
    wallets: [
      { id: 'w-shared', name: 'Meezan Shared', type: 'bank', balancePkr: 80000, isAsset: true },
      { id: 'w-private', name: 'Personal SadaPay', type: 'digital_bank', balancePkr: 30000, isAsset: true },
    ],
    transactions: [
      {
        id: 't1',
        type: 'expense',
        amountPkr: 12000,
        merchant: 'Imtiaz Super Market',
        category: 'kiryana',
        walletId: 'w-shared',
        date: `${month}-02`,
        source: 'manual',
      },
      {
        id: 't2',
        type: 'expense',
        amountPkr: 12000,
        merchant: 'Imtiaz Super Market',
        category: 'kiryana',
        walletId: 'w-shared',
        date: `${month}-02`,
        source: 'manual',
      },
      {
        id: 't3',
        type: 'expense',
        amountPkr: 2000,
        merchant: 'Bakery',
        category: 'dining',
        walletId: 'w-shared',
        date: `${month}-03`,
        source: 'manual',
      },
      {
        id: 't4',
        type: 'expense',
        amountPkr: 30000,
        merchant: 'Electronics Store',
        category: 'other',
        walletId: 'w-shared',
        date: `${month}-04`,
        source: 'manual',
      },
    ],
    recurringBills: [
      {
        id: 'rb1',
        title: 'LESCO Bill',
        category: 'utilities',
        amountPkr: 20000,
        dueDayOfMonth: 15,
        walletId: 'w-shared',
        autoPay: false,
      },
    ],
    committees: [],
    psxHoldings: [],
    savingsAssets: [],
    medicalEpisodes: [],
    medicalExpenses: [
      {
        id: 'med1',
        memberId: 'fm-kid',
        date: `${month}-05`,
        provider: 'Children Hospital',
        subCategory: 'doctor',
        totalBillPkr: 5000,
        coverageSource: 'sehat_card',
        coveredPkr: 2000,
        outOfPocketPkr: 3000,
        walletId: 'w-shared',
      },
    ],
    vehicles: [],
    fuelLogs: [
      {
        id: 'fl1',
        vehicleId: 'v1',
        date: `${year}-06-10`,
        station: 'PSO',
        liters: 30,
        pricePerLiterPkr: 250,
        totalPkr: 7500,
        odometerKm: 12000,
        walletId: 'w-shared',
      },
    ],
    maintenanceLogs: [
      {
        id: 'ml1',
        vehicleId: 'v1',
        date: `${year}-06-15`,
        title: 'Oil Change',
        category: 'Service',
        odometerKm: 12000,
        costPkr: 4500,
        status: 'completed',
        walletId: 'w-shared',
      },
    ],
    sadaqahEntries: [],
    udhaarEntries: [
      {
        id: 'u1',
        personName: 'Bilal',
        phone: '03001234567',
        direction: 'lent',
        principalPkr: 15000,
        settledPkr: 5000,
        date: `${year}-06-01`,
        dueDate: `${year}-12-30`,
      },
      {
        id: 'u2',
        personName: 'Usman',
        phone: '03007654321',
        direction: 'borrowed',
        principalPkr: 4000,
        settledPkr: 0,
        date: `${year}-06-02`,
        dueDate: `${year}-12-30`,
      },
    ],
    eventBudgets: [],
    domainV2,
  };
}

describe('Phase 4 — Smart Advisor & Family RBAC', () => {
  it('answers grocery, Udhaar, kids medical, and vehicle queries strictly from ledger records', () => {
    const state = makeTestState();

    const groc = answerAdvisorQuestion('How much did I spend on groceries this month?', state);
    assert.equal(groc.basis, 'actual_records');
    assert.equal(groc.headlineMetric, 'PKR 24,000');

    const udhaar = answerAdvisorQuestion('How much money is outstanding in Udhaar?', state);
    assert.equal(udhaar.basis, 'actual_records');
    assert.equal(udhaar.headlineMetric, '+PKR 6,000');

    const med = answerAdvisorQuestion('How much have I spent on medical expenses for my children?', state);
    assert.equal(med.basis, 'actual_records');
    assert.equal(med.headlineMetric, 'PKR 3,000');

    const car = answerAdvisorQuestion('How much did my car cost me this year?', state);
    assert.equal(car.basis, 'actual_records');
    assert.equal(car.headlineMetric, 'PKR 12,000');
  });

  it('evaluates affordability check (Yes vs Stretch) and Eid monthly saving goal', () => {
    const state = makeTestState();
    // Liquid = 110,000, unpaid recurring bill = 20,000 => safe disposable = 90,000
    const yesAns = answerAdvisorQuestion('Can I afford a PKR 50,000 purchase this month?', state);
    assert.equal(yesAns.basis, 'calculated_estimate');
    assert.equal(yesAns.headlineMetric, 'Yes');

    const stretchAns = answerAdvisorQuestion('Can I afford a PKR 100,000 purchase this month?', state);
    assert.equal(stretchAns.basis, 'calculated_estimate');
    assert.equal(stretchAns.headlineMetric, 'Stretch');

    const eidAns = answerAdvisorQuestion('How much should I save monthly for Eid?', state);
    assert.equal(eidAns.basis, 'calculated_estimate');
    assert.ok(eidAns.headlineMetric?.includes('/ mo'));
  });

  it('detects budget overrun, unusual spending spike, and duplicate transaction alerts', () => {
    const state = makeTestState();
    const insights = generateLocalInsights(state);

    assert.ok(insights.some((i) => i.id === 'ins-budget-over' && i.severity === 'critical'));
    assert.ok(insights.some((i) => i.kind === 'duplicate_alert'));
    // Note: t4 is 30,000 vs avg 14,000 (not > 2.5x). Raise t4 to confirm spike detection:
    state.transactions.push({
      id: 't5',
      type: 'expense',
      amountPkr: 90000,
      merchant: 'Solar Inverter Deposit',
      category: 'other',
      walletId: 'w-shared',
      date: `${todayIso().slice(0, 7)}-06`,
      source: 'manual',
    });
    const insightsWithSpike = generateLocalInsights(state);
    assert.ok(insightsWithSpike.some((i) => i.id === 'ins-spike-t5'));
  });

  it('enforces RBAC role templates and private wallet isolation', () => {
    const now = new Date().toISOString();
    const wallets = [
      { id: 'w-shared', name: 'Shared' },
      { id: 'w-owner-priv', name: 'Owner Private' },
    ];

    const owner: HouseholdMembership = {
      id: 'ms-owner',
      memberId: 'fm-1',
      displayName: 'Owner',
      role: 'owner',
      privateWalletIds: ['w-owner-priv'],
      inviteStatus: 'active',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    const viewer: HouseholdMembership = {
      id: 'ms-viewer',
      memberId: 'fm-2',
      displayName: 'Viewer',
      role: 'viewer',
      privateWalletIds: [],
      inviteStatus: 'active',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };

    const ownerPerm: HouseholdPermission = {
      id: 'p-1',
      membershipId: owner.id,
      ...ROLE_TEMPLATES.owner,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    const viewerPerm: HouseholdPermission = {
      id: 'p-2',
      membershipId: viewer.id,
      ...ROLE_TEMPLATES.viewer,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };

    assert.equal(canViewWallet(owner, ownerPerm, 'w-owner-priv'), true);
    assert.equal(canViewWallet(viewer, viewerPerm, 'w-owner-priv'), false);

    const ownerSees = filterVisibleWallets(wallets, owner, ownerPerm, [owner, viewer]);
    const viewerSees = filterVisibleWallets(wallets, viewer, viewerPerm, [owner, viewer]);

    assert.equal(ownerSees.length, 2);
    assert.deepEqual(
      viewerSees.map((w) => w.id),
      ['w-shared']
    );
  });
});
