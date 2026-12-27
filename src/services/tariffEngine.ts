/**
 * Configurable Pakistani Electricity Tariff Engine.
 *
 * Rules:
 * - Never hardcodes a single supposedly current government rate.
 * - Resolves tariff strictly by provider, consumer category, protection
 *   status, and latest effectiveDate <= billingDate.
 * - Uses integer paisa throughout to avoid rounding drift.
 * - Separates estimated charges from actual billed amounts.
 * - If no verified/user-entered tariff matches, returns 'needs_tariff_config'.
 */

import type {
  ElectricityDisco,
  ElectricityMeter,
  ElectricityTariff,
  TariffConfidence,
} from '../types/domainV2';
import { addPaisa, pctOfPaisa, sumPaisa, type Paisa } from '../utils/money';

export const ALL_PAKISTAN_DISCOS: ReadonlyArray<ElectricityDisco> = [
  'LESCO',
  'MEPCO',
  'FESCO',
  'GEPCO',
  'IESCO',
  'K-Electric',
  'HESCO',
  'SEPCO',
  'PESCO',
  'QESCO',
  'TESCO',
];

export interface TariffCalculationInput {
  meter: ElectricityMeter;
  normalUnits: number;
  peakUnits?: number;
  offPeakUnits?: number;
  billingDate: string; // YYYY-MM-DD
  tariffs: ReadonlyArray<ElectricityTariff>;
}

export interface TariffLineItem {
  label: string;
  units?: number;
  ratePaisaPerUnit?: Paisa;
  amountPaisa: Paisa;
}

export interface TariffCalculationResult {
  status: 'calculated' | 'needs_tariff_config' | 'invalid_units';
  message: string;
  tariffId?: string;
  tariffVersion?: string;
  tariffEffectiveDate?: string;
  tariffLastUpdatedAt?: string;
  confidence: TariffConfidence;
  totalUnits: number;
  breakdown: TariffLineItem[];
  energyChargesPaisa: Paisa;
  adjustmentsPaisa: Paisa;
  taxesAndFeesPaisa: Paisa;
  estimatedTotalPaisa: Paisa;
}

/** Finds the latest applicable tariff version effective on or before billingDate. */
export function selectApplicableTariff(
  meter: ElectricityMeter,
  billingDate: string,
  tariffs: ReadonlyArray<ElectricityTariff>
): ElectricityTariff | null {
  const candidates = tariffs.filter(
    (t) =>
      !t.archivedAt &&
      t.provider === meter.provider &&
      t.consumerCategory === meter.consumerCategory &&
      t.protectionStatus === meter.protectionStatus &&
      t.effectiveDate <= billingDate
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (a.effectiveDate !== b.effectiveDate) {
      return b.effectiveDate.localeCompare(a.effectiveDate);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  return candidates[0];
}

/** Calculates progressive slab charges in integer paisa. */
export function calculateSlabEnergyPaisa(
  units: number,
  slabs: ElectricityTariff['slabs']
): { totalPaisa: Paisa; items: TariffLineItem[] } {
  const sorted = [...slabs].sort((a, b) => a.minUnits - b.minUnits);
  const items: TariffLineItem[] = [];
  let remaining = Math.max(0, units);

  for (const slab of sorted) {
    if (remaining <= 0) break;
    const start = Math.max(0, slab.minUnits);
    const span =
      slab.maxUnits === null ? remaining : Math.max(0, slab.maxUnits - start + (start === 0 ? 0 : 1));
    const unitsInSlab = Math.min(remaining, span);
    if (unitsInSlab <= 0) continue;

    const amountPaisa = Math.round(unitsInSlab * slab.ratePaisaPerUnit);
    items.push({
      label:
        slab.maxUnits === null
          ? `Slab ${start}+ units`
          : `Slab ${start}–${slab.maxUnits} units`,
      units: unitsInSlab,
      ratePaisaPerUnit: slab.ratePaisaPerUnit,
      amountPaisa,
    });
    remaining -= unitsInSlab;
  }

  return {
    totalPaisa: sumPaisa(items.map((i) => i.amountPaisa)),
    items,
  };
}

/** Computes electricity consumption delta between two meter readings. */
export function calculateConsumedUnits(
  previousReading: number,
  currentReading: number
): { ok: true; consumed: number } | { ok: false; error: string } {
  if (!Number.isFinite(previousReading) || !Number.isFinite(currentReading)) {
    return { ok: false, error: 'Meter readings must be valid numbers.' };
  }
  if (previousReading < 0 || currentReading < 0) {
    return { ok: false, error: 'Meter readings cannot be negative.' };
  }
  if (currentReading < previousReading) {
    return {
      ok: false,
      error: `Current reading (${currentReading}) is lower than previous reading (${previousReading}).`,
    };
  }
  return { ok: true, consumed: Math.round((currentReading - previousReading) * 100) / 100 };
}

/** Runs the full configurable tariff estimation engine. */
export function estimateElectricityBill(
  input: TariffCalculationInput
): TariffCalculationResult {
  const { meter, normalUnits, peakUnits = 0, offPeakUnits = 0, billingDate, tariffs } = input;

  if (
    !Number.isFinite(normalUnits) ||
    normalUnits < 0 ||
    !Number.isFinite(peakUnits) ||
    peakUnits < 0 ||
    !Number.isFinite(offPeakUnits) ||
    offPeakUnits < 0
  ) {
    return {
      status: 'invalid_units',
      message: 'Consumed units must be zero or positive finite numbers.',
      confidence: 'unavailable',
      totalUnits: 0,
      breakdown: [],
      energyChargesPaisa: 0,
      adjustmentsPaisa: 0,
      taxesAndFeesPaisa: 0,
      estimatedTotalPaisa: 0,
    };
  }

  const isTou = meter.connectionType === 'three_phase_tou' && (peakUnits > 0 || offPeakUnits > 0);
  const totalUnits = isTou ? peakUnits + offPeakUnits : normalUnits;

  const tariff = selectApplicableTariff(meter, billingDate, tariffs);
  if (!tariff) {
    return {
      status: 'needs_tariff_config',
      message: `No tariff version found for ${meter.provider} (${meter.consumerCategory} / ${meter.protectionStatus}) on or before ${billingDate}. Please add the applicable rate or enter the bill manually.`,
      confidence: 'unavailable',
      totalUnits,
      breakdown: [],
      energyChargesPaisa: 0,
      adjustmentsPaisa: 0,
      taxesAndFeesPaisa: 0,
      estimatedTotalPaisa: 0,
    };
  }

  const breakdown: TariffLineItem[] = [];
  let energyChargesPaisa = 0;

  if (isTou && tariff.peakRatePaisa !== undefined && tariff.offPeakRatePaisa !== undefined) {
    const peakAmt = Math.round(peakUnits * tariff.peakRatePaisa);
    const offPeakAmt = Math.round(offPeakUnits * tariff.offPeakRatePaisa);
    breakdown.push({
      label: 'TOU Peak Energy Charges',
      units: peakUnits,
      ratePaisaPerUnit: tariff.peakRatePaisa,
      amountPaisa: peakAmt,
    });
    breakdown.push({
      label: 'TOU Off-Peak Energy Charges',
      units: offPeakUnits,
      ratePaisaPerUnit: tariff.offPeakRatePaisa,
      amountPaisa: offPeakAmt,
    });
    energyChargesPaisa = addPaisa(peakAmt, offPeakAmt);
  } else {
    const slabRes = calculateSlabEnergyPaisa(totalUnits, tariff.slabs);
    breakdown.push(...slabRes.items);
    energyChargesPaisa = slabRes.totalPaisa;
  }

  if (tariff.fixedChargePaisa > 0) {
    breakdown.push({
      label: 'Fixed Charges',
      amountPaisa: tariff.fixedChargePaisa,
    });
  }

  const fcaPaisa = Math.round(totalUnits * tariff.fcaPaisaPerUnit);
  if (fcaPaisa !== 0) {
    breakdown.push({
      label: 'Fuel Charges Adjustment (FCA)',
      units: totalUnits,
      ratePaisaPerUnit: tariff.fcaPaisaPerUnit,
      amountPaisa: fcaPaisa,
    });
  }

  const qtaPaisa = Math.round(totalUnits * tariff.quarterlyAdjPaisaPerUnit);
  if (qtaPaisa !== 0) {
    breakdown.push({
      label: 'Quarterly Tariff Adjustment (QTA)',
      units: totalUnits,
      ratePaisaPerUnit: tariff.quarterlyAdjPaisaPerUnit,
      amountPaisa: qtaPaisa,
    });
  }

  const adjustmentsPaisa = sumPaisa([fcaPaisa, qtaPaisa, tariff.otherSurchargesPaisa]);
  if (tariff.otherSurchargesPaisa > 0) {
    breakdown.push({
      label: 'Other Surcharges',
      amountPaisa: tariff.otherSurchargesPaisa,
    });
  }

  const preTaxSubtotal = addPaisa(
    addPaisa(energyChargesPaisa, tariff.fixedChargePaisa),
    adjustmentsPaisa
  );
  const electricityDutyPaisa = pctOfPaisa(Math.max(0, energyChargesPaisa), tariff.electricityDutyPct);
  const gstBase = addPaisa(Math.max(0, preTaxSubtotal), electricityDutyPaisa);
  const gstPaisa = pctOfPaisa(gstBase, tariff.gstPct);

  if (electricityDutyPaisa > 0) {
    breakdown.push({
      label: `Electricity Duty (${tariff.electricityDutyPct}%)`,
      amountPaisa: electricityDutyPaisa,
    });
  }
  if (gstPaisa > 0) {
    breakdown.push({
      label: `GST (${tariff.gstPct}%)`,
      amountPaisa: gstPaisa,
    });
  }
  if (tariff.tvFeePaisa > 0) {
    breakdown.push({
      label: 'PTV Fee',
      amountPaisa: tariff.tvFeePaisa,
    });
  }

  const taxesAndFeesPaisa = sumPaisa([electricityDutyPaisa, gstPaisa, tariff.tvFeePaisa]);
  const estimatedTotalPaisa = addPaisa(preTaxSubtotal, taxesAndFeesPaisa);

  return {
    status: 'calculated',
    message: `Estimated using ${tariff.provider} tariff version ${tariff.tariffVersion}.`,
    tariffId: tariff.id,
    tariffVersion: tariff.tariffVersion,
    tariffEffectiveDate: tariff.effectiveDate,
    tariffLastUpdatedAt: tariff.updatedAt,
    confidence: tariff.confidence,
    totalUnits,
    breakdown,
    energyChargesPaisa,
    adjustmentsPaisa,
    taxesAndFeesPaisa,
    estimatedTotalPaisa,
  };
}
