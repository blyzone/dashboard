'use client';

import { Card } from '@/components/ui/card';

type AfiyahStatus = 'Balanced' | 'Recovering' | 'Strained' | 'No Data';

const STATUS_COLORS: Record<AfiyahStatus, string> = {
  'Balanced': 'hsl(var(--metric-hrv))',
  'Recovering': 'hsl(var(--metric-temp))',
  'Strained': 'hsl(var(--metric-pain))',
  'No Data': 'rgba(255,255,255,0.15)',
};

const COMPONENT_META = [
  { key: 'sleep', label: 'Sleep', weight: '30%', color: 'hsl(var(--metric-sleep))' },
  { key: 'hrv', label: 'HRV', weight: '30%', color: 'hsl(var(--metric-hrv))' },
  { key: 'restingHr', label: 'Resting HR', weight: '15%', color: 'hsl(var(--metric-hr))' },
  { key: 'activity', label: 'Activity', weight: '15%', color: 'hsl(var(--metric-steps))' },
  { key: 'pain', label: 'Pain', weight: '10%', color: 'hsl(var(--metric-pain))' },
] as const;

function getDotColor(score: number | null): string {
  if (score === null) return 'rgba(255,255,255,0.1)';
  if (score > 70) return 'hsl(var(--metric-hrv))';
  if (score > 40) return 'hsl(var(--metric-temp))';
  return 'hsl(var(--metric-hr))';
}

export function AfiyahHeroCard({ score, status, components }: {
  score: number | null;
  status: AfiyahStatus | string;
  components: Record<string, number | null>;
}) {
  const arcColor = STATUS_COLORS[status as AfiyahStatus] ?? 'rgba(255,255,255,0.15)';
  const radius = 80;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * radius;
  const fillFraction = score !== null ? Math.min(score, 100) / 100 : 0;
  const dashOffset = circumference * (1 - fillFraction);

  // Dots around the ring
  const dotRadius = 62;
  const dots = COMPONENT_META.map((comp, i) => {
    const angleDeg = -90 + i * 72;
    const angleRad = (angleDeg * Math.PI) / 180;
    return {
      ...comp,
      cx: 100 + dotRadius * Math.cos(angleRad),
      cy: 100 + dotRadius * Math.sin(angleRad),
      dotColor: getDotColor(components[comp.key]),
    };
  });

  return (
    <Card className="overflow-hidden animate-fade-slide-in">
      <div className="px-5 pt-4 pb-2 border-b border-white/[0.04]">
        <p className="section-title-sm">Afiyah Balance</p>
        <p className="text-xs text-white/30 mt-0.5">Composite wellness score</p>
      </div>

      <div className="px-5 py-5 flex items-center gap-6">
        {/* Ring */}
        <div className="shrink-0" style={{ width: '180px', height: '180px' }}>
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {/* Subtle background glow */}
            <defs>
              <radialGradient id="afiyah-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={arcColor} stopOpacity={0.06} />
                <stop offset="100%" stopColor={arcColor} stopOpacity={0} />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="95" fill="url(#afiyah-glow)" />

            {/* Track */}
            <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={strokeWidth} />

            {/* Arc */}
            <circle
              cx="100" cy="100" r={radius}
              fill="none"
              stroke={arcColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 100 100)"
              style={{ transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.3s ease' }}
            />

            {/* Component dots */}
            {dots.map(dot => (
              <circle key={dot.key} cx={dot.cx} cy={dot.cy} r={3} fill={dot.dotColor} />
            ))}

            {/* Score */}
            <text
              x="100" y="92"
              textAnchor="middle" dominantBaseline="central"
              fill="rgba(255,255,255,0.92)"
              fontSize="40" fontWeight="700"
              style={{ fontFamily: 'var(--font-mono), "JetBrains Mono", monospace' }}
            >
              {score !== null ? Math.round(score) : '--'}
            </text>

            {/* Status label */}
            <text
              x="100" y="118"
              textAnchor="middle" dominantBaseline="central"
              fill={arcColor} fillOpacity="0.7"
              fontSize="10" fontWeight="600" letterSpacing="0.8"
              style={{ textTransform: 'uppercase' }}
            >
              {status}
            </text>
          </svg>
        </div>

        {/* Component breakdown */}
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          {COMPONENT_META.map(comp => {
            const value = components[comp.key];
            const barWidth = value != null ? Math.min(value, 100) : 0;
            return (
              <div key={comp.key} className="flex items-center gap-3">
                <span className="text-[11px] text-white/30 w-16 shrink-0 font-medium">{comp.label}</span>
                <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${barWidth}%`, backgroundColor: comp.color, opacity: 0.7 }}
                  />
                </div>
                <span className="text-[11px] font-mono text-white/40 w-8 text-right shrink-0">
                  {value != null ? Math.round(value) : '--'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
