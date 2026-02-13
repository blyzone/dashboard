'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { AfiyahBalance } from '@/lib/health-calculations';

interface DailyReadinessProps {
  balance: AfiyahBalance;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Optimal':
      return 'hsl(var(--metric-readiness-high))';
    case 'Good':
      return 'hsl(var(--metric-readiness-medium))';
    case 'Pay Attention':
      return 'hsl(var(--metric-readiness-low))';
    default:
      return 'hsl(var(--foreground) / 0.5)';
  }
};

export function DailyReadiness({ balance }: DailyReadinessProps) {
  const { score, status, contributingFactors } = balance;
  const color = getStatusColor(status);

  return (
    <div className="relative flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4 shadow-lg">
      <div className="flex items-center gap-3">
        <motion.div
          initial={{ strokeDashoffset: 1 }}
          animate={{ strokeDashoffset: 1 - score / 100 }}
          transition={{ duration: 1, ease: 'easeInOut' }}
          className="relative h-16 w-16"
        >
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 transform">
            <circle cx="50" cy="50" r="45" fill="transparent" stroke="hsl(var(--border))" strokeWidth="4" />
            <motion.circle
              cx="50"
              cy="50"
              r="45"
              fill="transparent"
              stroke={color}
              strokeWidth="4"
              strokeDasharray="282.7"
              strokeDashoffset={282.7 * (1 - score / 100)}
              strokeLinecap="round"
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-white">{Math.round(score)}</span>
          </div>
        </motion.div>
        <div>
          <h2 className="text-lg font-bold" style={{ color }}>
            {status}
          </h2>
          <p className="text-xs text-foreground/60">Daily readiness</p>
        </div>
      </div>
      <div className="hidden md:block">
        <ul className="space-y-0.5 text-xs text-foreground/80 max-w-[200px]">
          {contributingFactors.slice(0, 3).map((factor, index) => (
            <li key={index} className="flex items-center justify-between">
              <span className="truncate">{factor.label}</span>
              <span className={cn('ml-2 font-semibold', factor.isPositive ? 'text-green-400' : 'text-red-400')}>
                {factor.effect}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
