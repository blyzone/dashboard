'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { BodyDiagramDefs } from './BodyDiagramDefs';
import { VitruvianGeometry } from './VitruvianGeometry';
import type { NeuropathyZonePoint } from '@/lib/types';

interface ZoneStyle {
  color: string;
  value: number | null;
  scale: number;
  fillOpacity: number;
  strokeOpacity: number;
}

interface BodyDiagramProps {
  zones: NeuropathyZonePoint[];
  zoneStyles: Record<string, ZoneStyle>;
  zoneMap: Record<string, number | null>;
  onZoneHover?: (zoneId: string | null) => void;
  animationPhase?: string;
  revealIndex?: number;
  overlayIndex?: number;
  activeZoneId?: string | null;
  auraReady?: boolean;
  revealOrder?: string[];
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

const SVG_ZONES = [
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

const REVEAL_ORDER = [
  'head_face',
  'upper_limbs',
  'chest_upper_back',
  'abdomen_lower_back',
  'groin_hips',
  'lower_limbs',
];

export function BodyDiagram({ 
  zones, 
  zoneStyles, 
  zoneMap, 
  onZoneHover,
  animationPhase: propAnimationPhase,
  revealIndex: propRevealIndex,
  overlayIndex: propOverlayIndex,
  activeZoneId: propActiveZoneId,
  auraReady: propAuraReady,
  revealOrder: propRevealOrder
}: BodyDiagramProps) {
  const searchParams = useSearchParams();

  // Use provided animation props or defaults
  const animationPhase = propAnimationPhase ?? 'reveal';
  const revealIndex = propRevealIndex ?? 0;
  const overlayIndex = propOverlayIndex ?? 0;
  const activeZoneId = propActiveZoneId ?? null;
  const auraReady = propAuraReady ?? false;

  const revealRank = useMemo(() => {
    const map = new Map<string, number>();
    REVEAL_ORDER.forEach((zoneId, idx) => map.set(zoneId, idx));
    return map;
  }, []);

  // Use provided animation state or compute locally
  let effectivePhase, effectiveRevealIndex, effectiveActiveZoneId;
  
  if (propAnimationPhase !== undefined && propRevealIndex !== undefined && propOverlayIndex !== undefined) {
    // Use provided values
    effectivePhase = animationPhase;
    effectiveRevealIndex = revealIndex;
    effectiveActiveZoneId = activeZoneId;
  } else {
    // Compute locally when hook is used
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

    const isDebug = debugZoneId != null;
    effectivePhase = isDebug
      ? debugZoneId === 'whole_body'
        ? 'whole'
        : 'reveal'
      : animationPhase;

    effectiveRevealIndex = isDebug && debugZoneId !== 'whole_body'
      ? Math.max(1, REVEAL_ORDER.findIndex((z) => z === debugZoneId) + 1)
      : revealIndex;

    effectiveActiveZoneId = isDebug ? debugZoneId : activeZoneId;
  }
  
  const showWholeBodyOverlay = effectivePhase === 'whole' || effectivePhase === 'overlay';
  const wholeBodyAlpha = auraReady ? 1 : 0;
  const wholeBody = zoneStyles.whole_body;

  return (
    <div className="relative w-full max-w-[640px]">
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox="0 0 320 440"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full"
          role="img"
          aria-label="Neuropathy body heatmap"
          onMouseMove={() => {}}
          onMouseLeave={() => {}}
        >
          {/* Vitruvian Geometry: Strict Renaissance Proportions with Anatomical Anchors */}
          <g transform="translate(0, 60)">
            <VitruvianGeometry width={320} height={320} offsetY={0} />
          </g>

          <BodyDiagramDefs />

          {/* Move the body diagram content down to center in viewBox */}
          <g transform="translate(0, 60)">
            {/* Zone fills masked to body silhouette */}
            <g mask="url(#mesh-fill-mask)">
            {SVG_ZONES.map(({ id, clipPath }) => {
              const s = zoneStyles[id];
              const isAnimating = effectiveActiveZoneId === id;
              const rank = revealRank.get(id);
              const isRevealed = rank != null ? rank < effectiveRevealIndex : true;
              const fillOpacity =
                effectivePhase === 'reveal'
                  ? isRevealed
                    ? s.fillOpacity
                    : 0
                  : effectivePhase === 'overlay'
                    ? rank != null && rank < overlayIndex
                      ? s.fillOpacity
                      : 0
                    : effectivePhase === 'clear' || effectivePhase === 'whole'
                      ? 0
                      : s.fillOpacity;
              const zoneMask = id === 'groin_hips' ? 'url(#groin-gap-mask)' : undefined;

              return (
                <g
                  key={id}
                  clipPath={clipPath}
                  filter="url(#zone-soft)"
                  mask={zoneMask}
                  pointerEvents="all"
                  onMouseEnter={() => onZoneHover?.(id)}
                  onMouseLeave={() => onZoneHover?.(null)}
                >
                  <title>{ZONE_LABELS[id]}</title>
                  <rect
                    x="0"
                    y="0"
                    width="320"
                    height="320"
                    fill={s.color}
                    fillOpacity={fillOpacity}
                    className="transition-[fill-opacity] duration-500"
                  />
                  {isAnimating && (
                    <rect
                      x="0"
                      y="0"
                      width="320"
                      height="320"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="4"
                      strokeOpacity="0.8"
                      filter="url(#halo-blur)"
                      className="animate-pulse"
                    />
                  )}
                </g>
              );
            })}
            {showWholeBodyOverlay && (
              <g style={{ opacity: wholeBodyAlpha, transition: 'opacity 1200ms ease' }}>
                <rect
                  x="0"
                  y="0"
                  width="320"
                  height="320"
                  fill="hsl(0 92% 60%)"
                  fillOpacity={0.14 + 0.2 * (wholeBody.scale ?? 0.6)}
                  style={{ mixBlendMode: 'screen' }}
                  mask="url(#whole-body-mask)"
                />
              </g>
            )}
          </g>
          </g>

          {/* Body outline - also needs to be moved down */}
          <g pointerEvents="none" transform="translate(0, 60)">
            <use
              href="#aura-outline"
              fill="none"
              stroke="hsl(var(--foreground))"
              strokeOpacity={0.18}
              strokeWidth={1.4}
            />
            {showWholeBodyOverlay && (
              <g style={{ opacity: wholeBodyAlpha, transition: 'opacity 1200ms ease' }}>
                <use
                  href="#aura-outline"
                  fill="none"
                  stroke="hsl(15 85% 55%)"
                  strokeOpacity={0.85}
                  strokeWidth={3 + 1.4 * (wholeBody.scale ?? 0.6)}
                  filter="url(#halo-blur)"
                />
                <use
                  href="#aura-outline"
                  fill="none"
                  stroke="hsl(15 90% 62%)"
                  strokeOpacity={0.85}
                  strokeWidth={13 + 4 * (wholeBody.scale ?? 0.6)}
                  filter="url(#halo-blur)"
                />
                <use
                  href="#aura-outline"
                  fill="none"
                  stroke="hsl(15 95% 66%)"
                  strokeOpacity={0.5}
                  strokeWidth={20 + 5 * (wholeBody.scale ?? 0.6)}
                  filter="url(#halo-blur)"
                />
              </g>
            )}
          </g>

          {/* High-res wireframe overlay - also needs to be moved down */}
          <g transform="translate(0, 60)">
            <image
              href="/body_wireframe_800.png"
              x="0" y="0" width="320" height="320"
              opacity="0.45"
              pointerEvents="none"
              style={{ mixBlendMode: 'screen' }}
              mask="url(#mesh-fill-mask)"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}