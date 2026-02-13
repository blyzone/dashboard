'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function StaggeredSkeleton({
  className,
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0.3 }}
      animate={shouldReduceMotion ? undefined : { opacity: [0.3, 0.6, 0.3] }}
      transition={
        shouldReduceMotion
          ? undefined
          : { duration: 1.8, delay: delay * 0.1, repeat: Infinity, ease: 'easeInOut' }
      }
    >
      <Skeleton className={className} />
    </motion.div>
  );
}

/** Faint sine-wave SVG for chart skeleton placeholder */
function SineWavePlaceholder() {
  return (
    <svg
      viewBox="0 0 400 100"
      className="w-full h-full opacity-[0.06]"
      preserveAspectRatio="none"
    >
      <path
        d="M0 60 C50 30, 100 80, 150 50 C200 20, 250 70, 300 40 C350 10, 400 60, 400 50 L400 100 L0 100 Z"
        fill="currentColor"
        opacity="0.3"
      />
    </svg>
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="metric-card p-6 flex flex-col h-full relative overflow-hidden">
      <div className="flex items-center justify-between mb-2">
        <StaggeredSkeleton className="h-3 w-28" delay={0} />
        <StaggeredSkeleton className="h-2.5 w-2.5 rounded-full" delay={1} />
      </div>
      <div className="flex items-baseline gap-2">
        <StaggeredSkeleton className="h-10 w-28" delay={2} />
        <StaggeredSkeleton className="h-4 w-12" delay={3} />
      </div>
      <div className="mt-auto pt-4 flex items-center justify-between">
        <StaggeredSkeleton className="h-3.5 w-28" delay={4} />
        <StaggeredSkeleton className="h-6 w-14" delay={5} />
      </div>
      {/* Sparkline shimmer placeholder */}
      <div className="absolute inset-x-0 bottom-0 h-12 opacity-[0.08] pointer-events-none">
        <StaggeredSkeleton className="h-full w-full rounded-none" delay={6} />
      </div>
    </div>
  );
}

export function ChartSkeleton({ title }: { title: string }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[hsl(var(--border))]">
        <p className="section-title-sm">{title}</p>
        <StaggeredSkeleton className="h-4 w-20" delay={0} />
      </div>
      <div className="relative flex-1 min-h-0 px-5 py-4">
        <div className="relative h-full w-full min-h-[160px]">
          <Skeleton className="absolute inset-0" />
          <div className="absolute inset-0 flex items-center justify-center">
            <SineWavePlaceholder />
          </div>
        </div>
      </div>
    </Card>
  );
}