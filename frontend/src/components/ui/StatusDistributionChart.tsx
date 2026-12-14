import React from 'react';
import { ApprovalStatus } from '../../types';

interface StatusDistributionChartProps {
  /** Counts per approval status. Missing keys are treated as 0. */
  counts: Partial<Record<ApprovalStatus, number>>;
}

interface Segment {
  status: ApprovalStatus;
  label: string;
  color: string;
  count: number;
}

const SEGMENTS: { status: ApprovalStatus; label: string; color: string }[] = [
  { status: 'APROBADO', label: 'Aprobados', color: '#16a34a' }, // green-600
  { status: 'PENDIENTE', label: 'Pendientes', color: '#d97706' }, // amber-600
  { status: 'RECHAZADO', label: 'Rechazados', color: '#dc2626' }, // red-600
];

const SIZE = 208;
const STROKE = 26;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Donut chart showing the distribution of fossils by approval status.
 * Pure SVG — no charting dependency. Handles zero counts gracefully:
 * empty segments are skipped and a fully-empty dataset renders a
 * neutral ring with "Sin datos" in the center.
 */
export const StatusDistributionChart: React.FC<StatusDistributionChartProps> = ({
  counts,
}) => {
  const segments: Segment[] = SEGMENTS.map((s) => ({
    ...s,
    count: counts[s.status] ?? 0,
  }));
  const total = segments.reduce((acc, s) => acc + s.count, 0);

  // Offset accumulator for stroke-dasharray segments.
  let offset = 0;

  return (
    <div className="flex flex-1 flex-col sm:flex-row items-center justify-center gap-8 min-h-[280px]">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Distribución de hallazgos por estado">
          {/* Background ring */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#e7e5e4"
            strokeWidth={STROKE}
          />
          {total > 0 &&
            segments
              .filter((s) => s.count > 0)
              .map((s) => {
                const fraction = s.count / total;
                const dash = fraction * CIRCUMFERENCE;
                const el = (
                  <circle
                    key={s.status}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={STROKE}
                    strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                    strokeDashoffset={-offset}
                    transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                  />
                );
                offset += dash;
                return el;
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-earth-700">{total}</span>
          <span className="text-xs text-stone-500">hallazgos</span>
        </div>
      </div>

      <ul className="space-y-3 w-full max-w-xs">
        {segments.map((s) => {
          const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
          return (
            <li key={s.status} className="flex items-center justify-between text-sm">
              <span className="flex items-center space-x-2 text-stone-700">
                <span
                  className="inline-block w-3 h-3 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </span>
              <span className="text-stone-600">
                <span className="font-semibold text-stone-800">{s.count}</span>
                <span className="text-stone-400"> ({pct}%)</span>
              </span>
            </li>
          );
        })}
        {total === 0 && (
          <li className="text-sm text-stone-500 text-center sm:text-left">
            Sin hallazgos registrados todavía.
          </li>
        )}
      </ul>
    </div>
  );
};
