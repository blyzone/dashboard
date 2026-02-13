'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-11 w-full rounded-[12px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-4 text-[14px] text-foreground outline-none transition focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-primary/40',
      className,
    )}
    {...props}
  />
));

Input.displayName = 'Input';

export { Input };
