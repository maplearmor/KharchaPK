import { ProvinceCode } from '../types/kharcha';

export interface ProvinceConfig {
  code: ProvinceCode;
  name: string;
  shortName: string;
  urduName: string;
  capital: string;
  electricityDiscos: string[];
  gasCompanies: string[];
  waterAgencies: string[];
  transport: string[];
  telecom: string[];
  groceryChains: string[];
  sampleElectricityBill: { provider: string; amountPkr: number; dueInDays: number };
  sampleGasBill: { provider: string; amountPkr: number; paidLabel: string };
}

export const PROVINCIAL_MATRIX: Record<ProvinceCode, ProvinceConfig> = {
  PB: {
    code: 'PB',
    name: 'Punjab',
    shortName: 'Punjab',
    urduName: 'پنجاب',
    capital: 'Lahore',
    electricityDiscos: ['LESCO', 'MEPCO', 'FESCO', 'GEPCO', 'IESCO'],
    gasCompanies: ['SNGPL'],
    waterAgencies: ['WASA Lahore', 'WASA Rawalpindi', 'WASA Faisalabad', 'WASA Multan'],
    transport: ['Lahore Metro Bus', 'Orange Line Metro', 'Speedo Feeder', 'Bykea', 'InDrive', 'Yango', 'M-Tag'],
    telecom: ['Jazz', 'Telenor', 'Zong', 'Ufone', 'PTCL', 'StormFiber'],
    groceryChains: ['Al-Fatah', 'Carrefour', 'Imtiaz Super Market', 'Metro Cash & Carry', 'Jalal Sons', 'Chase Up'],
    sampleElectricityBill: { provider: 'LESCO', amountPkr: 16800, dueInDays: 4 },
    sampleGasBill: { provider: 'SNGPL', amountPkr: 4650, paidLabel: 'Paid · 12 Dec' },
  },
  SD: {
    code: 'SD',
    name: 'Sindh',
    shortName: 'Sindh',
    urduName: 'سندھ',
    capital: 'Karachi',
    electricityDiscos: ['K-Electric', 'HESCO', 'SEPCO'],
    gasCompanies: ['SSGC'],
    waterAgencies: ['KWSB (Karachi Water & Sewerage)', 'WASA Hyderabad'],
    transport: ['Green Line BRT', 'Peoples Bus Service', 'Breeze Card', 'Bykea', 'InDrive', 'Careem', 'Yango'],
    telecom: ['Jazz', 'Telenor', 'Zong', 'Ufone', 'PTCL', 'StormFiber'],
    groceryChains: ['Imtiaz Super Market', 'Chase Value / Chase Up', 'Carrefour', 'Naheed Supermarket', 'Bin Hashim'],
    sampleElectricityBill: { provider: 'K-Electric', amountPkr: 14200, dueInDays: 3 },
    sampleGasBill: { provider: 'SSGC', amountPkr: 3850, paidLabel: 'Paid · 14 Dec' },
  },
  KP: {
    code: 'KP',
    name: 'Khyber Pakhtunkhwa',
    shortName: 'KP',
    urduName: 'خیبر پختونخوا',
    capital: 'Peshawar',
    electricityDiscos: ['PESCO', 'TESCO', 'HAZECO'],
    gasCompanies: ['SNGPL'],
    waterAgencies: ['WSSP Peshawar', 'WSSC Abbottabad', 'WSSC Mardan'],
    transport: ['TransPeshawar BRT (Zu)', 'Bykea', 'InDrive', 'M-Tag'],
    telecom: ['Jazz', 'Telenor', 'Zong', 'Ufone', 'PTCL', 'Nayatel'],
    groceryChains: ['Imtiaz Super Market', 'Deans / Hyperstar', 'Wadood Sons', 'HBK Hypermarket', 'Chase Up'],
    sampleElectricityBill: { provider: 'PESCO', amountPkr: 12900, dueInDays: 5 },
    sampleGasBill: { provider: 'SNGPL', amountPkr: 5100, paidLabel: 'Paid · 10 Dec' },
  },
  BL: {
    code: 'BL',
    name: 'Balochistan',
    shortName: 'Balochistan',
    urduName: 'بلوچستان',
    capital: 'Quetta',
    electricityDiscos: ['QESCO'],
    gasCompanies: ['SSGC', 'LPG Cylinder'],
    waterAgencies: ['WASA Quetta', 'PHED Balochistan'],
    transport: ['Green Bus Quetta', 'Pink Bus', 'Local Rickshaw / Taxi'],
    telecom: ['Jazz', 'Telenor', 'Zong', 'Ufone', 'PTCL'],
    groceryChains: ['Al-Fatah Quetta', 'Millennium Mart', 'Imtiaz (Selected)', 'Local Kiryana / Utility Stores'],
    sampleElectricityBill: { provider: 'QESCO', amountPkr: 11400, dueInDays: 6 },
    sampleGasBill: { provider: 'SSGC', amountPkr: 4200, paidLabel: 'Paid · 09 Dec' },
  },
  IS: {
    code: 'IS',
    name: 'Federal (Islamabad)',
    shortName: 'Federal',
    urduName: 'وفاقی (اسلام آباد)',
    capital: 'Islamabad',
    electricityDiscos: ['IESCO'],
    gasCompanies: ['SNGPL'],
    waterAgencies: ['CDA Water Supply', 'WASA Rawalpindi'],
    transport: ['Islamabad Metro Bus (Red/Blue/Green)', 'Electric Bus', 'InDrive', 'Yango', 'Careem', 'M-Tag'],
    telecom: ['Jazz', 'Telenor', 'Zong', 'Ufone', 'PTCL', 'Nayatel'],
    groceryChains: ['Al-Fatah', 'Carrefour', 'Imtiaz', 'D. Watson Supermarket', 'Safa / Centaurus Mart', 'Metro'],
    sampleElectricityBill: { provider: 'IESCO', amountPkr: 15600, dueInDays: 4 },
    sampleGasBill: { provider: 'SNGPL', amountPkr: 4950, paidLabel: 'Paid · 15 Dec' },
  },
  GA: {
    code: 'GA',
    name: 'GB / AJK',
    shortName: 'GB / AJK',
    urduName: 'گلگت بلتستان / آزاد کشمیر',
    capital: 'Muzaffarabad / Gilgit',
    electricityDiscos: ['AJK Electricity Dept', 'GB Water & Power'],
    gasCompanies: ['LPG Cylinder', 'Firewood / Local Heating'],
    waterAgencies: ['Local Municipal Water Works'],
    transport: ['NATCO', 'Local Hiace / Jeep', 'AJK Transport'],
    telecom: ['SCO (SCOM)', 'Jazz', 'Telenor', 'Zong', 'Ufone'],
    groceryChains: ['Utility Stores Corp', 'Al-Fatah (Mirpur)', 'Local Marts & Kiryana'],
    sampleElectricityBill: { provider: 'AJK Electricity', amountPkr: 6400, dueInDays: 7 },
    sampleGasBill: { provider: 'LPG Cylinder', amountPkr: 3450, paidLabel: 'Paid · 11 Dec' },
  },
};

export const PROVINCE_LIST: ProvinceConfig[] = Object.values(PROVINCIAL_MATRIX);

export const OGRA_RATES = {
  effectiveDate: '16 Dec 2026',
  petrolPkr: 252.1,
  hiOctanePkr: 278.5,
  dieselPkr: 256.8,
  lpgPerKgPkr: 254.0,
};

export interface PakCalendarEvent {
  id: string;
  title: string;
  urduTitle: string;
  description: string;
  type: 'islamic' | 'national';
  hijriLabel: string;
  gregorianLabel: string;
  gregorianDate: string; // YYYY-MM-DD
}

export const PAK_CALENDAR_EVENTS: PakCalendarEvent[] = [
  {
    id: 'ev-shab-e-barat',
    title: 'Shab-e-Barat',
    urduTitle: 'شب برات',
    description: 'Night of forgiveness; mid-Sha’ban prayers and Sadaqah.',
    type: 'islamic',
    hijriLabel: "15 Sha'ban 1448",
    gregorianLabel: '23 Jan 2027',
    gregorianDate: '2027-01-23',
  },
  {
    id: 'ev-ramzan-1',
    title: '1st Ramzan',
    urduTitle: 'یکم رمضان',
    description: 'Start of fasting month; Sehri & Iftar grocery prep.',
    type: 'islamic',
    hijriLabel: '1 Ramzan 1448',
    gregorianLabel: '8 Feb 2027',
    gregorianDate: '2027-02-08',
  },
  {
    id: 'ev-chand-raat',
    title: 'Chand Raat',
    urduTitle: 'چاند رات',
    description: 'Moon sighting eve; final Eid shopping and gifts.',
    type: 'islamic',
    hijriLabel: '29 Ramzan 1448',
    gregorianLabel: '8 Mar 2027',
    gregorianDate: '2027-03-08',
  },
  {
    id: 'ev-eid-fitr',
    title: 'Eid-ul-Fitr',
    urduTitle: 'عید الفطر',
    description: 'Festival of breaking fast; Fitrah, Eidi, and family feasts.',
    type: 'islamic',
    hijriLabel: '1 Shawwal 1448',
    gregorianLabel: '10 Mar 2027',
    gregorianDate: '2027-03-10',
  },
  {
    id: 'ev-eid-adha',
    title: 'Eid-ul-Adha',
    urduTitle: 'عید الاضحیٰ',
    description: 'Feast of sacrifice; Qurbani share and charity allocation.',
    type: 'islamic',
    hijriLabel: '10 Zilhajj 1448',
    gregorianLabel: '17 May 2027',
    gregorianDate: '2027-05-17',
  },
  {
    id: 'ev-ashura',
    title: 'Ashura (9–10 Muharram)',
    urduTitle: 'یومِ عاشورہ',
    description: 'Days of remembrance; Niaz, Sabeel, and national bank holiday.',
    type: 'islamic',
    hijriLabel: '10 Muharram 1449',
    gregorianLabel: '15 Jun 2027',
    gregorianDate: '2027-06-15',
  },
  {
    id: 'ev-quaid',
    title: 'Quaid-e-Azam Day',
    urduTitle: 'یومِ قائد اعظم',
    description: 'National public and bank holiday across Pakistan.',
    type: 'national',
    hijriLabel: '16 Rajab 1448',
    gregorianLabel: '25 Dec 2026',
    gregorianDate: '2026-12-25',
  },
  {
    id: 'ev-pakistan-day',
    title: 'Pakistan Day',
    urduTitle: 'یومِ پاکستان',
    description: '23rd March Resolution Day; banks and offices closed.',
    type: 'national',
    hijriLabel: '14 Shawwal 1448',
    gregorianLabel: '23 Mar 2027',
    gregorianDate: '2027-03-23',
  },
  {
    id: 'ev-independence',
    title: 'Independence Day',
    urduTitle: 'یومِ آزادی',
    description: '14th August Youm-e-Azadi; national public holiday.',
    type: 'national',
    hijriLabel: '11 Rabi I 1449',
    gregorianLabel: '14 Aug 2027',
    gregorianDate: '2027-08-14',
  },
  {
    id: 'ev-iqbal',
    title: 'Iqbal Day',
    urduTitle: 'یومِ اقبال',
    description: '9th November national holiday honoring Allama Iqbal.',
    type: 'national',
    hijriLabel: '9 Jumada II 1449',
    gregorianLabel: '9 Nov 2027',
    gregorianDate: '2027-11-09',
  },
];

export interface ParsedSmsResult {
  bank: string;
  amountPkr: number;
  type: 'expense' | 'income' | 'transfer';
  merchant: string;
  category: 'kiryana' | 'utilities' | 'transport' | 'fuel' | 'medical' | 'telecom' | 'other';
  balanceHint?: number;
  rawSender?: string;
}

export const SAMPLE_BANK_SMS = [
  {
    sender: 'MeezanBank',
    text: 'Dear Customer, PKR 6,420.00 debited from A/C ***4912 via POS at IMTIAZ SUPER MARKET on 22-Dec-26. Avail Bal: PKR 142,380.00.',
  },
  {
    sender: 'HBL',
    text: 'HBL Alert: PKR 5,040.00 spent on Debit Card ending 8821 at PSO PETROL PUMP on 21/12/2026. Remaining Balance: PKR 94,500.00.',
  },
  {
    sender: 'Alfalah',
    text: 'Your Bank Alfalah A/C ***1120 has been debited by Rs. 14,200.00 for K-ELECTRIC bill payment Ref#KE99421. Avail Bal Rs. 68,200.',
  },
  {
    sender: 'UBL',
    text: 'UBL: Rs. 2,850.00 paid to CHUGHTAI LAB using Card *3019 on 20-12-2026. Balance: PKR 52,150.00.',
  },
  {
    sender: 'JazzCash',
    text: 'You have sent Rs 2,450.00 to Jazz Postpaid (0300-XXXXXXX). Fee: Rs 0.00. New balance: Rs 18,400.00. TID: 0948271625.',
  },
  {
    sender: '8558',
    text: 'EasyPaisa: Rs 25,000.00 received from Tariq Mehmood. New Account Balance is Rs 42,600.00. Trx ID 817263549.',
  },
];

function guessCategory(merchant: string): ParsedSmsResult['category'] {
  const m = merchant.toLowerCase();
  if (/imtiaz|chase|carrefour|al-fatah|naheed|mart|kiryana|metro/.test(m)) return 'kiryana';
  if (/pso|shell|total|petrol|fuel|caltex|attock|hascol/.test(m)) return 'fuel';
  if (/k-electric|lesco|mepco|fesco|iesco|pesco|qesco|ssgc|sngpl|wasa|bill/.test(m)) return 'utilities';
  if (/chughtai|lab|hospital|pharmacy|watson|clinic|aga khan|idc|excel/.test(m)) return 'medical';
  if (/jazz|telenor|zong|ufone|ptcl|stormfiber|nayatel/.test(m)) return 'telecom';
  if (/bykea|indrive|careem|yango|uber|metro|brt/.test(m)) return 'transport';
  return 'other';
}

export function parsePakistaniBankSms(text: string, senderHint = ''): ParsedSmsResult | null {
  const clean = text.trim();
  if (!clean) return null;

  const amountMatch = clean.match(/(?:PKR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;
  const amountPkr = Math.round(parseFloat(amountMatch[1].replace(/,/g, '')));
  if (!Number.isFinite(amountPkr) || amountPkr <= 0) return null;

  const bankMatch =
    clean.match(/\b(Meezan(?:\s+Bank)?|HBL|Bank\s+Alfalah|Alfalah|UBL|JazzCash|EasyPaisa|SadaPay|NayaPay|MCB|Faysal)\b/i)?.[1] ||
    senderHint ||
    'Pakistani Bank';

  let type: ParsedSmsResult['type'] = 'expense';
  if (/\b(received|credited|deposited)\b/i.test(clean)) type = 'income';
  else if (/\b(transferred to own|self transfer)\b/i.test(clean)) type = 'transfer';

  const merchantMatch =
    clean.match(/(?:at|to|for)\s+([A-Za-z0-9 &.'()-]+?)(?:\s+on|\s+using|\s+Ref#|\s+TID|\s*\(|\.|,|$)/i)?.[1] ||
    clean.match(/from\s+([A-Za-z ]+?)(?:\.|,|\s+New|$)/i)?.[1] ||
    bankMatch;
  const merchant = merchantMatch.trim().replace(/\s+/g, ' ').slice(0, 40);

  const balMatch = clean.match(/(?:Avail(?:able)?\s*Bal(?:ance)?|Remaining\s*Balance|New(?:\s+Account)?\s*Balance|Balance)[:\s]*(?:is\s*)?(?:PKR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const balanceHint = balMatch ? Math.round(parseFloat(balMatch[1].replace(/,/g, ''))) : undefined;

  return {
    bank: bankMatch.trim(),
    amountPkr,
    type,
    merchant: merchant.length > 1 ? merchant : `${bankMatch} Transaction`,
    category: guessCategory(merchant),
    balanceHint,
    rawSender: senderHint || bankMatch,
  };
}

export const SMS_REGEX_SPECS = [
  {
    bank: 'Meezan Bank',
    sender: '8008 / MeezanBank',
    pattern: `(?<type>debited|credited).*?(?:PKR|Rs\\.?)\\s*(?<amt>[\\d,]+(?:\\.\\d{2})?).*?(?:at|to)\\s+(?<merchant>[A-Z0-9 &'-]+)\\s+on\\s+(?<date>\\d{2}-[A-Za-z]{3}-\\d{2})`,
  },
  {
    bank: 'HBL',
    sender: '4250 / HBL',
    pattern: `HBL(?:\\s+Alert)?:\\s*(?:PKR|Rs\\.?)\\s*(?<amt>[\\d,]+(?:\\.\\d{2})?)\\s+(?<type>spent|debited|credited).*?at\\s+(?<merchant>.+?)\\s+on\\s+(?<date>\\d{2}/\\d{2}/\\d{4})`,
  },
  {
    bank: 'Bank Alfalah',
    sender: '8287 / Alfalah',
    pattern: `Alfalah.*?A/C\\s+\\*{3}\\d{4}.*?(?<type>debited|credited)\\s+by\\s+(?:PKR|Rs\\.?)\\s*(?<amt>[\\d,]+(?:\\.\\d{2})?)\\s+for\\s+(?<merchant>.+?)(?:\\s+Ref#|\\.)`,
  },
  {
    bank: 'UBL',
    sender: '8257 / UBL',
    pattern: `UBL:\\s*(?:PKR|Rs\\.?)\\s*(?<amt>[\\d,]+(?:\\.\\d{2})?)\\s+(?<type>paid|received|debited).*?(?:to|at|from)\\s+(?<merchant>.+?)\\s+using`,
  },
  {
    bank: 'JazzCash / EasyPaisa',
    sender: '8558 / 3737',
    pattern: `(?:You have\\s+)?(?<type>sent|received)\\s+(?:PKR|Rs\\.?)\\s*(?<amt>[\\d,]+(?:\\.\\d{2})?)\\s+(?:to|from)\\s+(?<merchant>[A-Za-z0-9\\s-]+?)(?:\\(|\\.|\\s+Fee)`,
  },
];
