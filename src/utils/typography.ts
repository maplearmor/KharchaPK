/**
 * Centralized bilingual typography & bidirectional isolation helpers for KharchaPK.
 *
 * - Urdu interface uses offline-bundled Noto Nastaliq Urdu (SIL OFL 1.1) from /fonts/.
 * - English interface, Latin identifiers, account numbers, dates, and PKR values
 *   use Plus Jakarta Sans / Inter / Reddit Mono so numbers are never reversed or clipped.
 */

export const URDU_FONT_FAMILY = '"Noto Nastaliq Urdu", system-ui, sans-serif';
export const ENGLISH_HEADING_FONT = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
export const ENGLISH_BODY_FONT = '"Inter", system-ui, -apple-system, sans-serif';
export const MONO_FONT = '"Reddit Mono", ui-monospace, monospace';

export const URDU_FONT_ASSETS = [
  {
    weight: 400,
    file: '/fonts/NotoNastaliqUrdu-Regular.ttf',
    label: 'Regular (400)',
  },
  {
    weight: 700,
    file: '/fonts/NotoNastaliqUrdu-Bold.ttf',
    label: 'Bold (700)',
  },
] as const;

export const URDU_LINE_HEIGHTS = {
  body: 2.05,
  heading: 1.85,
  button: 1.9,
  input: 1.9,
  label: 1.85,
  numeric: 1.4,
} as const;

export const URDU_PREVIEW_SAMPLES = [
  'خرچہ پی کے',
  'آج کا بجٹ',
  'ماہانہ آمدنی',
  'کل اخراجات',
  'بجلی کا بل',
  'گھر کے اخراجات',
  'بچت کا ہدف',
  'طبی اخراجات',
  'گاڑی کا خرچ',
  'کمیٹی',
  'زکوٰۃ اور صدقہ',
  'باقی رقم',
] as const;

/** Wraps an LTR token (PKR, bank name, account ID, date) in Unicode directional isolation marks. */
export function isolateLtr(value: string): string {
  return `\u2066${value}\u2069`;
}
