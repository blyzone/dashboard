'use client';

import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { NeuropathyDailySummary, NeuropathyZonePoint } from '@/lib/types';

const ZONES = [
  { id: 'head_face', label: 'Head / Face' },
  { id: 'upper_limbs', label: 'Upper Limbs' },
  { id: 'chest_upper_back', label: 'Chest + Upper Back' },
  { id: 'abdomen_lower_back', label: 'Abdomen + Lower Back' },
  { id: 'groin_hips', label: 'Groin + Hips' },
  { id: 'lower_limbs', label: 'Lower Limbs' },
  { id: 'whole_body', label: 'Whole Body' },
] as const;

const ZONE_LABELS: Record<string, string> = Object.fromEntries(
  ZONES.map((z) => [z.id, z.label])
);

const SENSATION_TYPES = [
  { key: 'burning' as const, label: 'Burning' },
  { key: 'tingling' as const, label: 'Tingling' },
  { key: 'numbness' as const, label: 'Numbness' },
  { key: 'temp_sensitivity' as const, label: 'Temp Sensitivity' },
  { key: 'fatigue' as const, label: 'Fatigue' },
];

const CHECKIN_FIELDS = [
  { key: 'brain_fog', label: 'Brain Fog' },
  { key: 'energy_pem', label: 'Energy / PEM' },
  { key: 'mental_state', label: 'Mental State' },
  { key: 'pots_dizziness', label: 'POTS / Dizzy' },
  { key: 'breathing_swallowing', label: 'Breath / Swallow' },
  { key: 'pain_nerve', label: 'Nerve Pain' },
  { key: 'tinnitus', label: 'Tinnitus' },
  { key: 'recovery_sense', label: 'Recovery' },
  { key: 'feeling_comparison', label: 'Trend' },
];

function normalizeFeelingComparison(value: string): string {
  const cleaned = value.replace(/^[^A-Za-z0-9]+/, '').trim().toLowerCase();
  if (cleaned === 'much worse') return 'Worse';
  if (cleaned === 'slightly worse') return 'Slightly Worse';
  if (cleaned === 'same') return 'Stable';
  if (cleaned === 'slightly better') return 'Slightly Better';
  if (cleaned === 'much better') return 'Better';
  if (!cleaned) return value.trim();
  return cleaned
    .split(/\s+/)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ');
}

const getHeatColor = (intensity: number | null) => {
  if (intensity == null || intensity <= 0) return 'transparent';
  const v = Math.max(0, Math.min(10, intensity)); // v is between 0 and 10

  // Interpolate HSL values from a light yellow/peach to a rich earthy orange
  const h = 40 - (12 * v) / 10; // Hue: 40 (yellow) -> 28 (orange)
  const s = 80 - (10 * v) / 10; // Saturation: 80% -> 70%
  const l = 90 - (40 * v) / 10; // Lightness: 90% -> 50%

  return `hsl(${h} ${s}% ${l}%)`;
};

export function NeuropathySummaryCard({
  daily,
  zones,
}: {
  daily: NeuropathyDailySummary | null;
  zones: NeuropathyZonePoint[];
}) {
  const summaryAverage = daily?.avg_intensity;
  const summaryPeak = daily?.max_intensity;
  const overallPain = daily?.overall_pain;
  const checkInTime = daily?.time ? format(new Date(daily.time), 'HH:mm') : '--:--';
  const hasData = daily != null;

  const sensationData = SENSATION_TYPES.map((s) => ({
    ...s,
    value: daily?.[s.key] ?? null,
    color: getHeatColor(daily?.[s.key] ?? null),
  })).filter((s) => s.value != null);

  const checkInNotes = CHECKIN_FIELDS.map((field) => {
    const rawValue = (daily as Record<string, string | null> | null)?.[field.key] ?? null;
    const value =
      field.key === 'feeling_comparison' && rawValue
        ? normalizeFeelingComparison(rawValue)
        : rawValue;
    return {
      ...field,
      value,
    };
  }).filter((item) => item.value);

  const optionalNote = daily?.notes ?? null;
  const trigger = daily?.trigger ?? null;

  const zoneMap: Record<string, number | null> = {};
  for (const z of zones) if (z.zone) zoneMap[z.zone] = z.intensity;
  const activeZones = zones.filter((z) => (z.intensity ?? 0) > 0);
  const peakZone = activeZones.length
    ? activeZones.reduce((best, z) => ((z.intensity ?? 0) > (best.intensity ?? 0) ? z : best), activeZones[0])
    : null;
  const sortedZones = [...ZONES].sort((a, b) => (zoneMap[b.id] ?? -1) - (zoneMap[a.id] ?? -1));


  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      {hasData && (
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: `linear-gradient(90deg, hsl(var(--metric-pain)) 0%, transparent 50%)` }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_30%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      <div className="card-header horizontal">
        <div>
          <p className="section-title-sm">Sensation Report</p>
          <p className="section-subtitle mt-1">Body observation and check-in data</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-3 py-1.5 text-xs">
            <div className={cn('h-2.5 w-2.5 rounded-full', hasData ? 'bg-[hsl(var(--recovery))]' : 'bg-foreground/20')} />
            <span className="font-semibold uppercase tracking-[0.1em] text-foreground/50">
              {hasData ? 'Recorded' : 'Pending'}
            </span>
          </div>
          {overallPain != null && (
            <>
              <div className="h-10 w-px bg-[hsl(var(--border))]" />
              <div className="text-right">
                <p className="section-kicker mb-1">Overall Pain</p>
                <div className="flex items-baseline gap-1">
                  <p
                    className="text-2xl font-bold tracking-[-0.02em] text-foreground metric-value"
                    style={{ color: getHeatColor(overallPain) }}
                  >
                    {overallPain.toFixed(0)}
                  </p>
                  <span className="text-sm font-medium text-foreground/40">/10</span>
                </div>
              </div>
            </>
          )}
          <div className="h-10 w-px bg-[hsl(var(--border))]" />
          <div className="text-right">
            <p className="section-kicker mb-1">Check-in Time</p>
            <p className="text-2xl font-bold tracking-[-0.02em] text-foreground metric-value">{checkInTime}</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto">
        <div className="flex flex-col gap-5 px-5 py-5">

        {sensationData.length > 0 && (
          <div className="space-y-3">
            <p className="section-kicker">Sensation Breakdown</p>
            <div className="space-y-2.5">
              {sensationData.map((s) => {
                const scale = (s.value ?? 0) / 10;
                return (
                  <div key={s.key} className="flex items-center gap-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-foreground/50 w-32 shrink-0">
                      {s.label}
                    </span>
                    <div className="flex-1 h-2 bg-foreground/[0.04] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.max(scale * 100, 3)}%`,
                          backgroundColor: s.color,
                          opacity: 0.9,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground/80 w-8 text-right">
                      {s.value?.toFixed(0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeZones.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-[hsl(var(--border))]">
            <div className="flex items-center justify-between">
              <p className="section-kicker">Zone Breakdown</p>
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground/40">
                {activeZones.length} / {ZONES.length} zones
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sortedZones.map((zone) => {
                const value = zoneMap[zone.id] ?? null;
                const color = getHeatColor(value);
                const scale = value != null ? Math.max(0, Math.min(10, value)) / 10 : 0;
                const isPeak = peakZone && zone.id === peakZone.zone;
                return (
                  <div
                    key={zone.id}
                    className={cn(
                      'flex items-center justify-between rounded-lg border bg-[hsl(var(--muted))] px-3 py-2.5 transition-colors duration-150',
                      value == null
                        ? 'opacity-40 border-transparent'
                        : isPeak
                          ? 'border-transparent bg-[hsl(var(--metric-pain))]/10'
                          : 'border-transparent hover:bg-foreground/5'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'h-2.5 w-2.5 shrink-0 rounded-full',
                          isPeak && 'ring-1 ring-[hsl(var(--metric-pain))]/40'
                        )}
                        style={{ backgroundColor: color, opacity: value == null ? 0.2 : 0.9 }}
                      />
                      <span
                        className={cn(
                          'text-sm font-semibold truncate',
                          value == null ? 'text-foreground/50' : 'text-foreground'
                        )}
                      >
                        {zone.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-foreground/[0.04]">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: value != null ? `${Math.max(scale * 100, 4)}%` : '0%',
                            backgroundColor: color,
                            opacity: 0.9,
                          }}
                        />
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-foreground/70 w-8 text-right">
                        {value != null ? value.toFixed(0) : '--'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {checkInNotes.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-[hsl(var(--border))]">
            <div className="flex items-center justify-between">
              <p className="section-kicker">Additional Check-in</p>
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground/40">
                {checkInNotes.length} items
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {checkInNotes.map((item) => (
                <div
                  key={item.key}
                  className="rounded-lg border border-transparent bg-[hsl(var(--muted))] px-3 py-2.5 transition-colors duration-150 hover:bg-foreground/5"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">{item.label}</p>
                  <p className="text-sm font-semibold text-foreground mt-1 leading-snug">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(optionalNote || trigger) && (
          <div className="space-y-3 pt-4 border-t border-[hsl(var(--border))]">
            {trigger && (
              <div className="rounded-lg border border-[hsl(var(--metric-pain))]/20 bg-[hsl(var(--metric-pain))]/5 px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--metric-pain))]/80">Trigger</p>
                <p className="text-sm font-semibold text-foreground/90 mt-1 leading-snug">{trigger}</p>
              </div>
            )}
            {optionalNote && (
              <div className="rounded-lg border border-transparent bg-[hsl(var(--muted))] px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">Notes</p>
                <p className="text-sm font-medium text-foreground/80 mt-1 leading-snug">{optionalNote}</p>
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {!hasData && (
        <div className="relative z-10 mt-auto border-t border-[hsl(var(--border))] px-5 py-4">
          <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
            <div className="h-2 w-2 rounded-full bg-foreground/15" />
            <div>
              <p className="text-sm font-semibold text-foreground/60">No check-in recorded</p>
              <p className="text-xs font-medium text-foreground/40 mt-0.5">
                Complete {"today's"} check-in via Telegram to populate this panel.
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
