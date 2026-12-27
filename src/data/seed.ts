import { KharchaState } from '../types/kharcha';

export function createInitialSeedState(): KharchaState {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = (offsetDays: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - offsetDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  return {
    settings: {
      householdName: "Tariq's Household",
      language: 'en',
      darkMode: false,
      provinceCode: 'SD',
      scope: 'household',
      fiqhMode: 'sunni',
      biometricEnabled: true,
      smsAutoParseEnabled: true,
      hijriAlertsEnabled: true,
      monthlyIncomePkr: 240000,
      targetSavingsPct: 25,
      dailyLimitPkr: 8000,
      monthlyBudgetPkr: 150000,
      onboardingCompleted: true,
      goldRatePerTolaPkr: 278500,
      silverNisabPkr: 179689,
      goldNisabPkr: 2088750,
      khumsPaidPkr: 0,
    },
    wallets: [
      { id: 'w-cash', name: 'Cash in Hand', type: 'cash', balancePkr: 28500, isAsset: true },
      { id: 'w-meezan', name: 'Meezan Bank', type: 'bank', balancePkr: 246500, isAsset: true, accountHint: 'A/C ••4912' },
      { id: 'w-hbl', name: 'HBL', type: 'bank', balancePkr: 112000, isAsset: true, accountHint: 'A/C ••8821' },
      { id: 'w-jazzcash', name: 'JazzCash', type: 'mobile_wallet', balancePkr: 38400, isAsset: true, accountHint: '0300•••419' },
      { id: 'w-easypaisa', name: 'EasyPaisa', type: 'mobile_wallet', balancePkr: 24600, isAsset: true, accountHint: '0345•••118' },
      { id: 'w-sadapay', name: 'SadaPay', type: 'digital_bank', balancePkr: 35000, isAsset: true, accountHint: 'Visa ••1042' },
    ],
    familyMembers: [
      { id: 'm-self', name: 'Tariq', age: 34, relation: 'self', sehatCard: true },
      { id: 'm-wife', name: 'Ayesha', age: 30, relation: 'wife', sehatCard: true },
      { id: 'm-kid1', name: 'Ali', age: 8, relation: 'child', sehatCard: true },
      { id: 'm-kid2', name: 'Sara', age: 5, relation: 'child', sehatCard: true },
    ],
    vehicles: [
      { id: 'v-civic', type: 'car', make: 'Honda', model: 'Civic', year: 2021, fuelType: 'Petrol', currentOdometerKm: 48320 },
      { id: 'v-cd70', type: 'bike', make: 'Honda', model: 'CD 70', year: 2023, fuelType: 'Petrol', currentOdometerKm: 18450 },
    ],
    fuelLogs: [
      { id: 'fl-1', vehicleId: 'v-civic', date: day(2), station: 'PSO Petrol Station', liters: 20, pricePerLiterPkr: 252.1, totalPkr: 5042, odometerKm: 48320, walletId: 'w-sadapay', kmPerLiter: 13.8 },
      { id: 'fl-2', vehicleId: 'v-civic', date: day(10), station: 'Shell V-Power', liters: 15, pricePerLiterPkr: 278.5, totalPkr: 4178, odometerKm: 48044, walletId: 'w-meezan', kmPerLiter: 13.6 },
      { id: 'fl-3', vehicleId: 'v-civic', date: day(20), station: 'Total Parco', liters: 22, pricePerLiterPkr: 252.1, totalPkr: 5546, odometerKm: 47840, walletId: 'w-cash', kmPerLiter: 13.1 },
      { id: 'fl-4', vehicleId: 'v-cd70', date: day(4), station: 'PSO Station', liters: 5, pricePerLiterPkr: 252.1, totalPkr: 1261, odometerKm: 18450, walletId: 'w-cash', kmPerLiter: 54.2 },
      { id: 'fl-5', vehicleId: 'v-cd70', date: day(16), station: 'Attock Petroleum', liters: 5, pricePerLiterPkr: 252.1, totalPkr: 1261, odometerKm: 18179, walletId: 'w-jazzcash', kmPerLiter: 52.8 },
    ],
    maintenanceLogs: [
      { id: 'ml-1', vehicleId: 'v-civic', date: day(14), title: 'Engine Oil & Filter (10W-40)', category: 'Oil & Filter', odometerKm: 48000, nextDueKm: 53000, costPkr: 6800, status: 'completed', walletId: 'w-meezan' },
      { id: 'ml-2', vehicleId: 'v-civic', date: day(42), title: 'Front Brake Pads & Tuning', category: 'Brakes', odometerKm: 46500, nextDueKm: 65000, costPkr: 8500, status: 'completed', walletId: 'w-hbl' },
      { id: 'ml-3', vehicleId: 'v-civic', date: day(-20), title: 'AC Gas Refill & Cabin Filter', category: 'AC Service', odometerKm: 50000, costPkr: 4500, status: 'upcoming', walletId: 'w-meezan' },
      { id: 'ml-4', vehicleId: 'v-cd70', date: day(18), title: 'Chain-Sprocket Set & Tuning', category: 'Chain-Sprocket', odometerKm: 18000, nextDueKm: 28000, costPkr: 2200, status: 'completed', walletId: 'w-cash' },
      { id: 'ml-5', vehicleId: 'v-cd70', date: day(65), title: 'Dry Battery Replacement', category: 'Battery', odometerKm: 16200, costPkr: 2900, status: 'completed', walletId: 'w-cash' },
    ],
    transactions: [
      { id: 'tx-1', type: 'expense', amountPkr: 1950, merchant: 'Imtiaz Super Market', category: 'kiryana', walletId: 'w-meezan', date: day(0), source: 'sms', notes: 'Weekly veggies, atta & milk' },
      { id: 'tx-2', type: 'expense', amountPkr: 1200, merchant: 'Chughtai Lab (Ali)', category: 'medical', walletId: 'w-meezan', memberId: 'm-kid1', date: day(0), source: 'manual', sehatCoveredPkr: 3000, episodeId: 'ep-1', notes: 'CBC test for viral fever' },
      { id: 'tx-3', type: 'expense', amountPkr: 6420, merchant: 'Imtiaz Super Market', category: 'kiryana', walletId: 'w-meezan', date: day(2), source: 'sms', notes: 'Monthly kiryana & oil' },
      { id: 'tx-4', type: 'expense', amountPkr: 5042, merchant: 'PSO Petrol (Civic)', category: 'fuel', walletId: 'w-sadapay', vehicleId: 'v-civic', date: day(2), source: 'manual', notes: '20L · 13.8 km/L' },
      { id: 'tx-5', type: 'transfer', amountPkr: 15000, merchant: 'Meezan → JazzCash Top-up', category: 'other', walletId: 'w-meezan', targetWalletId: 'w-jazzcash', date: day(3), source: 'sms', notes: 'Transfer (excluded from expenses)' },
      { id: 'tx-6', type: 'expense', amountPkr: 3850, merchant: 'SSGC Gas Bill', category: 'utilities', walletId: 'w-jazzcash', date: day(5), source: 'recurring', isRecurring: true, recurrenceRule: 'monthly' },
      { id: 'tx-7', type: 'expense', amountPkr: 2450, merchant: 'Jazz Postpaid', category: 'telecom', walletId: 'w-jazzcash', date: day(6), source: 'sms' },
      { id: 'tx-8', type: 'expense', amountPkr: 4500, merchant: 'StormFiber Internet', category: 'telecom', walletId: 'w-hbl', date: day(8), source: 'recurring', isRecurring: true, recurrenceRule: 'monthly' },
      { id: 'tx-9', type: 'expense', amountPkr: 45000, merchant: 'House Rent', category: 'rent', walletId: 'w-meezan', date: `${y}-${m}-01`, source: 'recurring', isRecurring: true, recurrenceRule: 'monthly' },
      { id: 'tx-10', type: 'expense', amountPkr: 1850, merchant: 'D. Watson Pharmacy', category: 'medical', walletId: 'w-cash', memberId: 'm-kid1', episodeId: 'ep-1', date: day(4), source: 'manual' },
      { id: 'tx-11', type: 'sadaqah', amountPkr: 2000, merchant: 'Edhi Foundation', category: 'sadaqah', walletId: 'w-jazzcash', date: day(4), source: 'manual' },
      { id: 'tx-12', type: 'expense', amountPkr: 850, merchant: 'Bykea & Green Line BRT', category: 'transport', walletId: 'w-easypaisa', date: day(1), source: 'manual' },
    ],
    medicalEpisodes: [
      { id: 'ep-1', memberId: 'm-kid1', title: "Ali's Viral Fever", startDate: day(4), status: 'active', visits: 3, coveredPkr: 3000, coverageSource: 'sehat_card', outOfPocketPkr: 4400, notes: 'Chughtai CBC + pediatrician follow-up' },
      { id: 'ep-2', memberId: 'm-wife', title: 'Routine Care', startDate: day(10), status: 'active', visits: 2, coveredPkr: 9500, coverageSource: 'insurance', outOfPocketPkr: 8200, notes: 'Aga Khan consultation & labs' },
      { id: 'ep-3', memberId: 'm-self', title: 'Dental Checkup', startDate: day(17), status: 'recovered', visits: 1, coveredPkr: 0, coverageSource: 'none', outOfPocketPkr: 5800, notes: 'Scaling & polishing' },
    ],
    medicalExpenses: [
      { id: 'mx-1', episodeId: 'ep-1', memberId: 'm-kid1', subCategory: 'lab', provider: 'Chughtai Lab', date: day(4), totalBillPkr: 4200, coverageSource: 'sehat_card', coveredPkr: 3000, outOfPocketPkr: 1200, walletId: 'w-meezan' },
      { id: 'mx-2', episodeId: 'ep-1', memberId: 'm-kid1', subCategory: 'pharmacy', provider: 'D. Watson Pharmacy', date: day(5), totalBillPkr: 1850, coverageSource: 'none', coveredPkr: 0, outOfPocketPkr: 1850, walletId: 'w-cash' },
      { id: 'mx-3', episodeId: 'ep-2', memberId: 'm-wife', subCategory: 'doctor', provider: 'Aga Khan Hospital', date: day(10), totalBillPkr: 14000, coverageSource: 'insurance', coveredPkr: 9500, outOfPocketPkr: 4500, walletId: 'w-meezan' },
      { id: 'mx-4', episodeId: 'ep-3', memberId: 'm-self', subCategory: 'lab', provider: 'IDC Diagnostics', date: day(17), totalBillPkr: 2800, coverageSource: 'none', coveredPkr: 0, outOfPocketPkr: 2800, walletId: 'w-hbl' },
    ],
    committees: [
      {
        id: 'bc-family',
        name: 'Family BC (50k)',
        totalPoolPkr: 50000,
        installmentPkr: 5000,
        currentTurn: 4,
        totalTurns: 10,
        myTurnNumber: 5,
        dueDate: `${y}-${m}-28`,
        payoutRecipient: 'Khalid Bhai',
        members: [
          { id: 'cm-1', name: 'Tariq Mehmood', turnNumber: 6, paid: false, phone: '03001234567' },
          { id: 'cm-2', name: 'Sadia Aunty', turnNumber: 8, paid: false, phone: '03219876543' },
          { id: 'cm-3', name: 'Khalid Bhai (Payout)', turnNumber: 4, paid: true, paidDate: day(4), method: 'Meezan', phone: '03331112233' },
          { id: 'cm-4', name: 'Self (Tariq)', turnNumber: 5, paid: true, paidDate: day(7), method: 'JazzCash', isSelf: true },
          { id: 'cm-5', name: 'Zainab Baji', turnNumber: 3, paid: true, paidDate: day(8), method: 'EasyPaisa', phone: '03455556677' },
        ],
      },
      {
        id: 'bc-office',
        name: 'Office BC (100k)',
        totalPoolPkr: 100000,
        installmentPkr: 10000,
        currentTurn: 7,
        totalTurns: 10,
        myTurnNumber: 9,
        dueDate: `${y}-${m}-30`,
        payoutRecipient: 'Usman Raza',
        members: [
          { id: 'co-1', name: 'Usman Raza (Payout)', turnNumber: 7, paid: true, paidDate: day(2), method: 'HBL' },
          { id: 'co-2', name: 'Self (Tariq)', turnNumber: 9, paid: true, paidDate: day(5), method: 'Meezan', isSelf: true },
          { id: 'co-3', name: 'Bilal Ahmed', turnNumber: 8, paid: false, phone: '03017654321' },
          { id: 'co-4', name: 'Hina Siddiqui', turnNumber: 10, paid: true, paidDate: day(3), method: 'SadaPay' },
        ],
      },
    ],
    psxHoldings: [
      { id: 'psx-1', symbol: 'MEBL', name: 'Meezan Bank', shares: 450, avgPricePkr: 195, currentPricePkr: 240, shariahCompliant: true },
      { id: 'psx-2', symbol: 'LUCK', name: 'Lucky Cement', shares: 80, avgPricePkr: 820, currentPricePkr: 960, shariahCompliant: true },
      { id: 'psx-3', symbol: 'SYS', name: 'Systems Ltd', shares: 150, avgPricePkr: 410, currentPricePkr: 460, shariahCompliant: true },
      { id: 'psx-4', symbol: 'ENGRO', name: 'Engro Corp', shares: 120, avgPricePkr: 310, currentPricePkr: 355, shariahCompliant: false },
    ],
    savingsAssets: [
      { id: 'sa-1', type: 'gold', title: '24K Gold (1.5 Tola)', subtitle: '17.5g · Bank Locker', currentValuePkr: 417750, weightTola: 1.5, costBasisPkr: 385380, changePct: 8.4 },
      { id: 'sa-2', type: 'mutual_fund', title: 'Meezan Islamic Income Fund', subtitle: 'Monthly SIP PKR 10,000 · Halal', currentValuePkr: 124750, costBasisPkr: 107358, changePct: 16.2 },
      { id: 'sa-3', type: 'national_savings', title: 'National Savings (DSC)', subtitle: 'Govt Certificate · Monthly Profit', currentValuePkr: 50000, costBasisPkr: 44843, changePct: 11.5 },
      { id: 'sa-4', type: 'prize_bond', title: 'Prize Bonds (PKR 1,500 × 10)', subtitle: 'State Bank · Next Draw 15 Jan', currentValuePkr: 20000, costBasisPkr: 20000 },
    ],
    udhaarEntries: [
      { id: 'ud-1', personName: 'Kamran Bhai', phone: '03004445566', direction: 'lent', principalPkr: 15000, settledPkr: 5000, date: day(15), dueDate: day(-10), note: 'Laptop repair loan' },
      { id: 'ud-2', personName: 'Salman Kiryana', phone: '03337778899', direction: 'borrowed', principalPkr: 8500, settledPkr: 0, date: day(6), dueDate: day(-5), note: 'Monthly ration credit' },
      { id: 'ud-3', personName: 'Imran Cousin', phone: '03212223344', direction: 'borrowed', principalPkr: 16000, settledPkr: 0, date: day(12), dueDate: day(-18), note: 'Vehicle service split' },
    ],
    recurringBills: [
      { id: 'rb-1', title: 'House Rent', category: 'rent', amountPkr: 45000, dueDayOfMonth: 1, walletId: 'w-meezan', lastPaidMonth: `${y}-${m}`, autoPay: false },
      { id: 'rb-2', title: 'K-Electric', category: 'utilities', amountPkr: 14200, dueDayOfMonth: 28, walletId: 'w-meezan', provider: 'K-Electric', autoPay: false },
      { id: 'rb-3', title: 'Jazz Postpaid', category: 'telecom', amountPkr: 2450, dueDayOfMonth: 29, walletId: 'w-jazzcash', provider: 'Jazz', autoPay: true },
      { id: 'rb-4', title: 'StormFiber Internet', category: 'telecom', amountPkr: 4500, dueDayOfMonth: 10, walletId: 'w-hbl', provider: 'StormFiber', lastPaidMonth: `${y}-${m}`, autoPay: true },
      { id: 'rb-5', title: "Kids' School Fees", category: 'education', amountPkr: 18500, dueDayOfMonth: 5, walletId: 'w-hbl', autoPay: false },
    ],
    eventBudgets: [
      { id: 'eb-1', title: 'Eid Shopping Budget', targetDate: '2027-03-08', targetPkr: 50000, savedPkr: 32000, category: 'islamic' },
      { id: 'eb-2', title: 'Murree / Northern Areas Trip', targetDate: '2027-06-20', targetPkr: 120000, savedPkr: 45000, category: 'trip' },
    ],
    sadaqahEntries: [
      { id: 'sq-1', recipient: 'Edhi Foundation', purpose: 'Sadaqah', amountPkr: 2000, date: day(2), walletId: 'w-jazzcash' },
      { id: 'sq-2', recipient: 'Saylani Welfare', purpose: 'Ration Drive', amountPkr: 1500, date: day(8), walletId: 'w-meezan' },
      { id: 'sq-3', recipient: 'Local Masjid Box', purpose: 'Jummah Sadaqah', amountPkr: 700, date: day(11), walletId: 'w-cash' },
    ],
  };
}
