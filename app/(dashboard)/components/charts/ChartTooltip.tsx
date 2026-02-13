'use client';

type TooltipRow = {
  label: string;
  value: string | number | null;
  unit?: string;
  color?: string;
};

type ChartTooltipProps = {
  timeLabel: string;
  rows: TooltipRow[];
};

export function ChartTooltip({ timeLabel, rows }: ChartTooltipProps) {
  return (
    <div className="min-w-[148px] rounded-xl border border-white/15 bg-[linear-gradient(165deg,rgba(15,23,42,0.82)_0%,rgba(30,41,59,0.72)_54%,rgba(2,6,23,0.88)_100%)] px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
      <p className="mb-2 text-xs font-medium tracking-wide text-slate-400/80">
        {timeLabel}
      </p>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={`${row.label}-${row.value}`} className="flex items-baseline justify-between gap-6">
            <div className="flex items-center gap-2">
              {row.color && (
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
              )}
              <span
                className="text-xs font-medium"
                style={{ color: row.color || 'hsl(var(--foreground) / 0.72)' }}
              >
                {row.label}
              </span>
            </div>
            <span
              className="text-[13px] font-semibold tabular-nums"
              style={{ color: row.color || 'hsl(var(--foreground) / 0.98)' }}
            >
              {row.value ?? '--'}
              {row.unit ? (
                <span className="ml-1 text-[11px] font-medium text-slate-400/80">{row.unit}</span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
