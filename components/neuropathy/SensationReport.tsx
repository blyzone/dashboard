import { useMemo } from 'react';
import { NeuropathyDailySummary } from '@/lib/types';

interface SensationReportProps {
  daily: NeuropathyDailySummary | null;
}

const SENSATION_TYPES = [
  { key: 'burning' as const, label: 'Burning' },
  { key: 'tingling' as const, label: 'Tingling' },
  { key: 'numbness' as const, label: 'Numbness' },
  { key: 'temp_sensitivity' as const, label: 'Temp Sensitivity' },
  { key: 'fatigue' as const, label: 'Fatigue' },
];

const getHeatColor = (intensity: number | null) => {
  if (intensity == null || intensity <= 0) return 'transparent';
  const v = Math.max(0, Math.min(10, intensity)); // v is between 0 and 10

  // Interpolate HSL values from a light yellow/peach to a rich earthy orange
  const h = 40 - (12 * v) / 10; // Hue: 40 (yellow) -> 28 (orange)
  const s = 80 - (10 * v) / 10; // Saturation: 80% -> 70%
  const l = 90 - (40 * v) / 10; // Lightness: 90% -> 50%

  return `hsl(${h} ${s}% ${l}%)`;
};

export function SensationReport({ daily }: SensationReportProps) {
  const sensationData = useMemo(() => SENSATION_TYPES.map((s) => ({
    ...s,
    value: daily?.[s.key] ?? null,
    color: getHeatColor(daily?.[s.key] ?? null),
  })).filter((s) => s.value != null), [daily]);

  return (
    <div className="space-y-2.5">
      <div className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-300/90 shadow-[0_0_6px_rgba(251,113,133,0.55)]" />
        <p className="text-[10px] font-medium tracking-[0.03em] text-slate-200/88">Sensation Report</p>
      </div>

      <div className="space-y-1.5">
        {sensationData.length > 0 ? (
          sensationData.map((s) => (
            <div
              key={s.key}
              className="rounded-xl border border-rose-200/10 bg-[linear-gradient(180deg,rgba(251,113,133,0.07),rgba(255,255,255,0.03))] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color === 'transparent' ? 'rgba(226,232,240,0.55)' : s.color, opacity: 0.95 }}
                  />
                  <span className="truncate text-[9px] font-medium uppercase tracking-[0.05em] text-slate-200/76">{s.label}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-100/90">{s.value?.toFixed(0) ?? '--'}/10</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-rose-50/[0.08]">
                <span className="block h-1.5 rounded-full bg-slate-200/70">
                  <span
                    className="block h-1.5 rounded-full"
                    style={{
                      width: `${Math.max(((s.value ?? 0) / 10) * 100, 3)}%`,
                      backgroundColor: s.color,
                      opacity: 0.9,
                    }}
                  />
                </span>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-300/72">
            No sensation data
          </p>
        )}
      </div>
    </div>
  );
}
