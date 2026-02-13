// components/dashboard/AnnotatedMetric.tsx
import { cn } from '@/lib/utils';
import type { MetricStatus } from '@/types/metrics';

interface AnnotatedMetricProps {
  label: string;
  value: string | number;
  unit?: string;
  detail?: string;
  status?: MetricStatus;
  alignment?: 'left' | 'right';
}

export function AnnotatedMetric({ label, value, unit, detail, status, alignment = 'left' }: AnnotatedMetricProps) {
  return (
    <div className={cn(
      "group relative py-3 transition-all duration-500",
      alignment === 'left' ? "pl-5 border-l border-foreground/15 hover:pl-8" : "pr-5 border-r border-foreground/15 hover:pr-8 text-right"
    )}>
      {/* The Technical Corner Bracket */}
      <div className={cn(
        "absolute top-0 h-[1px] w-4 bg-foreground/20 group-hover:w-10 transition-all duration-500",
        alignment === 'left' ? "left-0" : "right-0"
      )} />

      <div className="flex flex-col gap-0.5">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-foreground/40">
          {label}
        </p>
        <div className={cn("flex items-baseline gap-1.5", alignment === 'right' && "justify-end")}>
          <span className="text-4xl font-light tracking-tight text-foreground/90">{value}</span>
          {unit && <span className="text-xs font-medium text-foreground/30 uppercase tracking-widest">{unit}</span>}
        </div>
        {detail && <p className="text-xs leading-tight text-foreground/30 italic">{detail}</p>}
      </div>
      
      {/* Subtle Afiyah Glow on Hover */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03),transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}
