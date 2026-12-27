import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pkrToPaisa,
  paisaToPkr,
  addPaisa,
  sumPaisa,
  pctOfPaisa,
  safeDivide,
  formatPaisaAsPkr,
} from '../../utils/money';
import {
  calculateConsumedUnits,
  calculateSlabEnergyPaisa,
  estimateElectricityBill,
} from '../tariffEngine';
import {
  detectDuplicateTransactions,
  reconcileWalletBalance,
} from '../duplicateDetector';
import { evaluateSourceFreshness, createDefaultDataSources } from '../dataSources';
import { migrateKharchaState, CURRENT_SCHEMA_VERSION } from '../migrations';
import { createInitialSeedState } from '../../data/seed';
import type { ElectricityMeter, ElectricityTariff } from '../../types/domainV2';

const baseMeta = {
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  syncStatus: 'local_only' as const,
};

const sampleMeter: ElectricityMeter = {
  ...baseMeta,
  id: 'mtr-1',
  label: 'Home Main',
  provider: 'LESCO',
  referenceNumber: '12345678901234',
  provinceCode: 'PB',
  connectionType: 'single_phase',
  consumerCategory: 'domestic',
  protectionStatus: 'non_protected',
  sanctionedLoadKw: 5,
  hasNetMetering: false,
};

const sampleTariff: ElectricityTariff = {
  ...baseMeta,
  id: 'trf-lesco-test',
  provider: 'LESCO',
  tariffVersion: 'TEST-V1',
  effectiveDate: '2026-10-01',
  consumerCategory: 'domestic',
  protectionStatus: 'non_protected',
  slabs: [
    { minUnits: 0, maxUnits: 100, ratePaisaPerUnit: 2000 }, // PKR 20
    { minUnits: 101, maxUnits: 200, ratePaisaPerUnit: 3000 }, // PKR 30
    { minUnits: 201, maxUnits: null, ratePaisaPerUnit: 4000 }, // PKR 40
  ],
  fixedChargePaisa: 20000, // PKR 200
  peakRatePaisa: 4800,
  offPeakRatePaisa: 3400,
  fcaPaisaPerUnit: 150, // PKR 1.50
  quarterlyAdjPaisaPerUnit: 100, // PKR 1.00
  electricityDutyPct: 1.5,
  gstPct: 18,
  otherSurchargesPaisa: 0,
  tvFeePaisa: 3500, // PKR 35
  sourceNote: 'Synthetic test fixture only',
  confidence: 'user_entered',
};

test('money: exact integer paisa arithmetic avoids floating point drift', () => {
  assert.equal(pkrToPaisa(0.1) + pkrToPaisa(0.2), 30);
  assert.equal(paisaToPkr(125050), 1250.5);
  assert.equal(addPaisa(1000, 250), 1250);
  assert.equal(sumPaisa([100, 200, 350]), 650);
  assert.equal(pctOfPaisa(100000, 2.5), 2500);
  assert.equal(safeDivide(100, 0), 0);
  assert.equal(formatPaisaAsPkr(-125000), '-PKR 1,250');
  assert.equal(formatPaisaAsPkr(125050, { showDecimals: true, showSign: true }), '+PKR 1,250.50');
});

test('tariffEngine: unit consumption validation and negative deltas', () => {
  assert.deepEqual(calculateConsumedUnits(1000, 1250), { ok: true, consumed: 250 });
  const bad = calculateConsumedUnits(1250, 1000);
  assert.equal(bad.ok, false);
});

test('tariffEngine: progressive slab calculation matches exact paisa', () => {
  const res = calculateSlabEnergyPaisa(250, sampleTariff.slabs);
  // 100*2000 + 100*3000 + 50*4000 = 200000 + 300000 + 200000 = 700000 paisa (PKR 7,000)
  assert.equal(res.totalPaisa, 700000);
  assert.equal(res.items.length, 3);
});

test('tariffEngine: returns needs_tariff_config when tariff missing for provider', () => {
  const kElectricMeter: ElectricityMeter = { ...sampleMeter, provider: 'K-Electric' };
  const res = estimateElectricityBill({
    meter: kElectricMeter,
    normalUnits: 180,
    billingDate: '2026-12-20',
    tariffs: [sampleTariff],
  });
  assert.equal(res.status, 'needs_tariff_config');
  assert.equal(res.confidence, 'unavailable');
  assert.equal(res.estimatedTotalPaisa, 0);
});

test('tariffEngine: calculates TOU peak and off-peak accurately', () => {
  const touMeter: ElectricityMeter = { ...sampleMeter, connectionType: 'three_phase_tou' };
  const res = estimateElectricityBill({
    meter: touMeter,
    normalUnits: 0,
    peakUnits: 100,
    offPeakUnits: 200,
    billingDate: '2026-12-20',
    tariffs: [sampleTariff],
  });
  assert.equal(res.status, 'calculated');
  assert.equal(res.totalUnits, 300);
  // Peak 100*4800 = 480000, Off-peak 200*3400 = 680000 -> Energy = 1160000
  assert.equal(res.energyChargesPaisa, 1160000);
  assert.equal(res.tariffVersion, 'TEST-V1');
});

test('duplicateDetector: detects exact duplicate & Raast reference match', () => {
  const existing = createInitialSeedState().transactions;
  const target = existing[0]; // Imtiaz 1950
  const matches = detectDuplicateTransactions(
    {
      amountPkr: target.amountPkr,
      date: target.date,
      merchant: 'Imtiaz Super Market',
      walletId: target.walletId,
      type: target.type,
    },
    existing
  );
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].transactionId, target.id);
  assert.ok(matches[0].score >= 90);
});

test('duplicateDetector: wallet reconciliation flags discrepancy in paisa', () => {
  const balanced = reconcileWalletBalance(10000.5, 10000.5);
  assert.equal(balanced.status, 'balanced');
  assert.equal(balanced.differencePaisa, 0);

  const off = reconcileWalletBalance(10200, 10000);
  assert.equal(off.status, 'discrepancy');
  assert.equal(off.differencePaisa, 20000);
});

test('dataSources: detects never-updated and stale sources honestly', () => {
  const sources = createDefaultDataSources();
  const nepra = sources.find((s) => s.id === 'ds-nepra')!;
  assert.equal(evaluateSourceFreshness(nepra).statusLabel, 'never_updated');
  assert.equal(evaluateSourceFreshness(nepra).isStale, true);

  const fresh = evaluateSourceFreshness(
    { ...nepra, lastSuccessfulUpdate: '2026-12-20T00:00:00.000Z' },
    Date.parse('2026-12-26T00:00:00.000Z')
  );
  assert.equal(fresh.statusLabel, 'fresh');
  assert.equal(fresh.isStale, false);
});

test('migrations: v2 to v3 migration is non-destructive and idempotent', () => {
  const seed = createInitialSeedState();
  const origTxCount = seed.transactions.length;
  const once = migrateKharchaState(seed);
  assert.equal(once.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(once.transactions.length, origTxCount);
  assert.ok(once.domainV2);
  assert.ok(once.domainV2.utilityAccounts.length >= 2);
  const mirroredCount = once.domainV2.utilityAccounts.length;

  const twice = migrateKharchaState(once);
  assert.equal(twice.domainV2!.utilityAccounts.length, mirroredCount);
});
