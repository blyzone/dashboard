'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, LayoutDashboard, Moon, TrendingUp, Zap, Pill } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/sleep', label: 'Sleep', icon: Moon },
  { href: '/neuropathy', label: 'Neuropathy', icon: Zap },
  { href: '/treatments', label: 'Treatments', icon: Pill },
  { href: '/trends', label: 'Trends', icon: TrendingUp },
];

type DashboardNavProps = {
  className?: string;
  orientation?: 'horizontal' | 'vertical';
  showLabels?: boolean;
  variant?: 'panel' | 'inline';
};

export function DashboardNav({
  className,
  orientation = 'horizontal',
  showLabels = false,
  variant = 'panel',
}: DashboardNavProps) {
  const pathname = usePathname();
  const isVertical = orientation === 'vertical';
  const shouldShowLabels = showLabels || isVertical;

  return (
    <nav
      className={cn(
        'flex gap-1',
        isVertical && 'flex-col',
        variant === 'panel' && 'rounded-2xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-md border border-gray-200/60 dark:border-slate-700/60 p-2 shadow-sm',
        variant === 'inline' && 'bg-transparent',
        className
      )}
      aria-label="Dashboard navigation"
    >
      {navItems.map((item) => {
        const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              buttonVariants({
                variant: isActive ? 'secondary' : 'ghost',
                size: shouldShowLabels ? 'default' : 'icon',
              }),
              'justify-start gap-3 font-medium transition-all duration-300 rounded-xl',
              'hover:bg-white/60 dark:hover:bg-slate-700/60 hover:text-accent-foreground',
              'hover:shadow-sm hover:scale-[1.02]',
              isActive && 'shadow-md bg-white/80 dark:bg-slate-700/80 text-primary',
              !shouldShowLabels && 'lg:w-auto lg:justify-start lg:px-3 lg:gap-3',
              'backdrop-blur-sm'
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <item.icon className="h-4.5 w-4.5 shrink-0 transition-transform duration-300 group-hover:scale-110" />
            {shouldShowLabels && <span className="transition-opacity duration-300">{item.label}</span>}
            {!shouldShowLabels && <span className="hidden lg:inline transition-opacity duration-300">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
