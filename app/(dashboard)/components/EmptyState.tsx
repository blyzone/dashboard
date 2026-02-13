'use client';

import type { LucideIcon } from 'lucide-react';
import { Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type EmptyStateAction = {
  label: string;
  href?: string;
  onClick?: () => void;
};

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
  accentColor?: string;
  action?: EmptyStateAction;
  compact?: boolean;
};

export function EmptyState({
  title,
  description,
  icon: Icon = Info,
  accentColor,
  action,
  compact = false,
}: EmptyStateProps) {
  const colorStyle = accentColor
    ? { color: `hsl(var(${accentColor}))` }
    : undefined;
  const bgStyle = accentColor
    ? { backgroundColor: `hsl(var(${accentColor}) / 0.08)`, borderColor: `hsl(var(${accentColor}) / 0.15)` }
    : undefined;
  const glowStyle = accentColor
    ? { boxShadow: `0 0 20px -8px hsl(var(${accentColor}) / 0.3)` }
    : undefined;

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-4 py-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))]"
          style={bgStyle}
        >
          <Icon className="h-4 w-4 text-foreground/70" style={colorStyle} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground/90 truncate">{title}</p>
          <p className="text-xs text-foreground/60 truncate">{description}</p>
        </div>
        {action && (
          action.href ? (
            <a
              href={action.href}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-foreground/80 border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:bg-[hsl(var(--accent))] transition-colors"
            >
              {action.label}
            </a>
          ) : (
            <button
              onClick={action.onClick}
              className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-foreground/80 border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:bg-[hsl(var(--accent))] transition-colors"
            >
              {action.label}
            </button>
          )
        )}
      </div>
    );
  }

  return (
    <Card className="relative h-full overflow-hidden">
      <CardContent className="relative flex flex-col items-center justify-center gap-3 py-5 text-center">
        <div className="relative mb-1">
          <div
            className="absolute inset-0 rounded-full blur-xl"
            style={accentColor
              ? { backgroundColor: `hsl(var(${accentColor}) / 0.06)` }
              : { backgroundColor: 'rgba(255,255,255,0.03)' }
            }
          />
          <div
            className={cn(
              "relative flex h-12 w-12 items-center justify-center rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))]",
              accentColor && "motion-safe:animate-[pulse-glow_3s_ease-in-out_infinite]"
            )}
            style={{ ...bgStyle, ...glowStyle }}
          >
            <Icon className="h-5 w-5 text-foreground/70" style={colorStyle} />
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">{title}</p>
          <p className="max-w-[260px] text-sm leading-relaxed text-foreground/70">
            {description}
          </p>
        </div>
        {action && (
          action.href ? (
            <a
              href={action.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-1.5 text-xs font-medium text-foreground/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:bg-[hsl(var(--accent))] transition-colors"
              style={accentColor ? { borderColor: `hsl(var(${accentColor}) / 0.2)` } : undefined}
            >
              {action.label}
            </a>
          ) : (
            <button
              onClick={action.onClick}
              className="mt-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-1.5 text-xs font-medium text-foreground/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:bg-[hsl(var(--accent))] transition-colors"
              style={accentColor ? { borderColor: `hsl(var(${accentColor}) / 0.2)` } : undefined}
            >
              {action.label}
            </button>
          )
        )}
      </CardContent>
    </Card>
  );
}
