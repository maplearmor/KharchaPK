/**
 * Deterministic duplicate transaction detector & wallet reconciliation matcher.
 * Never deletes financial history — only flags matches with confidence scores.
 */

import type { Transaction } from '../types/kharcha';
import { pkrToPaisa } from '../utils/money';

export interface DuplicateCandidateInput {
  amountPkr: number;
  date: string; // YYYY-MM-DD
  merchant: string;
  walletId: string;
  type: Transaction['type'];
  referenceCode?: string;
}

export interface DuplicateMatch {
  transactionId: string;
  score: number; // 0..100
  reasons: string[];
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function daysBetween(isoA: string, isoB: string): number {
  const a = Date.parse(`${isoA}T00:00:00Z`);
  const b = Date.parse(`${isoB}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 999;
  return Math.abs(Math.round((a - b) / (1000 * 60 * 60 * 24)));
}

/**
 * Checks a candidate transaction (manual entry, SMS paste, or CSV import)
 * against existing ledger entries and returns likely duplicates sorted by score.
 */
export function detectDuplicateTransactions(
  candidate: DuplicateCandidateInput,
  existing: ReadonlyArray<Transaction>,
  options?: { maxDayWindow?: number; minScore?: number }
): DuplicateMatch[] {
  const maxDayWindow = options?.maxDayWindow ?? 3;
  const minScore = options?.minScore ?? 60;
  const candPaisa = pkrToPaisa(candidate.amountPkr);
  const candMerchant = normalizeText(candidate.merchant);
  const candRef = candidate.referenceCode ? normalizeText(candidate.referenceCode) : '';

  const matches: DuplicateMatch[] = [];

  for (const tx of existing) {
    const reasons: string[] = [];
    let score = 0;

    // Exact Raast / bank reference match inside notes is definitive
    if (candRef && candRef.length >= 5 && tx.notes) {
      if (normalizeText(tx.notes).includes(candRef)) {
        score += 75;
        reasons.push('Exact reference code match');
      }
    }

    // Exact paisa amount match
    if (pkrToPaisa(tx.amountPkr) === candPaisa) {
      score += 45;
      reasons.push('Exact amount match');
    } else {
      continue; // Different amount cannot be an exact duplicate
    }

    // Same transaction direction/type
    if (tx.type === candidate.type) {
      score += 10;
    }

    // Date proximity
    const gapDays = daysBetween(tx.date, candidate.date);
    if (gapDays === 0) {
      score += 25;
      reasons.push('Same date');
    } else if (gapDays <= maxDayWindow) {
      score += Math.max(5, 20 - gapDays * 5);
      reasons.push(`Within ${gapDays} day${gapDays === 1 ? '' : 's'}`);
    } else if (score < 75) {
      continue;
    }

    // Same wallet
    if (tx.walletId === candidate.walletId) {
      score += 10;
      reasons.push('Same wallet');
    }

    // Similar merchant name
    const txMerchant = normalizeText(tx.merchant);
    if (candMerchant && txMerchant) {
      if (txMerchant === candMerchant) {
        score += 20;
        reasons.push('Exact merchant match');
      } else if (txMerchant.includes(candMerchant) || candMerchant.includes(txMerchant)) {
        score += 12;
        reasons.push('Similar merchant name');
      }
    }

    const cappedScore = Math.min(100, score);
    if (cappedScore >= minScore) {
      matches.push({ transactionId: tx.id, score: cappedScore, reasons });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}

/** Computes reconciliation difference between a bank statement balance and ledger balance (paisa). */
export function reconcileWalletBalance(
  statementBalancePkr: number,
  ledgerBalancePkr: number
): {
  statementBalancePaisa: number;
  ledgerBalancePaisa: number;
  differencePaisa: number;
  status: 'balanced' | 'discrepancy';
} {
  const statementBalancePaisa = pkrToPaisa(statementBalancePkr);
  const ledgerBalancePaisa = pkrToPaisa(ledgerBalancePkr);
  const differencePaisa = statementBalancePaisa - ledgerBalancePaisa;
  return {
    statementBalancePaisa,
    ledgerBalancePaisa,
    differencePaisa,
    status: differencePaisa === 0 ? 'balanced' : 'discrepancy',
  };
}
