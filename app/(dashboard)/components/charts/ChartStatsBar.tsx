type StatItem = {
  label: string;
  value: string | number | null;
  unit?: string;
  color?: string;
};

export function ChartStatsBar({ stats }: { stats: StatItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-3 py-1.5 text-xs"
        >
          {stat.color && (
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: stat.color }}
            />
          )}
          <span className="font-medium text-foreground/40">{stat.label}</span>
          <span className="font-bold text-foreground tabular-nums">
            {stat.value ?? '--'}
          </span>
          {stat.unit && (
            <span className="font-medium text-foreground/35">{stat.unit}</span>
          )}
        </div>
      ))}
    </div>
  );
}
