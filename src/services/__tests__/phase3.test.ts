import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEducationSummary,
  computeEmergencyCoverage,
  computeMonthlySavingForGoal,
  computePersonalInflation,
  computeSolarSummary,
  DEFAULT_INFLATION_BASKET_ITEMS,
} from '../phase3Analytics';
import type {
  InflationBasket,
  InflationPriceHistory,
  SchoolFee,
  SolarReading,
  SolarSystem,
} from '../../types/domainV2';

const meta = {
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  syncStatus: 'local_only' as const,
};

test('solar: uses separate import and export rates and computes payback accurately', () => {
  const sys: SolarSystem = {
    ...meta,
    id: 'sol-1',
    name: '10kW Hybrid',
    capacityKw: 10,
    inverterBrand: 'Growatt',
    inverterModel: 'MOD10K',
    installationDate: '2026-01-01',
    installationCostPaisa: 120000000, // PKR 1,200,000
    netMeteringEnabled: true,
    importRatePaisaPerUnit: 5000, // PKR 50/kWh
    exportRatePaisaPerUnit: 2000, // PKR 20/kWh (NOT equal!)
  };
  const readings: SolarReading[] = [
    {
      ...meta,
      id: 'sr-1',
      systemId: 'sol-1',
      readingDate: '2026-11-30',
      generatedKwh: 1000,
      gridImportKwh: 200,
      gridExportKwh: 600,
      source: 'manual',
    },
  ];

  const sum = computeSolarSummary(sys, readings);
  assert.equal(sum.selfConsumedKwh, 400);
  assert.equal(sum.householdConsumedKwh, 600);
  // Avoided import = 400 * 5000 = 2,000,000 paisa; Export credit = 600 * 2000 = 1,200,000 paisa
  assert.equal(sum.exportCreditPaisa, 1200000);
  assert.equal(sum.estimatedSavingsPaisa, 3200000); // PKR 32,000
  assert.equal(sum.paybackMonths, 37.5); // 1,200,000 / 32,000
});

test('education: partial payments and zero income edge case', () => {
  const fees: SchoolFee[] = [
    {
      ...meta,
      id: 'f-1',
      educationRecordId: 'e-1',
      studentMemberId: 'kid-1',
      feeType: 'tuition',
      billingMonth: '2026-12',
      amountPaisa: 2000000,
      paidPaisa: 1000000,
      dueDate: '2026-12-05',
      status: 'partial',
    },
  ];
  const res = computeEducationSummary(fees, '2026', 200000);
  assert.equal(res.totalBilledPaisa, 2000000);
  assert.equal(res.totalPaidPaisa, 1000000);
  assert.equal(res.totalOutstandingPaisa, 1000000);
  assert.equal(res.pctOfAnnualIncome, 0.8);

  const zeroInc = computeEducationSummary(fees, '2026', 0);
  assert.equal(zeroInc.pctOfAnnualIncome, 0);
});

test('emergency: computes 3-month and 6-month coverage & ETA', () => {
  const cov = computeEmergencyCoverage(
    {
      currentPaisa: 30000000, // PKR 300,000
      targetPaisa: 60000000, // PKR 600,000
      monthlyContributionPaisa: 5000000, // PKR 50,000
    },
    10000000 // PKR 100,000/mo essential
  );
  assert.equal(cov.monthsCovered, 3);
  assert.equal(cov.threeMonthPct, 100);
  assert.equal(cov.sixMonthPct, 50);
  assert.equal(cov.monthsToTarget, 6);
});

test('inflation: calculates personal basket MoM increase and purchasing power drop', () => {
  const basket: InflationBasket = {
    ...meta,
    id: 'b-1',
    name: 'Test Basket',
    itemKeys: [DEFAULT_INFLATION_BASKET_ITEMS[0]], // atta 20 kg
  };
  const history: InflationPriceHistory[] = [
    { ...meta, id: 'h-1', basketId: 'b-1', itemKey: 'atta', month: '2026-10', unitPricePaisa: 10000, source: 'recorded' },
    { ...meta, id: 'h-2', basketId: 'b-1', itemKey: 'atta', month: '2026-11', unitPricePaisa: 12500, source: 'recorded' },
  ];
  const res = computePersonalInflation(basket, history);
  assert.equal(res.latestCostPaisa, 250000);
  assert.equal(res.momChangePct, 25);
  assert.equal(res.purchasingPowerDropPct, 20);
});

test('seasonal: calculates required monthly saving to reach target date', () => {
  const calc = computeMonthlySavingForGoal(6000000, 0, '2026-12-01', '2027-05-30');
  assert.equal(calc.monthsRemaining, 6);
  assert.equal(calc.requiredMonthlyPaisa, 1000000);
});
