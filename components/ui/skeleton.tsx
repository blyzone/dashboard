'use client';

import { cn } from '@/lib/utils';

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[12px] bg-[linear-gradient(90deg,rgba(255,255,255,0.02),rgba(255,255,255,0.06),rgba(255,255,255,0.02))] bg-[length:200%_100%] animate-[shimmer_2s_linear_infinite] motion-reduce:animate-none',
        className,
      )}
    />
  );
}

export { Skeleton };
