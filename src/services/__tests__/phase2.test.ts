import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGroceryComparisons,
  computeNextPaydayIso,
  computeSalaryAllocations,
  DEFAULT_SALARY_BUCKETS,
  findDuplicateElectricityBill,
  forecastPaydayCashFlow,
} from '../phase2Analytics';
import type {
  ElectricityBill,
  GroceryPriceRecord,
  GroceryProduct,
  IncomeRecord,
} from '../../types/domainV2';
import type { RecurringBill } from '../../types/kharcha';

const meta = {
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  syncStatus: 'local_only' as const,
};

test('grocery: compares stores and detects price increase accurately', () => {
  const atta: GroceryProduct = {
    ...meta,
    id: 'gp-atta',
    name: 'Atta',
    category: 'food',
    defaultUnit: 'kg',
    isEssentialBasketItem: true,
  };
  const prices: GroceryPriceRecord[] = [
    {
      ...meta,
      id: 'pr-1',
      productId: 'gp-atta',
      storeName: 'Imtiaz Super Market',
      pricePaisa: 12000, // PKR 120/kg
      quantity: 1,
      unit: 'kg',
      unitPricePaisa: 12000,
      recordedDate: '2026-11-20',
      source: 'manual',
    },
    {
      ...meta,
      id: 'pr-2',
      productId: 'gp-atta',
      storeName: 'Carrefour',
      pricePaisa: 15000, // PKR 150/kg (+25%)
      quantity: 1,
      unit: 'kg',
      unitPricePaisa: 15000,
      recordedDate: '2026-12-10',
      source: 'manual',
    },
    {
      ...meta,
      id: 'pr-3',
      productId: 'gp-atta',
      storeName: 'Local Kiryana Shop',
      pricePaisa: 13500, // PKR 135/kg
      quantity: 1,
      unit: 'kg',
      unitPricePaisa: 13500,
      recordedDate: '2026-12-05',
      source: 'manual',
    },
  ];

  const [comp] = buildGroceryComparisons([atta], prices);
  assert.equal(comp.cheapestStore, 'Imtiaz Super Market');
  assert.equal(comp.cheapestUnitPricePaisa, 12000);
  assert.equal(comp.savingsSpreadPaisa, 3000);
  // Latest overall is Carrefour (15000) vs prior Local Kiryana (13500) -> +11.1%
  assert.equal(comp.hasIncreased, true);
  assert.equal(comp.priceChangePct, 11.1);
});

test('salary: default 9 buckets sum to exactly 100%', () => {
  const plan = DEFAULT_SALARY_BUCKETS.map((b) => ({
    bucket: b.bucket,
    percentage: b.defaultPct,
  }));
  const res = computeSalaryAllocations(20000000, plan); // PKR 200,000 in paisa
  assert.equal(res.totalAllocatedPct, 100);
  assert.equal(res.totalAllocatedPaisa, 20000000);
  assert.equal(res.unallocatedPaisa, 0);
});

test('salary: zero income edge case produces zero allocation without NaN', () => {
  const plan = DEFAULT_SALARY_BUCKETS.map((b) => ({
    bucket: b.bucket,
    percentage: b.defaultPct,
  }));
  const res = computeSalaryAllocations(0, plan);
  assert.equal(res.totalAllocatedPaisa, 0);
  assert.equal(res.unallocatedPaisa, 0);
});

test('forecast: detects negative cash flow days when recurring bills exceed balance', () => {
  assert.equal(computeNextPaydayIso('2026-12-20', 1), '2027-01-01');
  assert.equal(computeNextPaydayIso('2026-12-05', 25), '2026-12-25');

  const bills: RecurringBill[] = [
    {
      id: 'rb-rent',
      title: 'House Rent',
      category: 'rent',
      amountPkr: 50000,
      dueDayOfMonth: 25,
      walletId: 'w-1',
      autoPay: false,
    },
  ];
  const incomes: IncomeRecord[] = [];
  const forecast = forecastPaydayCashFlow({
    todayDate: '2026-12-20',
    paydayOfMonth: 1,
    startingBalancePaisa: 3000000, // PKR 30,000
    recurringBills: bills,
    incomeRecords: incomes,
  });

  assert.ok(forecast.negativeDays.length > 0);
  assert.equal(forecast.projectedClosingPaisa, -2000000); // -PKR 20,000
});

test('electricity: duplicate bill detection blocks same meter + month', () => {
  const existing: ElectricityBill[] = [
    {
      ...meta,
      id: 'eb-1',
      meterId: 'mtr-1',
      billingMonth: '2026-12',
      unitsBilled: 240,
      actualBillPaisa: 1200000,
      status: 'unpaid',
      source: 'manual',
    },
  ];
  assert.ok(findDuplicateElectricityBill('mtr-1', '2026-12', existing));
  assert.equal(findDuplicateElectricityBill('mtr-1', '2026-11', existing), null);
  assert.equal(findDuplicateElectricityBill('mtr-2', '2026-12', existing), null);
});
