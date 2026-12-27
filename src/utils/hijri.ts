export interface HijriDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabi I',
  'Rabi II',
  'Jumada I',
  'Jumada II',
  'Rajab',
  "Sha'ban",
  'Ramzan',
  'Shawwal',
  'Ziqad',
  'Zilhajj',
];

function julianDayFromGregorian(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
}

function fallbackHijriFromGregorian(date: Date): HijriDate {
  // Kuwaity / tabular Islamic calendar offset aligned with Pakistan Ruet-e-Hilal (~0..-1 day drift)
  const jd = julianDayFromGregorian(date.getFullYear(), date.getMonth() + 1, date.getDate());
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return {
    day,
    month,
    monthName: HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))],
    year,
  };
}

export function getHijriDate(date: Date): HijriDate {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const yearStr = parts.find((p) => p.type === 'year')?.value || '';
    const year = Number(yearStr.replace(/[^\d]/g, ''));
    if (Number.isFinite(day) && Number.isFinite(month) && Number.isFinite(year) && month >= 1 && month <= 12) {
      return {
        day,
        month,
        monthName: HIJRI_MONTHS[month - 1],
        year,
      };
    }
  } catch {
    // Fallback below
  }
  return fallbackHijriFromGregorian(date);
}

export function formatHijriShort(date: Date): string {
  const h = getHijriDate(date);
  return `${h.day} ${h.monthName} ${h.year}`;
}

export function formatPkr(amount: number, showSign = false): string {
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toLocaleString('en-US');
  if (!showSign) return amount < 0 ? `-PKR ${formatted}` : `PKR ${formatted}`;
  if (amount > 0) return `+PKR ${formatted}`;
  if (amount < 0) return `-PKR ${formatted}`;
  return `PKR 0`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('0') ? `92${digits.slice(1)}` : digits || '';
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function safeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function toCsv(rows: Record<string, string | number | boolean | undefined>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number | boolean | undefined) => {
    let str = val === undefined ? '' : String(val);
    // Guard against spreadsheet formula injection on untrusted text cells
    if (typeof val === 'string' && /^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}
