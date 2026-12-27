import React, { useState } from 'react';
import { formatPkr } from '../utils/hijri';
import { useStore } from '../context/StoreContext';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const SpendingDonutChart: React.FC<{ slices: DonutSlice[]; centerSub: string }> = ({
  slices,
  centerSub,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = 46;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const active = hoverIdx !== null ? slices[hoverIdx] : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-6">
      <div className="relative flex items-center justify-center mx-auto">
        <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90" role="img" aria-label="Spending breakdown donut chart">
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--md-surface-container)" strokeWidth="13" />
          {slices.map((s, idx) => {
            const frac = s.value / total;
            const dash = frac * circ;
            const currentOffset = offset;
            offset += dash;
            const isHovered = hoverIdx === idx;
            return (
              <circle
                key={s.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={isHovered ? 16.5 : 13}
                strokeDasharray={`${dash} ${circ}`}
                strokeDashoffset={-currentOffset}
                className="transition-all duration-300 ease-out cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setHoverIdx(isHovered ? null : idx)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-5">
          <span className="text-[11px] font-medium text-on-surface-variant truncate max-w-[88px]">
            {active ? active.label : centerSub}
          </span>
          <span className="font-headline font-extrabold text-base text-on-surface tabular-nums leading-tight mt-0.5" dir="ltr">
            {active ? `${Math.round((active.value / total) * 100)}%` : `${(total / 1000).toFixed(1)}k`}
          </span>
        </div>
      </div>

      <ul className="flex flex-col gap-1.5">
        {slices.map((s, idx) => {
          const pct = Math.round((s.value / total) * 100);
          const isHovered = hoverIdx === idx;
          return (
            <li key={s.label}>
              <button
                type="button"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setHoverIdx(isHovered ? null : idx)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors text-start ${
                  isHovered ? 'bg-surface-container' : 'hover:bg-surface-low'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-xs sm:text-sm font-medium text-on-surface truncate">{s.label}</span>
                </span>
                <span className="text-xs font-semibold text-on-surface-variant tabular-nums shrink-0" dir="ltr">
                  {formatPkr(s.value)} · {pct}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export interface BudgetBarDatum {
  label: string;
  budget: number;
  actual: number;
  color: string;
}

export const MonthlyBudgetBarChart: React.FC<{ data: BudgetBarDatum[] }> = ({ data }) => {
  const { t } = useStore();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.budget, d.actual]));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-on-surface-variant">
        <span>{t('budgetVsActual')}</span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-surface-highest inline-block" /> {t('budgetLabel')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> {t('actualLabel')}
          </span>
        </span>
      </div>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="text-xs text-on-surface bg-surface-low px-3.5 py-2 rounded-xl flex items-center justify-between tabular-nums" dir="ltr">
          <span className="font-semibold">{data[hoverIdx].label}</span>
          <span>
            Actual <strong>{formatPkr(data[hoverIdx].actual)}</strong> / Budget {formatPkr(data[hoverIdx].budget)}
          </span>
        </div>
      )}

      <div className="grid gap-2.5 sm:gap-3 items-end h-40 sm:h-44 pt-3 border-b border-outline-variant/60 pb-2" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
        {data.map((d, i) => {
          const bH = d.budget > 0 ? Math.max(6, Math.round((d.budget / maxVal) * 100)) : 0;
          const aH = d.actual > 0 ? Math.max(6, Math.round((d.actual / maxVal) * 100)) : 0;
          return (
            <button
              key={d.label}
              type="button"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => setHoverIdx(hoverIdx === i ? null : i)}
              className="flex flex-col items-center justify-end h-full gap-1.5 focus:outline-none group"
            >
              <div className="w-full flex items-end justify-center gap-1 h-28 sm:h-32">
                <div
                  className="w-3 sm:w-4 rounded-t-md bg-surface-highest transition-all duration-300 ease-out"
                  style={{ height: `${bH}%` }}
                />
                <div
                  className="w-3 sm:w-4 rounded-t-md transition-all duration-300 ease-out"
                  style={{ height: `${aH}%`, backgroundColor: d.actual > d.budget ? 'var(--md-error)' : d.color }}
                />
              </div>
              <span className={`text-[11px] sm:text-xs truncate max-w-full transition-colors ${hoverIdx === i ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface SavingsPoint {
  month: string;
  savingsPkr: number;
}

export const YearlySavingsLineChart: React.FC<{ points: SavingsPoint[] }> = ({ points }) => {
  const { t } = useStore();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 360;
  const h = 118;
  const padX = 18;
  const padY = 16;
  const maxVal = Math.max(1, ...points.map((p) => p.savingsPkr));
  const minVal = Math.min(0, ...points.map((p) => p.savingsPkr));
  const span = maxVal - minVal || 1;

  const coords = points.map((p, i) => ({
    x: padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2),
    y: h - padY - ((p.savingsPkr - minVal) / span) * (h - padY * 2),
    ...p,
  }));

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(h - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(h - padY).toFixed(1)} Z`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-on-surface-variant">{t('monthlyNetSavings')}</span>
        <span className="font-semibold text-primary tabular-nums" dir="ltr">
          {hoverIdx !== null ? `${points[hoverIdx].month}: ${formatPkr(points[hoverIdx].savingsPkr)}` : formatPkr(points[points.length - 1]?.savingsPkr || 0)}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36" role="img" aria-label="Yearly savings trend line chart">
        <defs>
          <linearGradient id="savingsArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--md-primary)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--md-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="var(--md-surface-container)" strokeDasharray="3 3" strokeWidth="1" />
        <line x1={padX} y1={h / 2} x2={w - padX} y2={h / 2} stroke="var(--md-surface-container)" strokeDasharray="3 3" strokeWidth="1" />
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="var(--md-outline-variant)" strokeWidth="1" />
        <path d={areaD} fill="url(#savingsArea)" />
        <path d={pathD} fill="none" stroke="var(--md-primary)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, idx) => (
          <g
            key={c.month}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={() => setHoverIdx(hoverIdx === idx ? null : idx)}
            className="cursor-pointer"
          >
            <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
            <circle cx={c.x} cy={c.y} r={hoverIdx === idx ? 5.5 : 3.5} fill="var(--md-surface-lowest)" stroke="var(--md-primary)" strokeWidth="2.5" />
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between text-[11px] font-medium text-on-surface-variant px-2">
        {points.map((p, i) => (
          <span key={p.month} className={hoverIdx === i ? 'text-primary font-bold' : ''}>
            {p.month}
          </span>
        ))}
      </div>
    </div>
  );
};

export interface MileagePoint {
  label: string;
  kmPerLiter: number;
  fuelPricePkr: number;
}

export const MileageFuelLineChart: React.FC<{ points: MileagePoint[] }> = ({ points }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 340;
  const h = 112;
  const padX = 20;
  const padY = 18;
  const maxKm = Math.max(1, ...points.map((p) => p.kmPerLiter)) * 1.1;
  const minKm = Math.min(...points.map((p) => p.kmPerLiter)) * 0.85;
  const maxPr = Math.max(1, ...points.map((p) => p.fuelPricePkr)) * 1.05;
  const minPr = Math.min(...points.map((p) => p.fuelPricePkr)) * 0.9;

  const kmCoords = points.map((p, i) => ({
    x: padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2),
    y: h - padY - ((p.kmPerLiter - minKm) / Math.max(1, maxKm - minKm)) * (h - padY * 2),
  }));
  const prCoords = points.map((p, i) => ({
    x: padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2),
    y: h - padY - ((p.fuelPricePkr - minPr) / Math.max(1, maxPr - minPr)) * (h - padY * 2),
  }));

  const kmPath = kmCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const prPath = prCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-primary inline-block rounded" /> Mileage (km/L)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-accent inline-block rounded" /> Fuel (PKR/L)
          </span>
        </div>
        {hoverIdx !== null && points[hoverIdx] && (
          <span className="font-mono text-on-surface tabular-nums" dir="ltr">
            {points[hoverIdx].kmPerLiter} km/L · PKR {points[hoverIdx].fuelPricePkr}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28" role="img" aria-label="Vehicle mileage versus fuel price trend">
        <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="var(--md-surface-container)" strokeWidth="1" />
        <line x1={padX} y1={h / 2} x2={w - padX} y2={h / 2} stroke="var(--md-surface-container)" strokeWidth="1" />
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="var(--md-outline-variant)" strokeWidth="1" />
        <path d={prPath} fill="none" stroke="var(--color-accent)" strokeWidth="2.2" strokeDasharray="5 4" strokeLinecap="round" />
        <path d={kmPath} fill="none" stroke="var(--md-primary)" strokeWidth="2.8" strokeLinecap="round" />
        {kmCoords.map((c, idx) => (
          <g key={points[idx].label} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
            <circle cx={c.x} cy={c.y} r="10" fill="transparent" />
            <circle cx={c.x} cy={c.y} r={hoverIdx === idx ? 5 : 3.5} fill="var(--md-primary)" />
            <circle cx={prCoords[idx].x} cy={prCoords[idx].y} r={hoverIdx === idx ? 4.5 : 3} fill="var(--color-accent)" />
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums px-1">
        {points.map((p) => (
          <span key={p.label}>{p.label}</span>
        ))}
      </div>
    </div>
  );
};

export interface HealthBarPoint {
  month: string;
  salaryPkr: number;
  medicalPkr: number;
}

export const SalaryVsMedicalChart: React.FC<{ data: HealthBarPoint[] }> = ({ data }) => {
  const { t } = useStore();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxSal = Math.max(1, ...data.map((d) => d.salaryPkr));

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-on-surface-variant">{t('sixMonthMedVsSalary')}</span>
        <div className="flex items-center gap-3 text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> {t('salaryLabel')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-accent inline-block" /> {t('medicalLabel')}
          </span>
        </div>
      </div>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="text-xs bg-surface-low px-3 py-1.5 rounded-lg flex items-center justify-between text-on-surface tabular-nums" dir="ltr">
          <span className="font-semibold">{data[hoverIdx].month}</span>
          <span>
            {t('medicalLabel')} {formatPkr(data[hoverIdx].medicalPkr)} ({((data[hoverIdx].medicalPkr / Math.max(1, data[hoverIdx].salaryPkr)) * 100).toFixed(1)}%)
          </span>
        </div>
      )}

      <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2 border-b border-outline-variant pb-1.5">
        {data.map((d, i) => {
          const medHeight = Math.min(95, Math.max(8, Math.round((d.medicalPkr / maxSal) * 420)));
          const isCurrent = i === data.length - 1;
          return (
            <div
              key={d.month}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex flex-col items-center justify-end h-full gap-1 cursor-default"
            >
              <div className="w-full flex items-end justify-center gap-1 h-20">
                <div className="w-3 rounded-t-sm bg-primary" style={{ height: '100%' }} />
                <div className="w-3 rounded-t-sm bg-accent transition-all duration-150" style={{ height: `${medHeight}%` }} />
              </div>
              <span className={`text-xs ${isCurrent ? 'text-primary font-semibold' : 'text-on-surface-variant'}`}>
                {d.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface GrowthSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  values: number[];
}

export const SavingsComparisonLineChart: React.FC<{
  labels: string[];
  series: GrowthSeries[];
  unit?: 'pkr' | 'pct';
}> = ({ labels, series, unit = 'pkr' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 196;
  const padL = 52;
  const padR = 16;
  const padT = 14;
  const padB = 26;

  const allVals = series.flatMap((s) => s.values);
  const rawMax = Math.max(unit === 'pct' ? 5 : 1000, ...allVals);
  const rawMin = unit === 'pct' ? Math.min(0, ...allVals) : Math.min(0, ...allVals);
  const span = Math.max(1, rawMax - rawMin);

  const toX = (i: number) =>
    padL + (i / Math.max(1, labels.length - 1)) * (w - padL - padR);
  const toY = (v: number) =>
    h - padB - ((v - rawMin) / span) * (h - padT - padB);

  const formatTick = (v: number) => {
    if (unit === 'pct') return `${v.toFixed(0)}%`;
    if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (Math.abs(v) >= 1_000) return `${Math.round(v / 1_000)}k`;
    return String(Math.round(v));
  };

  const gridTicks = [0, 0.33, 0.66, 1].map((f) => rawMin + span * f);
  const activeIdx = hoverIdx !== null ? hoverIdx : Math.max(0, labels.length - 1);

  return (
    <div className="flex flex-col gap-3">
      {/* Legend + active readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 text-on-surface-variant font-medium">
              <span
                className="w-3 h-0.5 inline-block rounded-full"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
                }}
              />
              {s.label}
            </span>
          ))}
        </div>
        {labels[activeIdx] && (
          <span className="font-mono text-[11px] font-semibold text-primary tabular-nums" dir="ltr">
            {labels[activeIdx]}
          </span>
        )}
      </div>

      {/* Hover readout strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-xl bg-surface-low">
        {series.map((s) => {
          const val = s.values[activeIdx] ?? 0;
          return (
            <div key={s.id} className="min-w-0">
              <div className="text-[11px] text-on-surface-variant truncate flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="truncate">{s.label}</span>
              </div>
              <div className="font-headline font-bold text-xs sm:text-sm text-on-surface tabular-nums truncate" dir="ltr">
                {unit === 'pct'
                  ? `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`
                  : formatPkr(val)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Responsive SVG */}
      <div dir="ltr">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-48 sm:h-52 overflow-visible"
          role="img"
          aria-label="Savings growth comparison chart"
          onMouseLeave={() => setHoverIdx(null)}
        >
        {gridTicks.map((tick, idx) => {
          const y = toY(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke={idx === 0 ? 'var(--md-outline-variant)' : 'var(--md-surface-container)'}
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="var(--md-on-surface-variant)"
              >
                {formatTick(tick)}
              </text>
            </g>
          );
        })}

        {hoverIdx !== null && (
          <line
            x1={toX(hoverIdx)}
            y1={padT}
            x2={toX(hoverIdx)}
            y2={h - padB}
            stroke="var(--md-outline-variant)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {series.map((s) => {
          const pathD = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
            .join(' ');
          return (
            <g key={s.id}>
              <path
                d={pathD}
                fill="none"
                stroke={s.color}
                strokeWidth={s.dashed ? 2 : 2.6}
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {s.values.map((v, i) => (
                <circle
                  key={`${s.id}-${i}`}
                  cx={toX(i)}
                  cy={toY(v)}
                  r={hoverIdx === i ? 4.5 : 2.5}
                  fill={s.color}
                />
              ))}
            </g>
          );
        })}

        {/* X labels + invisible hover columns */}
        {labels.map((label, i) => {
          const x = toX(i);
          const colW = (w - padL - padR) / Math.max(1, labels.length);
          const showLabel =
            labels.length <= 7 || i % 2 === 0 || i === labels.length - 1;
          return (
            <g key={`${label}-${i}`}>
              {showLabel && (
                <text
                  x={x}
                  y={h - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={hoverIdx === i ? 'var(--md-primary)' : 'var(--md-on-surface-variant)'}
                  fontWeight={hoverIdx === i ? 700 : 500}
                >
                  {label}
                </text>
              )}
              <rect
                x={x - colW / 2}
                y={padT}
                width={colW}
                height={h - padT}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
        </svg>
      </div>
    </div>
  );
};

export interface ReturnBarItem {
  label: string;
  returnPct: number;
  currentValuePkr: number;
  color: string;
}

export const ReturnComparisonBarChart: React.FC<{ items: ReturnBarItem[] }> = ({ items }) => {
  const maxAbs = Math.max(10, ...items.map((i) => Math.abs(i.returnPct)));
  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const widthPct = Math.min(100, Math.max(3, (Math.abs(item.returnPct) / maxAbs) * 100));
        const isNegative = item.returnPct < 0;
        return (
          <div key={item.label} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-on-surface truncate">{item.label}</span>
              <span className="tabular-nums shrink-0 flex items-center gap-2" dir="ltr">
                <span className="text-on-surface-variant">{formatPkr(item.currentValuePkr)}</span>
                <span
                  className={`font-bold ${
                    isNegative ? 'text-error' : item.returnPct > 0 ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {item.returnPct >= 0 ? '+' : ''}
                  {item.returnPct.toFixed(1)}%
                </span>
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: isNegative ? 'var(--md-error)' : item.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export interface ExpenseMonthBucket {
  month: string; // short label e.g. Jan..Dec
  monthIdx: number; // 0..11
  total: number;
  categories: {
    key: string;
    label: string;
    color: string;
    value: number;
  }[];
}

export interface YearCompareMonth {
  month: string;
  monthIdx: number;
  yearA: number;
  yearB: number;
}

export const MonthlyExpensesStackedChart: React.FC<{
  buckets: ExpenseMonthBucket[];
  legend: Array<{ key: string; label: string; color: string }>;
  budgetLinePkr?: number;
  activeMonthIdx: number;
}> = ({ buckets, legend, budgetLinePkr = 0, activeMonthIdx }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const selectedIdx = hoverIdx !== null ? hoverIdx : activeMonthIdx;
  const selected = buckets[selectedIdx] || buckets[0];

  const maxExpense = Math.max(0, ...buckets.map((b) => b.total));
  // Keep added expenses visually readable even when the monthly budget cap is much higher
  const showBudgetLine = budgetLinePkr > 0 && (maxExpense === 0 || budgetLinePkr <= maxExpense * 2.5);
  const maxTotal = Math.max(
    showBudgetLine ? budgetLinePkr * 1.12 : maxExpense * 1.2,
    maxExpense,
    1000
  );

  const budgetTopPct =
    showBudgetLine ? Math.min(96, Math.max(4, (budgetLinePkr / maxTotal) * 100)) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Interactive Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          {legend.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5 text-on-surface-variant font-medium">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
        {budgetLinePkr > 0 && (
          <span className="inline-flex items-center gap-1.5 text-on-surface-variant tabular-nums" dir="ltr">
            <span className="w-4 h-0 border-t-2 border-dashed border-error inline-block" />
            Cap {formatPkr(budgetLinePkr)}
          </span>
        )}
      </div>

      {/* Selected Month Dynamic Readout */}
      {selected && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-surface-low flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-xs font-semibold">
              {selected.month}
            </span>
            <span className="font-headline font-bold text-sm sm:text-base text-on-surface tabular-nums" dir="ltr">
              {formatPkr(selected.total)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant tabular-nums" dir="ltr">
            {selected.categories
              .filter((c) => c.value > 0)
              .map((c) => (
                <span key={c.key} className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.label}: <strong className="text-on-surface">{formatPkr(c.value)}</strong>
                </span>
              ))}
            {selected.total === 0 && <span>PKR 0</span>}
          </div>
        </div>
      )}

      {/* 12-Month Stacked Bars */}
      <div className="relative pt-5 pb-1 border-b border-outline-variant/60" dir="ltr">
        {/* Horizontal guide lines */}
        <div className="pointer-events-none absolute inset-x-0 top-5 bottom-7 flex flex-col justify-between">
          {[1, 0.5, 0].map((frac) => (
            <div key={frac} className="border-t border-dashed border-outline-variant/35 relative">
              <span className="absolute -top-2.5 left-0 text-[10px] font-medium text-on-surface-variant/80 bg-surface-lowest pr-1.5 tabular-nums">
                {maxTotal * frac >= 1000
                  ? `${Math.round((maxTotal * frac) / 1000)}k`
                  : Math.round(maxTotal * frac)}
              </span>
            </div>
          ))}
        </div>

        {/* Budget Cap Line */}
        {budgetTopPct !== null && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-error/65 z-10"
            style={{ bottom: `calc(28px + ${budgetTopPct}% * 0.8)` }}
          />
        )}

        <div className="relative z-20 grid grid-cols-12 gap-1 sm:gap-2 items-end h-48 sm:h-52 pl-8">
          {buckets.map((b, idx) => {
            const totalHeightPct = b.total > 0 ? Math.max(5, Math.min(100, (b.total / maxTotal) * 100)) : 0;
            const isSelected = idx === selectedIdx;
            const isCurrent = idx === activeMonthIdx;
            return (
              <button
                key={b.month}
                type="button"
                onMouseEnter={() => setHoverIdx(idx)}
                onFocus={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
                aria-label={`${b.month}: ${formatPkr(b.total)}`}
                className="flex flex-col items-center justify-end h-full gap-1.5 group focus:outline-none"
              >
                <span
                  className={`text-[9px] sm:text-[10px] font-mono tabular-nums transition-opacity ${
                    b.total > 0 && (isSelected || isCurrent)
                      ? 'opacity-100 text-on-surface font-semibold'
                      : 'opacity-0 group-hover:opacity-100 text-on-surface-variant'
                  }`}
                >
                  {b.total >= 1000 ? `${Math.round(b.total / 1000)}k` : b.total > 0 ? b.total : ''}
                </span>
                <div className="w-full flex flex-col justify-end items-center h-36 sm:h-40">
                  {b.total > 0 ? (
                    <div
                      className={`w-full max-w-[30px] rounded-t-lg overflow-hidden flex flex-col-reverse transition-all duration-300 ease-out ${
                        isSelected
                          ? 'ring-2 ring-primary/40 ring-offset-2 ring-offset-surface-lowest'
                          : 'opacity-90 group-hover:opacity-100'
                      }`}
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      {b.categories
                        .filter((c) => c.value > 0)
                        .map((c) => (
                          <div
                            key={c.key}
                            style={{
                              height: `${(c.value / b.total) * 100}%`,
                              backgroundColor: c.color,
                            }}
                            className="w-full transition-all duration-300"
                          />
                        ))}
                    </div>
                  ) : (
                    <div className="w-full max-w-[28px] h-1 rounded-full bg-surface-high/75" />
                  )}
                </div>
                <span
                  className={`text-[10px] sm:text-xs transition-colors ${
                    isSelected
                      ? 'text-primary font-bold'
                      : isCurrent
                        ? 'text-on-surface font-semibold'
                        : 'text-on-surface-variant'
                  }`}
                >
                  {b.month}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const YearlyBillsComparisonChart: React.FC<{
  months: YearCompareMonth[];
  yearA: number;
  yearB: number;
  activeMonthIdx: number;
}> = ({ months, yearA, yearB, activeMonthIdx }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const selectedIdx = hoverIdx !== null ? hoverIdx : activeMonthIdx;
  const selected = months[selectedIdx] || months[0];

  const maxVal = Math.max(1000, ...months.flatMap((m) => [m.yearA, m.yearB]));
  const diff = selected ? selected.yearA - selected.yearB : 0;
  const diffPct =
    selected && selected.yearB > 0
      ? ((selected.yearA - selected.yearB) / selected.yearB) * 100
      : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
            <span className="w-3 h-3 rounded-sm bg-primary inline-block" /> {yearA}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface-variant">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: '#D97706' }} /> {yearB}
          </span>
        </div>
      </div>

      {/* Hover / Selected Month Comparison Strip */}
      {selected && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-surface-low flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-xs font-semibold">
              {selected.month}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-on-surface tabular-nums" dir="ltr">
              {yearA}: <span className="text-primary">{formatPkr(selected.yearA)}</span>
            </span>
            <span className="text-xs sm:text-sm font-semibold text-on-surface tabular-nums" dir="ltr">
              {yearB}: <span style={{ color: '#B45309' }}>{formatPkr(selected.yearB)}</span>
            </span>
          </div>
          <span
            className={`text-xs font-bold tabular-nums px-2.5 py-1 rounded-full ${
              diff > 0
                ? 'bg-error-container text-on-error-container'
                : diff < 0
                  ? 'bg-secondary-container text-primary'
                  : 'bg-surface-container text-on-surface-variant'
            }`}
            dir="ltr"
          >
            {diff > 0 ? '+' : ''}
            {formatPkr(diff)}
            {diffPct !== null ? ` (${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(0)}%)` : ''}
          </span>
        </div>
      )}

      {/* Paired 12-Month Bars */}
      <div className="relative pt-5 pb-1 border-b border-outline-variant/60" dir="ltr">
        <div className="pointer-events-none absolute inset-x-0 top-5 bottom-7 flex flex-col justify-between">
          {[1, 0.5, 0].map((frac) => (
            <div key={frac} className="border-t border-dashed border-outline-variant/35 relative">
              <span className="absolute -top-2.5 left-0 text-[10px] font-medium text-on-surface-variant/80 bg-surface-lowest pr-1.5 tabular-nums">
                {maxVal * frac >= 1000
                  ? `${Math.round((maxVal * frac) / 1000)}k`
                  : Math.round(maxVal * frac)}
              </span>
            </div>
          ))}
        </div>

        <div className="relative z-20 grid grid-cols-12 gap-1 sm:gap-2 items-end h-48 sm:h-52 pl-8">
          {months.map((m, idx) => {
            const hA = m.yearA > 0 ? Math.max(5, Math.round((m.yearA / maxVal) * 100)) : 2;
            const hB = m.yearB > 0 ? Math.max(5, Math.round((m.yearB / maxVal) * 100)) : 2;
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={m.month}
                type="button"
                onMouseEnter={() => setHoverIdx(idx)}
                onFocus={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
                aria-label={`${m.month}: ${yearA} ${formatPkr(m.yearA)} vs ${yearB} ${formatPkr(m.yearB)}`}
                className="flex flex-col items-center justify-end h-full gap-1.5 group focus:outline-none"
              >
                <div
                  className={`w-full flex items-end justify-center gap-0.5 sm:gap-1 h-36 sm:h-40 rounded-t-lg px-0.5 transition-colors ${
                    isSelected ? 'bg-surface-low' : 'group-hover:bg-surface-low/60'
                  }`}
                >
                  <div
                    className="w-1/2 max-w-[14px] rounded-t-md bg-primary transition-all duration-300 ease-out"
                    style={{ height: `${hA}%`, opacity: m.yearA > 0 ? 1 : 0.25 }}
                  />
                  <div
                    className="w-1/2 max-w-[14px] rounded-t-md transition-all duration-300 ease-out"
                    style={{
                      height: `${hB}%`,
                      backgroundColor: '#D97706',
                      opacity: m.yearB > 0 ? 1 : 0.25,
                    }}
                  />
                </div>
                <span
                  className={`text-[10px] sm:text-xs ${
                    isSelected ? 'text-primary font-bold' : 'text-on-surface-variant'
                  }`}
                >
                  {m.month}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
