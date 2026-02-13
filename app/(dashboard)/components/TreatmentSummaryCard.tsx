'use client';

import { format } from 'date-fns';
import { Pill, Syringe } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { EmptyState } from './EmptyState';
import type { TreatmentLog } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatTreatmentDisplayName, formatRoute as formatRouteFull } from '@/lib/treatment-utils';

/** Returns null (not '--') so the badge hides when there's no route. */
function formatRoute(value: string | null | undefined) {
  if (!value) return null;
  return formatRouteFull(value);
}

/** Simpler dose format for the summary card (returns null when unknown). */
function formatDose(row: TreatmentLog) {
  if (row.dosage) return row.dosage;
  if (row.mg_amount != null) return `${row.mg_amount.toFixed(2)} mg`;
  return null;
}

export function TreatmentSummaryCard({ treatments }: { treatments: TreatmentLog[] }) {
  return (
    <Card className="overflow-hidden animate-fade-slide-in" style={{ animationDelay: '0.45s' }}>
      <div className="px-4 pt-4 pb-2.5 border-b border-[hsl(var(--border))]">
        <p className="section-title-sm">Today&apos;s Treatments</p>
      </div>

      <div className="px-4 py-3 overflow-y-auto max-h-[280px] insights-scroll">
        {treatments.length > 0 ? (
          <div className="space-y-2">
            {treatments.map((t, i) => {
              const timeStr = t.time ? format(new Date(t.time), 'HH:mm') : '--:--';
              const route = t.route?.trim().toLowerCase() ?? null;
              const isInjection = route === 'sc' || route === 'im' || route === 'iv';
              const Icon = isInjection ? Syringe : Pill;
              const routeLabel = formatRoute(t.route);
              const doseLabel = formatDose(t);

              return (
                <div
                  key={`${t.treatment_name}-${t.time}-${i}`}
                  className="flex items-start gap-3 rounded-xl px-3.5 py-3 bg-[hsl(var(--muted))] border border-[hsl(var(--border))]"
                >
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-foreground/[0.04] mt-0.5">
                    <Icon className="w-3.5 h-3.5 text-foreground/40" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold text-foreground/80 truncate">
                        {formatTreatmentDisplayName(t.treatment_name, t.treatment_type)}
                      </span>
                      <span className="text-[11px] font-mono text-foreground/40 shrink-0">{timeStr}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {doseLabel && (
                        <span className="text-[11px] text-foreground/50">{doseLabel}</span>
                      )}
                      {routeLabel && (
                        <span className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded-md border',
                          isInjection
                            ? 'border-[hsl(var(--metric-hrv))]/25 bg-[hsl(var(--metric-hrv))]/10 text-[hsl(var(--metric-hrv))]/90'
                            : 'border-[hsl(var(--border))] bg-[hsl(var(--card))] text-foreground/50'
                        )}>
                          {routeLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No treatments logged"
            description="No medications or treatments recorded for today."
            compact
          />
        )}
      </div>
    </Card>
  );
}
