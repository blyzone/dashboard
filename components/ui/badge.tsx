'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium tracking-[0.04em] ring-1 ring-transparent',
  {
    variants: {
      variant: {
        default: 'bg-foreground/5 text-foreground/70 ring-foreground/10',
        success: 'bg-[hsl(var(--recovery))]/10 text-[hsl(var(--recovery))] ring-[hsl(var(--recovery))]/20',
        warning: 'bg-[hsl(var(--strain))]/10 text-[hsl(var(--strain))] ring-[hsl(var(--strain))]/20',
        danger: 'bg-[hsl(var(--strain))]/10 text-[hsl(var(--strain))] ring-[hsl(var(--strain))]/20',
        muted: 'bg-[hsl(var(--muted))] text-foreground/60 ring-[hsl(var(--border))]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
