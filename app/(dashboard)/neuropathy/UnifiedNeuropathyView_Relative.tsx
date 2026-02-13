'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Zap } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { BodyDiagram } from '@/components/neuropathy/BodyDiagram_Test';
import { SensationReport } from '@/components/neuropathy/SensationReport';
import { ZoneBreakdown } from '@/components/neuropathy/ZoneBreakdown';
import { SymptomNotes } from '@/components/neuropathy/SymptomNotes';
import { StatusBar } from '@/components/neuropathy/StatusBar';
import { useNeuropathyAnimation } from '@/hooks/useNeuropathyAnimation';
import type { NeuropathyDailySummary, NeuropathyZonePoint } from '@/lib/types';

// ─── Constants and Types from both files ───
const ZONES = [
  { id: 'head_face', label: 'Head / Face' },
  { id: 'upper_limbs', label: 'Upper Limbs' },
  { id: 'chest_upper_back', label: 'Chest + Upper Back' },
  { id: 'abdomen_lower_back', label: 'Abdomen + Lower Back' },
  { id: 'groin_hips', label: 'Groin + Hips' },
  { id: 'lower_limbs', label: 'Lower Limbs' },
  { id: 'whole_body', label: 'Whole Body', full: true },
] as const;

interface ZoneStyle {
  color: string;
  value: number | null;
  scale: number;
  fillOpacity: number;
  strokeOpacity: number;
}

const SYMPTOM_NOTE_KEYS = [
  'brain_fog',
  'breathing_swallowing',
  'energy_pem',
  'pots_dizziness',
  'recovery_sense',
  'pain_nerve',
  'mental_state',
  'tinnitus',
  'feeling_comparison',
] as const;

const SYSTEMIC_KEYS = [
  'brain_fog',
  'breathing_swallowing',
  'energy_pem',
  'pots_dizziness',
  'recovery_sense',
] as const;

// ─── Helper Functions from both files ───
const clamp10 = (v: number) => Math.max(0, Math.min(10, v));

const getHeatColor = (intensity: number | null) => {
  if (intensity == null || intensity <= 0) return 'transparent';
  const v = clamp10(intensity);
  const h = 40 - (12 * v) / 10;
  const s = 80 - (10 * v) / 10;
  const l = 90 - (40 * v) / 10;
  return `hsl(${h} ${s}% ${l}%)`;
};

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

// ─── The New Unified Component ───
export function UnifiedNeuropathyView({
  daily,
  zones,
}: {
  daily: NeuropathyDailySummary | null;
  zones: NeuropathyZonePoint[];
}) {
  const searchParams = useSearchParams();
  
  const hasData = daily != null && zones.length > 0;
  const overallPain = daily?.overall_pain ?? null;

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

  const avgIntensity = useMemo(() => {
    const active = zones.filter((z) => (z.intensity ?? 0) > 0);
    return active.length ? active.reduce((sum, z) => sum + (z.intensity ?? 0), 0) / active.length : null;
  }, [zones]);

  const symptomCoverage = useMemo(() => {
    if (!daily) return 0;
    const source = daily as Record<string, unknown>;
    const filled = SYMPTOM_NOTE_KEYS.reduce((count, key) => {
      const value = source[key];
      if (value == null) return count;
      const text = String(value).trim();
      if (!text || text.toLowerCase() === 'skipped') return count;
      return count + 1;
    }, 0);
    return filled / SYMPTOM_NOTE_KEYS.length;
  }, [daily]);

  const systemicIntensity = useMemo(() => {
    if (!daily) return 0;
    const source = daily as Record<string, unknown>;
    let sum = 0;
    let n = 0;
    for (const key of SYSTEMIC_KEYS) {
      const raw = source[key];
      if (raw == null) continue;
      const num = Number(raw);
      if (!Number.isFinite(num)) continue;
      sum += num;
      n += 1;
    }
    return n ? clamp10(sum / n) : 0;
  }, [daily]);

  const debugParam = (searchParams?.get('debug') || '').toLowerCase();
  const debugZoneId = (
    debugParam === 'head' ? 'head_face' :
    debugParam === 'upper' ? 'upper_limbs' :
    debugParam === 'chest' ? 'chest_upper_back' :
    debugParam === 'abdomen' ? 'abdomen_lower_back' :
    debugParam === 'groin' ? 'groin_hips' :
    debugParam === 'lower' ? 'lower_limbs' :
    debugParam === 'whole' ? 'whole_body' :
    null
  );

  // For now, let's simplify and just pass the zones to the hook
  // The hook will handle the animation logic internally
  const animation = useNeuropathyAnimation(zones, debugZoneId);

  if (!hasData) {
    return (
      <div className="relative flex items-center justify-center rounded-2xl bg-card border border-dashed border-foreground/10 h-full min-h-[600px]">
        <EmptyState
          title="No Neuropathy Data Recorded"
          description="Complete the daily body observation to see your zone intensity analysis here."
          icon={Zap}
          accentColor="--metric-pain"
          action={{ label: 'Record via Telegram', href: 'https://t.me/' }}
        />
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[760px] w-full overflow-hidden">
      {/* Vitruvian geometry backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,228,185,0.06),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px] opacity-25" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04),transparent_60%)]" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-[1260px] grid-cols-1 items-start gap-6 px-4 pb-24 pt-8 sm:px-6 lg:grid-cols-[260px_minmax(0,620px)_260px] lg:items-center lg:gap-8 lg:px-5">
        {/* Left Flank - Symptom Notes */}
        <div className="w-full max-w-[280px] justify-self-center rounded-2xl border border-white/10 bg-[linear-gradient(170deg,rgba(56,189,248,0.12),rgba(15,23,42,0.72)_45%,rgba(2,6,23,0.86))] p-3.5 shadow-[0_22px_50px_-36px_rgba(14,165,233,0.55)] backdrop-blur-xl lg:justify-self-end">
          <SymptomNotes daily={daily} />
        </div>

        {/* Center Body */}
        <div className="relative flex w-full items-center justify-center lg:justify-self-center">
          <BodyDiagram
            zones={zones}
            zoneStyles={zoneStyles}
            zoneMap={zoneMap}
            onZoneHover={undefined}
            animationPhase={animation.animationPhase}
            revealIndex={animation.revealIndex}
            overlayIndex={animation.overlayIndex}
            activeZoneId={animation.activeZoneId}
            auraReady={animation.auraReady}
            revealOrder={animation.revealOrder}
            symptomCoverage={symptomCoverage}
            systemicIntensity={systemicIntensity}
          />
        </div>

        {/* Right Flank - Sensation Report + Zones */}
        <div className="w-full max-w-[280px] space-y-3.5 justify-self-center rounded-2xl border border-white/10 bg-[linear-gradient(170deg,rgba(248,113,113,0.1),rgba(15,23,42,0.72)_45%,rgba(2,6,23,0.86))] p-3.5 shadow-[0_22px_50px_-36px_rgba(248,113,113,0.45)] backdrop-blur-xl lg:justify-self-start">
          <SensationReport daily={daily} />
          <ZoneBreakdown
            zones={zones}
            zoneMap={zoneMap}
            activeZoneId={animation.activeZoneId}
            effectivePhase={animation.animationPhase}
          />
        </div>
      </div>

      {/* Global Status Bar */}
      <StatusBar
        overallPain={overallPain}
        zones={zones}
        avgIntensity={avgIntensity}
        time={daily?.time ?? null}
      />
    </div>
  );
}
