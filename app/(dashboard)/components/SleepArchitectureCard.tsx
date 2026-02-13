'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type SleepStage = {
  label: string;
  minutes: number;
  value: string;
  color: string;
};

export function SleepArchitectureCard({
  stages,
  fellAsleep,
  wokeUp,
  efficiency,
  totalMinutes,
}: {
  stages: SleepStage[];
  fellAsleep: string;
  wokeUp: string;
  efficiency: number | null;
  totalMinutes: number;
}) {
  const hasData = totalMinutes > 0;

  const efficiencyVariant = efficiency == null ? 'muted'
    : efficiency > 85 ? 'success'
    : efficiency > 70 ? 'warning'
    : 'danger';

  return (
    <Card className="overflow-hidden animate-fade-slide-in" style={{ animationDelay: '0.2s' }}>
      <div className="px-4 pt-4 pb-2 border-b border-white/[0.04] flex items-center justify-between">
        <p className="section-title-sm">Sleep Architecture</p>
        {efficiency != null && (
          <Badge variant={efficiencyVariant} className="text-[10px]">
            {Math.round(efficiency)}% eff
          </Badge>
        )}
      </div>

      <div className="px-4 py-3.5">
        {hasData ? (
          <>
            {/* Stacked bar */}
            <div className="flex h-3 rounded-full overflow-hidden gap-px">
              {stages.map(stage => {
                const pct = totalMinutes > 0 ? (stage.minutes / (totalMinutes + (stages.find(s => s.label === 'Wake')?.minutes ?? 0))) * 100 : 0;
                if (pct <= 0) return null;
                return (
                  <div
                    key={stage.label}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${pct}%`, backgroundColor: stage.color, opacity: 0.7 }}
                  />
                );
              })}
            </div>

            {/* Stage labels */}
            <div className="grid grid-cols-4 gap-2 mt-3">
              {stages.map(stage => (
                <div key={stage.label} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: stage.color, opacity: 0.7 }} />
                  <div className="min-w-0">
                    <span className="text-[10px] text-white/30 uppercase tracking-wide block">{stage.label}</span>
                    <span className="text-xs font-mono text-white/60 font-medium block">{stage.value}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Times */}
            <div className="flex gap-4 mt-3 pt-3 border-t border-white/[0.04]">
              <div>
                <span className="text-[10px] text-white/25 uppercase tracking-wide block">Fell Asleep</span>
                <span className="text-xs font-mono text-white/55 font-medium">{fellAsleep}</span>
              </div>
              <div>
                <span className="text-[10px] text-white/25 uppercase tracking-wide block">Woke Up</span>
                <span className="text-xs font-mono text-white/55 font-medium">{wokeUp}</span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-white/25 italic py-4 text-center">No sleep data recorded</p>
        )}
      </div>
    </Card>
  );
}
