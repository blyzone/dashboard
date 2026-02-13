'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type ViewMode = 'day' | 'week';

type TabButtonProps<T> = {
  value: T;
  label: string;
  isActive: boolean;
  onClick: (value: T) => void;
};

function TabButton<T extends string>({ value, label, isActive, onClick }: TabButtonProps<T>) {
  return (
    <button
      onClick={() => onClick(value)}
      className={cn(
        'relative flex h-8 items-center rounded-full px-4 text-[14px] font-medium transition-colors z-10 active:scale-[0.98]',
        isActive ? 'text-foreground' : 'text-foreground/60 hover:text-foreground'
      )}
    >
      {isActive && (
        <motion.div
          layoutId={`tab-bg-${label.split(' ')[0].toLowerCase()}`}
          className="absolute inset-0 rounded-full bg-[hsl(var(--muted))] ring-1 ring-[hsl(var(--border))] z-[-1]"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
        />
      )}
      {label}
    </button>
  );
}

export function ViewToggle({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2">
      <TabButton
        value="day"
        label="Day view"
        isActive={mode === 'day'}
        onClick={onChange}
      />
      <TabButton
        value="week"
        label="Week view"
        isActive={mode === 'week'}
        onClick={onChange}
      />
    </div>
  );
}
