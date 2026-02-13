'use client';

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { EmptyState } from './EmptyState';
import type { NeuropathyDailySummary, NeuropathyZonePoint } from '@/lib/types';

const ZONES = [
  { id: 'head_face', label: 'Head / Face' },
  { id: 'upper_limbs', label: 'Upper Limbs' },
  { id: 'chest_upper_back', label: 'Chest + Upper Back' },
  { id: 'abdomen_lower_back', label: 'Abdomen + Lower Back' },
  { id: 'groin_hips', label: 'Groin + Hips' },
  { id: 'lower_limbs', label: 'Lower Limbs' },
  { id: 'whole_body', label: 'Whole Body', full: true },
] as const;

type ZoneId = (typeof ZONES)[number]['id'];

const SVG_ZONES: { id: Exclude<ZoneId, 'whole_body'>; clipPath: string }[] = [
  { id: 'head_face', clipPath: 'url(#zone-head)' },
  { id: 'upper_limbs', clipPath: 'url(#zone-upper-limbs)' },
  { id: 'chest_upper_back', clipPath: 'url(#zone-chest)' },
  { id: 'abdomen_lower_back', clipPath: 'url(#zone-abdomen)' },
  { id: 'groin_hips', clipPath: 'url(#zone-groin)' },
  { id: 'lower_limbs', clipPath: 'url(#zone-lower-limbs)' },
];

const ZONE_LABELS: Record<string, string> = Object.fromEntries(
  ZONES.map((z) => [z.id, z.label])
);

const clamp10 = (v: number) => Math.max(0, Math.min(10, v));

const getHeatColor = (intensity: number | null) => {
  if (intensity == null || intensity <= 0) return 'transparent';
  const v = clamp10(intensity); // v is between 0 and 10

  // Interpolate HSL values from a light yellow/peach to a rich earthy orange
  const h = 40 - (12 * v) / 10; // Hue: 40 (yellow) -> 28 (orange)
  const s = 80 - (10 * v) / 10; // Saturation: 80% -> 70%
  const l = 90 - (40 * v) / 10; // Lightness: 90% -> 50%

  return `hsl(${h} ${s}% ${l}%)`;
};

const SCALE_GRADIENT = `linear-gradient(90deg, ${
  Array.from({ length: 6 }, (_, i) => getHeatColor(((i / 5) * 10) || 0.1)).join(', ')
})`;

interface ZoneStyle {
  color: string;
  value: number | null;
  scale: number;
  fillOpacity: number;
  strokeOpacity: number;
}

function computeZoneStyle(value: number | null): ZoneStyle {
  const color = getHeatColor(value);
  const scale = value == null ? 0 : clamp10(value) / 10;
  return {
    color,
    value,
    scale,
    fillOpacity: value == null ? 0.04 : value <= 0 ? 0 : 0.22 + 0.5 * scale,
    strokeOpacity: value == null ? 0.2 : 0.35 + 0.45 * scale,
  };
}

export function NeuropathyHeatmap({
  zones,
  daily,
}: {
  zones: NeuropathyZonePoint[];
  daily: NeuropathyDailySummary | null;
}) {
  const [hoveredZone, setHoveredZone] = useState<{
    id: ZoneId;
    label: string;
    value: number | null;
  } | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);

  const zoneMap = useMemo(() => {
    const acc: Record<string, number | null> = {};
    for (const z of zones) if (z.zone) acc[z.zone] = z.intensity;
    return acc;
  }, [zones]);

  const zoneStyles = useMemo(() => {
    const styles: Record<string, ZoneStyle> = {};
    for (const zone of ZONES) styles[zone.id] = computeZoneStyle(zoneMap[zone.id] ?? null);
    return styles;
  }, [zoneMap]);

  const { activeZones, avgIntensity, peakZone } = useMemo(() => {
    const active = zones.filter((z) => (z.intensity ?? 0) > 0);
    const avg = active.length
      ? active.reduce((sum, z) => sum + (z.intensity ?? 0), 0) / active.length
      : null;
    const peak = active.length
      ? active.reduce((best, z) => ((z.intensity ?? 0) > (best.intensity ?? 0) ? z : best), active[0])
      : null;
    return { activeZones: active, avgIntensity: avg, peakZone: peak };
  }, [zones]);

  const checkInTime = daily?.time ? format(new Date(daily.time), 'HH:mm') : '--:--';
  const hasData = zones.length > 0;
  const wholeBody = zoneStyles.whole_body;

  const summaryMetrics = [
    { label: 'Avg Intensity', value: avgIntensity?.toFixed(1) ?? '--', suffix: '/10', accent: avgIntensity },
    { label: 'Peak', value: peakZone ? (peakZone.intensity?.toFixed(0) ?? '--') : '--', suffix: '/10', accent: peakZone?.intensity ?? null },
    { label: 'Active Zones', value: hasData ? `${activeZones.length}` : '--', suffix: `/ ${ZONES.length}`, accent: null },
  ];

  return (
    <Card className="relative flex h-full min-h-0 flex-col overflow-hidden">
      {hasData && (
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: `linear-gradient(90deg, ${getHeatColor(avgIntensity ?? 4)} 0%, transparent 55%)` }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_20%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      {/* ─── Header ─── */}
      <div className="relative z-10 flex flex-col gap-4 px-5 pt-5 pb-4 sm:flex-row sm:items-start sm:justify-between border-b border-[hsl(var(--border))]">
        <div>
          <p className="section-title-sm">Zone Intensity</p>
          <p className="section-subtitle mt-1">Reported neuropathic impact by body zone</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={cn('h-1.5 w-1.5 rounded-full', hasData ? 'bg-[hsl(var(--metric-pain))]' : 'bg-foreground/20')} />
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/50">
              {hasData ? `${activeZones.length} active` : 'No data'}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/40">0</span>
              <div className="h-[6px] w-24 rounded-full" style={{ background: SCALE_GRADIENT, opacity: 0.9 }} />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/40">10</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/30">Intensity Scale</span>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div className="relative z-10 flex flex-1 flex-col gap-5 px-5 py-5 min-h-0">
        {/* Summary metrics */}
        <div className={cn('grid grid-cols-3 gap-2.5 shrink-0', !hasData && 'opacity-40')}>
          {summaryMetrics.map((m) => (
            <div
              key={m.label}
              className="rounded-[var(--radius-lg)] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-3.5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/50 mb-2">{m.label}</p>
              <div className="flex items-baseline gap-1">
                <p
                  className="text-[22px] font-semibold tracking-[-0.02em] text-foreground metric-value leading-none"
                  style={m.accent != null ? { color: getHeatColor(m.accent) } : undefined}
                >
                  {m.value}
                </p>
                {m.suffix && <span className="text-xs font-medium text-foreground/40">{m.suffix}</span>}
              </div>
            </div>
          ))}
        </div>

        {/* SVG heatmap */}
        <div
          className="relative flex-1 min-h-0 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] overflow-hidden"
          style={{ backgroundImage: 'linear-gradient(180deg, hsl(var(--card) / 0.9), hsl(var(--muted) / 0.65))' }}
        >
          <div className="flex h-full items-center justify-center p-4 sm:p-6">
            <div className="relative w-full max-w-[480px]">
                <svg
                  viewBox="0 0 320 320"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Vitruvian figure heatmap"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoverPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                  }}
                  onMouseLeave={() => { setHoverPos(null); setHoveredZone(null); }}
                >
                  <defs>
                    <radialGradient id="body-base" cx="50%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="hsl(var(--card))" stopOpacity="0.95" />
                      <stop offset="65%" stopColor="hsl(var(--muted))" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity="0.7" />
                    </radialGradient>
                    <filter id="zone-soft" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                    <filter id="halo-blur" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="10" />
                    </filter>
                    <mask id="mesh-fill-mask" maskUnits="userSpaceOnUse">
                      <rect x="0" y="0" width="320" height="320" fill="black" />
                      <image href="/vitruvian_mask_320.png" x="0" y="0" width="320" height="320" />
                    </mask>
                    <clipPath id="zone-head">
                      <ellipse cx="160" cy="26" rx="24" ry="28" />
                    </clipPath>
                    <clipPath id="zone-upper-limbs">
                      <rect x="0" y="44" width="140" height="32" rx="16" />
                      <rect x="180" y="44" width="140" height="32" rx="16" />
                    </clipPath>
                    <clipPath id="zone-chest">
                      <rect x="122" y="46" width="76" height="50" rx="18" />
                    </clipPath>
                    <clipPath id="zone-abdomen">
                      <rect x="122" y="92" width="76" height="70" rx="18" />
                    </clipPath>
                    <clipPath id="zone-groin">
                      <ellipse cx="160" cy="160" rx="44" ry="20" />
                    </clipPath>
                    <clipPath id="zone-lower-limbs">
                      <rect x="122" y="170" width="76" height="150" rx="18" />
                    </clipPath>
                  </defs>

                  {/* ─── Filled body + zone overlays (masked to mesh silhouette) ─── */}
                  <g mask="url(#mesh-fill-mask)">
                    <rect x="0" y="0" width="320" height="320" fill="url(#body-base)" fillOpacity={0.4} />
                    {SVG_ZONES.map(({ id, clipPath }) => {
                      const s = zoneStyles[id];
                      return (
                        <g
                          key={id}
                          clipPath={clipPath}
                          filter="url(#zone-soft)"
                          pointerEvents="all"
                          onMouseEnter={() =>
                            setHoveredZone({ id, label: ZONE_LABELS[id], value: s.value })
                          }
                          onMouseLeave={() => setHoveredZone(null)}
                        >
                          <title>{ZONE_LABELS[id]}</title>
                          <rect x="0" y="0" width="320" height="320" fill={s.color} fillOpacity={s.fillOpacity} />
                        </g>
                      );
                    })}
                  </g>

                  {wholeBody.value != null && wholeBody.value > 0 && (
                    <g>
                      <circle
                        cx="160"
                        cy="166"
                        r="135"
                        fill="none"
                        stroke={wholeBody.color}
                        strokeWidth={12 + 16 * wholeBody.scale}
                        strokeOpacity={0.22 + 0.38 * wholeBody.scale}
                        filter="url(#halo-blur)"
                        pointerEvents="stroke"
                        onMouseEnter={() =>
                          setHoveredZone({ id: 'whole_body', label: ZONE_LABELS.whole_body, value: wholeBody.value })
                        }
                        onMouseLeave={() => setHoveredZone(null)}
                      />
                    </g>
                  )}

                  {/* ─── Vitruvian line art overlay ─── */}
                  <image
                    href="/gdj_mesh_320.png"
                    x="0"
                    y="0"
                    width="320"
                    height="320"
                    opacity="0.35"
                    pointerEvents="none"
                    style={{ mixBlendMode: 'screen' }}
                  />
                </svg>

                {hoveredZone && hoverPos && (
                  <div
                    className="pointer-events-none absolute z-10 rounded-[var(--radius-md)] border border-[hsl(var(--border))] bg-[hsl(var(--popover))] px-3 py-2 text-xs text-foreground shadow-[var(--shadow-soft)] backdrop-blur-md"
                    style={{
                      left: Math.min(Math.max(8, hoverPos.x + 16), 250),
                      top: Math.min(Math.max(8, hoverPos.y + 16), 240),
                    }}
                  >
                    <div className="text-xs font-medium text-foreground/45 mb-1">
                      {hoveredZone.value != null ? 'Intensity' : 'No data'}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-white/10"
                        style={{
                          backgroundColor: getHeatColor(hoveredZone.value),
                          opacity: hoveredZone.value != null ? 0.9 : 0.2,
                        }}
                      />
                      <span className="font-semibold">{hoveredZone.label}</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-1 pl-[18px]">
                      <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground metric-value">
                        {hoveredZone.value != null ? hoveredZone.value.toFixed(0) : '--'}
                      </span>
                      <span className="text-xs font-medium text-foreground/40">/10</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      {/* ─── Empty state overlay ─── */}
      {!zones.length && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[hsl(var(--background))]/60 backdrop-blur-sm">
          <EmptyState
            title="No Zone Data Recorded"
            description="Complete the daily check-in to see zone intensity here."
            icon={Zap}
            accentColor="--metric-pain"
            compact
            action={{ label: 'Record via Telegram', href: 'https://t.me/' }}
          />
        </div>
      )}
    </Card>
  );
}
