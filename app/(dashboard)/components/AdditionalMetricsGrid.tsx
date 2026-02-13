'use client';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type AdditionalMetric = {
  label: string;
  value: string;
  detail?: string;
};

export function AdditionalMetricsGrid({
  metrics,
  className,
}: {
  metrics: AdditionalMetric[];
  className?: string;
}) {
  return (
    <Card className={cn('relative h-full overflow-hidden', className)}>
      <CardContent className="space-y-3 h-full">
        <div>
          <p className="section-title-sm">Deeper Metrics</p>
          <p className="section-subtitle">Nightly oxygen saturation and temperature deviations.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4 transition-colors duration-200 motion-reduce:transition-none hover:border-[hsl(var(--surface-border-hover))]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-foreground/50">{metric.label}</p>
              <p className="text-[20px] font-semibold tracking-[-0.02em] text-foreground metric-value">{metric.value}</p>
              {metric.detail ? <p className="text-sm text-foreground/72">{metric.detail}</p> : null}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
