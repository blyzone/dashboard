import { BODY_OUTLINE_PATH } from '@/lib/body-outline-path';

interface BodyDiagramDefsProps {
  width?: number;
  height?: number;
}

export function BodyDiagramDefs({ width = 320, height = 320 }: BodyDiagramDefsProps) {
  return (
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
      <path
        id="aura-outline"
        d={BODY_OUTLINE_PATH}
        transform={`translate(0 ${height}) scale(0.04 -0.04)`}
      />
      <mask id="mesh-fill-mask" maskUnits="userSpaceOnUse">
        <rect x="0" y="0" width={width} height={height} fill="black" />
        <image href="/body_mask_800.png" x="0" y="0" width={width} height={height} />
        {/* Enforce a true transparent separation between legs for all base fills/wireframe. */}
        <polygon points="160,160 152,228 168,228" fill="black" />
      </mask>
      <mask id="groin-gap-mask" maskUnits="userSpaceOnUse">
        <rect x="0" y="0" width={width} height={height} fill="black" />
        <image href="/body_mask_800.png" x="0" y="0" width={width} height={height} />
        <polygon points="160,156 152,204 168,204" fill="black" />
      </mask>
      <mask id="whole-body-mask" maskUnits="userSpaceOnUse">
        <rect x="0" y="0" width={width} height={height} fill="black" />
        <image href="/body_mask_800.png" x="0" y="0" width={width} height={height} />
        <polygon points="160,160 152,228 168,228" fill="black" />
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
        <rect x="122" y="170" width="34" height="150" rx="14" />
        <rect x="164" y="170" width="34" height="150" rx="14" />
      </clipPath>
    </defs>
  );
}
