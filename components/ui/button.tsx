'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-[12px] text-[14px] font-medium tracking-tight transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ring-offset-[hsl(var(--background))] active:scale-[0.98]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary/40',
        secondary: 'bg-[hsl(var(--muted))] text-foreground ring-1 ring-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]/80 focus:ring-primary/30',
        ghost: 'bg-transparent text-foreground/70 hover:text-foreground hover:bg-[hsl(var(--muted))]/50 focus:ring-primary/30',
        outline: 'bg-transparent text-foreground ring-1 ring-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]/50 focus:ring-primary/30',
        danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 focus:ring-destructive/40',
      },
      size: {
        default: 'h-10 px-5',
        sm: 'h-9 px-4 text-sm',
        lg: 'h-11 px-6 text-[15px]',
        icon: 'h-10 w-10 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';

export { Button, buttonVariants };
