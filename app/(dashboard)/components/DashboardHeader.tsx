'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type DashboardHeaderProps = {
  title: string;
  subtitle?: string;
  context?: string;
  icon?: React.ReactNode;
  datePicker?: React.ReactNode;
  syncStatus?: React.ReactNode;
  menuButton?: React.ReactNode;
  className?: string;
};

export function DashboardHeader({
  title,
  subtitle,
  context,
  icon,
  datePicker,
  syncStatus,
  menuButton,
  className,
}: DashboardHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-2 py-2 border-b border-white/5 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      {/* Brand Block */}
      <div className="flex items-center gap-3 min-w-0">
        {icon} {/* Shield Icon */}
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2">
            <h1 className="text-[28px] font-bold tracking-[-0.03em] leading-[1.1] sm:text-[34px] bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {title}
            </h1>
          </div>
          {context && (
            <span className="inline-flex items-center rounded-full bg-[hsl(var(--primary)_/_0.12)] px-3 py-1.5 text-xs font-medium tracking-[0.04em] text-[hsl(var(--primary))] ring-1 ring-[hsl(var(--primary)_/_0.2)]">
              {context}
            </span>
          )}
          {subtitle && (
            <p className="mt-1 max-w-3xl text-sm font-normal leading-tight text-foreground/30">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Control Block */}
      {(datePicker || syncStatus || menuButton) && (
        <div className="flex shrink-0 items-center gap-3 [&_button]:rounded-md [&_button]:transition [&_button]:duration-150 [&_button]:ease-out [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-foreground/20 [&_button]:focus-visible:ring-offset-2 [&_button]:focus-visible:ring-offset-background [&_a]:rounded-md [&_a]:transition [&_a]:duration-150 [&_a]:ease-out">
          {datePicker && (
            <div className="border border-white/10 bg-white/5 rounded-md p-2 backdrop-blur-md">
              {datePicker}
            </div>
          )}
          {syncStatus}
          {menuButton}
        </div>
      )}
    </header>
  );
}
