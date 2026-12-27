/**
 * Pure integer-paisa currency utilities for KharchaPK.
 * 1 PKR = 100 paisa. All financial calculations in v2+ modules
 * operate on safe integers in paisa to prevent floating-point drift.
 */

export const PAISA_PER_PKR = 100;

export type Paisa = number;

export function assertSafePaisa(value: number, label = 'amount'): Paisa {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Invalid ${label}: expected finite number, got ${value}`);
  }
  const rounded = Math.round(value);
  if (!Number.isSafeInteger(rounded)) {
    throw new RangeError(`Unsafe integer for ${label}: ${value}`);
  }
  return rounded;
}

/** Converts a PKR amount (may include decimals) into exact integer paisa. */
export function pkrToPaisa(pkr: number): Paisa {
  if (!Number.isFinite(pkr)) return 0;
  return Math.round(pkr * PAISA_PER_PKR);
}

/** Converts integer paisa back to PKR numeric value for display or chart axes. */
export function paisaToPkr(paisa: Paisa): number {
  if (!Number.isFinite(paisa)) return 0;
  return paisa / PAISA_PER_PKR;
}

/** Adds two integer-paisa values safely. */
export function addPaisa(a: Paisa, b: Paisa): Paisa {
  return assertSafePaisa(a, 'a') + assertSafePaisa(b, 'b');
}

/** Sums an array of integer-paisa values safely. */
export function sumPaisa(values: ReadonlyArray<Paisa>): Paisa {
  let total = 0;
  for (const v of values) {
    total += Number.isFinite(v) ? Math.round(v) : 0;
  }
  return total;
}

/** Computes a percentage of an integer-paisa amount, rounded to nearest paisa. */
export function pctOfPaisa(amountPaisa: Paisa, percentage: number): Paisa {
  if (!Number.isFinite(amountPaisa) || !Number.isFinite(percentage)) return 0;
  return Math.round((Math.round(amountPaisa) * percentage) / 100);
}

/** Safe division returning 0 when denominator is 0 or non-finite. */
export function safeDivide(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return 0;
  }
  return numerator / denominator;
}

/** Formats integer paisa as localized PKR string (e.g. "PKR 1,250" or "PKR 1,250.50"). */
export function formatPaisaAsPkr(
  paisa: Paisa,
  options?: { showDecimals?: boolean; showSign?: boolean }
): string {
  const showDecimals = options?.showDecimals ?? false;
  const showSign = options?.showSign ?? false;
  const safe = Number.isFinite(paisa) ? Math.round(paisa) : 0;
  const absPkr = Math.abs(safe) / PAISA_PER_PKR;

  const formatted = absPkr.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });

  if (safe < 0) return `-PKR ${formatted}`;
  if (safe > 0 && showSign) return `+PKR ${formatted}`;
  return `PKR ${formatted}`;
}
