'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'min-h-[120px] w-full rounded-[12px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-4 py-3 text-[14px] text-foreground outline-none transition focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-primary/40',
      className,
    )}
    {...props}
  />
));

Textarea.displayName = 'Textarea';

export { Textarea };
