import { cn } from '@/lib/utils';

type GeometryPhase = 'reveal' | 'clear' | 'whole' | 'overlay';

interface VitruvianGeometryProps {
  width: number;  // 320
  height: number; // 320 (actual body diagram height)
  offsetY?: number; // Vertical offset where body content starts (default 32 to match BodyDiagram)
  animationPhase?: string;
  auraReady?: boolean;
  revealOrder?: string[];
  revealIndex?: number;
  overlayIndex?: number;
  activeZoneId?: string | null;
  symptomCoverage?: number;
  systemicIntensity?: number; // 0–10 (from Symptom Notes systemic fields)
}

const SEGMENT_COUNT = 6;
const SEGMENT_GAP_DEG = 8;
const TRANSITION = 'opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 520ms cubic-bezier(0.22, 1, 0.36, 1)';

const ZONE_TO_SEGMENT: Record<string, number> = {
  head_face: 0,
  upper_limbs: 1,
  chest_upper_back: 2,
  abdomen_lower_back: 3,
  groin_hips: 4,
  lower_limbs: 5,
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const radians = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(radians),
    y: cy + r * Math.sin(radians),
  };
}

function buildArcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`;
}

export function VitruvianGeometry({
  width,
  height,
  offsetY = 32,
  animationPhase = 'reveal',
  auraReady = false,
  revealOrder = [],
  revealIndex = 0,
  overlayIndex = 0,
  activeZoneId = null,
  symptomCoverage = 0,
  systemicIntensity = 0,
}: VitruvianGeometryProps) {
  const normalizedPhase: GeometryPhase =
    animationPhase === 'clear' || animationPhase === 'whole' || animationPhase === 'overlay'
      ? animationPhase
      : 'reveal';

  const systemic = Math.max(0, Math.min(10, systemicIntensity));
  const earthOn = systemic > 3;
  const subtleT = systemic <= 3 ? 0 : systemic <= 6 ? (systemic - 3) / 3 : 1; // 0..1
  const strongT = systemic <= 6 ? 0 : (systemic - 6) / 4; // 0..1

  const cx = width / 2;          // 160

  // Basic Vitruvian geometry centered at the middle of the body
  const circleCenterY = offsetY + 135;
  const circleRadius = height - 135;
  const squareX = (width - height) / 2;
  const squareY = offsetY;
  const squareSize = height;

  const progressCount =
    normalizedPhase === 'overlay'
      ? overlayIndex
      : 0;

  const litSegments = new Set<number>();
  for (const zoneId of revealOrder.slice(0, progressCount)) {
    const segment = ZONE_TO_SEGMENT[zoneId];
    if (segment != null) litSegments.add(segment);
  }

  const activeSegment = activeZoneId ? ZONE_TO_SEGMENT[activeZoneId] : null;
  const segmentArc = 360 / SEGMENT_COUNT;
  const clampedCoverage = Math.max(0, Math.min(1, symptomCoverage));
  const isSquareFull = clampedCoverage >= 0.999;
  const squareProgressOpacity = Math.min(0.24 + clampedCoverage * 0.56 + (normalizedPhase === 'whole' && auraReady ? 0.08 : 0), 0.9);
  const segmentPaths = Array.from({ length: SEGMENT_COUNT }, (_, index) => {
    const start = -90 + index * segmentArc + SEGMENT_GAP_DEG / 2;
    const end = -90 + (index + 1) * segmentArc - SEGMENT_GAP_DEG / 2;
    return buildArcPath(cx, circleCenterY, circleRadius, start, end);
  });

  return (
    <g
      strokeWidth="1.3"
      fill="none"
      className={cn("transition-all duration-700")}
    >
      {/* Earth (calm) animation for the square when systemic symptoms are high */}
      <defs>
        <filter id="earth-glow-soft" x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#06b6d4" floodOpacity="0.22" />
          <feDropShadow dx="0" dy="0" stdDeviation="7.5" floodColor="#06b6d4" floodOpacity="0.08" />
        </filter>
      </defs>

      <style>{`
        .earth-breathe {
          transform-box: fill-box;
          transform-origin: center;
        }
        .earth-breathe--subtle,
        .earth-breathe--strong {
          animation: earthBreatheScale var(--earthDur) ease-in-out infinite;
        }
        .earth-breathe__glow {
          opacity: 0;
        }
        .earth-breathe--subtle .earth-breathe__glow {
          animation: earthBreatheGlowSubtle var(--earthDur) ease-in-out infinite;
        }
        .earth-breathe--strong .earth-breathe__glow {
          animation: earthBreatheGlowStrong var(--earthDur) ease-in-out infinite;
        }

        @keyframes earthBreatheScale {
          0%, 100% { transform: scale(calc(1 - var(--earthScale))); }
          50%      { transform: scale(calc(1 + var(--earthScale))); }
        }
        @keyframes earthBreatheGlowSubtle {
          0%, 100% { opacity: 0; }
          50%      { opacity: var(--earthGlowMax); }
        }
        /* slightly sharper pulse, but still calm */
        @keyframes earthBreatheGlowStrong {
          0%, 38%  { opacity: 0; }
          52%      { opacity: var(--earthGlowMax); }
          68%,100% { opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .earth-breathe--subtle,
          .earth-breathe--strong,
          .earth-breathe--subtle .earth-breathe__glow,
          .earth-breathe--strong .earth-breathe__glow {
            animation: none !important;
          }
        }
      `}</style>

      {(() => {
        // <=3: off. 4–6: subtle 8s. >6: stronger + slightly faster.
        const earthDur = earthOn ? (8 - 1.5 * strongT) : 0; // 8s -> ~6.5s
        const earthScale = earthOn ? (0.0035 + 0.0035 * subtleT + 0.006 * strongT) : 0; // ~0.35% -> ~1.3%
        const earthGlowMax = earthOn ? (0.05 + 0.07 * subtleT + 0.13 * strongT) : 0; // subtle -> stronger

        const earthClass = !earthOn ? '' : systemic > 6 ? 'earth-breathe--strong' : 'earth-breathe--subtle';

        return (
          <g
            className={cn('earth-breathe', earthClass)}
            pointerEvents="none"
            style={{
              ['--earthDur' as any]: `${earthDur}s`,
              ['--earthScale' as any]: earthScale.toFixed(4),
              ['--earthGlowMax' as any]: earthGlowMax.toFixed(3),
            }}
          >
            {earthOn && (
              <rect
                x={squareX}
                y={squareY}
                width={squareSize}
                height={squareSize}
                fill="none"
                stroke="#06b6d4"
                strokeWidth={systemic > 6 ? 12 : 10}
                opacity={0}
                filter="url(#earth-glow-soft)"
                className="earth-breathe__glow"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
              />
            )}

            {/* Square representing full body + arm span (square of Vitruvian Man) */}
            <rect
              x={squareX}
              y={squareY}
              width={squareSize}
              height={squareSize}
              stroke="hsl(var(--metric-spo2))"
              opacity="0.2"
              className="transition-colors"
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={squareX}
              y={squareY}
              width={squareSize}
              height={squareSize}
              stroke="hsl(var(--metric-spo2))"
              strokeWidth="2.8"
              fill="none"
              opacity={squareProgressOpacity}
              pathLength={100}
              strokeDasharray={isSquareFull ? undefined : `${clampedCoverage * 100} 100`}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              style={{
                transition: TRANSITION,
                filter: `drop-shadow(0 0 8px rgba(56,189,248,${Math.min(squareProgressOpacity, 0.65)}))`,
              }}
            />
          </g>
        );
      })()}

      {/* Circle centered at navel level (traditional center of circle) - with distinct color */}
      <circle
        cx={cx}
        cy={circleCenterY}      // Center circle at navel level
        r={circleRadius}        // Radius so bottom touches bottom of square (feet level)
        stroke="hsl(var(--metric-pain))"
        opacity={normalizedPhase === 'whole' && auraReady ? 0.52 : normalizedPhase === 'overlay' ? 0.2 : 0}
        className="transition-all duration-500"
      />
      <circle
        cx={cx}
        cy={circleCenterY}
        r={circleRadius}
        stroke="hsl(var(--metric-pain))"
        strokeWidth="8"
        opacity={normalizedPhase === 'whole' && auraReady ? 0.2 : 0}
        style={{
          transition: TRANSITION,
          filter: 'blur(4px)',
        }}
      />

      {segmentPaths.map((path, index) => {
        const baseIntensity = normalizedPhase === 'whole' && auraReady ? 0.56 : normalizedPhase === 'overlay' ? 0.08 : 0;

        const isLit = normalizedPhase === 'overlay' && litSegments.has(index);
        const isActive = normalizedPhase === 'overlay' && activeSegment === index;
        const intensity =
          normalizedPhase === 'whole'
            ? baseIntensity
            : isActive
              ? 0.84
              : isLit
                ? 0.66
                : baseIntensity;

        return (
          <path
            key={`circle-segment-${index}`}
            d={path}
            stroke="hsl(var(--metric-pain))"
            strokeWidth={isActive ? 3.1 : 2.7}
            strokeLinecap="round"
            opacity={intensity}
            style={{
              transition: TRANSITION,
              filter: `drop-shadow(0 0 ${isActive ? 8 : 6}px rgba(239,68,68,${Math.min(intensity * 0.78, 0.62)}))`,
            }}
          />
        );
      })}
    </g>
  );
}
