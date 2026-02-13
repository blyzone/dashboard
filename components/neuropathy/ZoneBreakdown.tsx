import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { NeuropathyZonePoint } from '@/lib/types';

interface ZoneBreakdownProps {
  zones: NeuropathyZonePoint[];
  zoneMap: Record<string, number | null>;
  activeZoneId: string | null;
  effectivePhase: string;
}

const ZONES = [
  { id: 'head_face', label: 'Head / Face' },
  { id: 'upper_limbs', label: 'Upper Limbs' },
  { id: 'chest_upper_back', label: 'Chest + Upper Back' },
  { id: 'abdomen_lower_back', label: 'Abdomen + Lower Back' },
  { id: 'groin_hips', label: 'Groin + Hips' },
  { id: 'lower_limbs', label: 'Lower Limbs' },
  { id: 'whole_body', label: 'Whole Body', full: true },
] as const;

const getHeatColor = (intensity: number | null) => {
  if (intensity == null || intensity <= 0) return 'transparent';
  const v = Math.max(0, Math.min(10, intensity)); // v is between 0 and 10

  // Interpolate HSL values from a light yellow/peach to a rich earthy orange
  const h = 40 - (12 * v) / 10; // Hue: 40 (yellow) -> 28 (orange)
  const s = 80 - (10 * v) / 10; // Saturation: 80% -> 70%
  const l = 90 - (40 * v) / 10; // Lightness: 90% -> 50%

  return `hsl(${h} ${s}% ${l}%)`;
};

export function ZoneBreakdown({ zones, zoneMap, activeZoneId, effectivePhase }: ZoneBreakdownProps) {
  void zones;

  const sortedZones = useMemo(() => {
    const order = [
      'whole_body',
      'head_face',
      'upper_limbs',
      'chest_upper_back',
      'abdomen_lower_back',
      'groin_hips',
      'lower_limbs',
    ] as const;
    return order.map((id) => ZONES.find((z) => z.id === id)!).filter(Boolean);
  }, []);

  return (
    <div className="space-y-2.5">
      <div className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-300/90 shadow-[0_0_6px_rgba(251,113,133,0.55)]" />
        <p className="text-[10px] font-medium tracking-[0.03em] text-slate-200/88">Zone Breakdown</p>
      </div>
      <div className="space-y-1.5">
        {sortedZones.map((zone) => {
          const value = zoneMap[zone.id] ?? null;
          if (value == null) return null;
          const color = getHeatColor(value);
          const width = Math.max((Math.max(0, Math.min(10, value)) / 10) * 100, 3);
          const isActive =
            (activeZoneId === zone.id && (effectivePhase === 'reveal' || effectivePhase === 'overlay')) ||
            (effectivePhase === 'whole' && zone.id === 'whole_body');
          return (
            <div
              key={zone.id}
              className={cn(
                'rounded-xl border border-rose-200/10 bg-[linear-gradient(180deg,rgba(251,113,133,0.065),rgba(255,255,255,0.03))] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all',
                isActive && 'border-white/20 bg-white/[0.065] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(255,255,255,0.06)]'
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color, opacity: 0.9 }} />
                  <span className="truncate text-[9px] font-medium uppercase tracking-[0.05em] text-slate-200/76">{zone.label}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-100/90">{value.toFixed(0)}/10</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-rose-50/[0.08]">
                <span
                  className="block h-1.5 rounded-full"
                  style={{
                    width: `${width}%`,
                    backgroundColor: color,
                    opacity: 0.92,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
