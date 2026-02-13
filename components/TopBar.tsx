'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  LayoutDashboard,
  Moon,
  TrendingUp,
  Zap,
  Pill,
  Battery,
  Menu,
  X,
  RefreshCw
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { fetchDevices } from '@/lib/health-data';

// Define navigation items
const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/sleep', label: 'Sleep', icon: Moon },
  { href: '/neuropathy', label: 'SFN', icon: Zap },
  { href: '/treatments', label: 'Treatment', icon: Pill },
  { href: '/trends', label: 'Trends', icon: TrendingUp },
];

type TopBarProps = {
  className?: string;
  onSyncClick?: () => void;
  isSyncing?: boolean;
};

export function TopBar({ className, onSyncClick, isSyncing }: TopBarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const devicesQuery = useQuery({
    queryKey: ['devices'],
    queryFn: fetchDevices,
    refetchInterval: 60_000,
  });

  const charge6 = devicesQuery.data?.charge6 ?? null;
  const batteryLabel = charge6?.batteryLevel != null ? `${charge6.batteryLevel}%` : charge6?.battery ?? '--';

  // Close mobile menu when route changes
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b border-white/10 bg-slate-950/78 backdrop-blur-xl supports-[backdrop-filter]:bg-slate-950/62 transition-colors duration-300',
        className
      )}
    >
      <div className="grid h-[4.75rem] w-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left section - Brand */}
        <div className="justify-self-start">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900/55 backdrop-blur-sm">
              <svg viewBox="0 0 20 20" className="h-5 w-5 text-slate-200">
                <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.82" />
                <path d="M10 3 L16 10 L10 17 L4 10 Z" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.92" />
              </svg>
            </div>

            <div className="flex flex-col items-start justify-center">
              <h1 className="text-2xl font-medium leading-tight tracking-tight text-white">AVIYA</h1>
              <div className="mt-0.5 text-xs leading-tight text-slate-300/76">
                <span className="relative left-[2px] block text-right font-arabic text-slate-300/76" dir="rtl">
                  لا يكلف الله نفسا إلا وسعها
                </span>
                <span className="font-light tracking-[0.01em]">
                  Allah does not burden a soul beyond its capacity
                  <span className="ml-1 text-slate-400/72">(Al-Baqarah 2:286)</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center section - Desktop Navigation */}
        <div className="hidden lg:flex items-center justify-center">
          <nav
            className="relative inline-flex items-center gap-1.5 overflow-hidden rounded-2xl border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(15,23,42,0.78),rgba(2,6,23,0.9))] p-1.5 shadow-[0_14px_34px_-22px_rgba(34,211,238,0.9)] backdrop-blur-xl"
            aria-label="Main navigation"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-20%,rgba(56,189,248,0.2),rgba(15,23,42,0))]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-200/40 to-transparent"
            />
            {navItems.map((item) => {
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group relative z-10 flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium tracking-[0.01em] transition-[transform,background-color,color,box-shadow] duration-200 ease-out will-change-transform hover:-translate-y-[1px]',
                    'focus:outline-none focus:ring-2 focus:ring-cyan-100/25',
                    isActive
                      ? 'bg-cyan-300/16 text-cyan-50 ring-1 ring-cyan-200/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_18px_-14px_rgba(34,211,238,1)]'
                      : 'text-slate-300/85 hover:bg-white/[0.08] hover:text-slate-50'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <item.icon
                    className={cn(
                      'h-4 w-4 transition-colors duration-200',
                      isActive ? 'text-cyan-100 drop-shadow-[0_0_8px_rgba(165,243,252,0.55)]' : 'text-slate-400/90 group-hover:text-slate-200'
                    )}
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-[2px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-cyan-100 shadow-[0_0_10px_rgba(103,232,249,0.95)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right section - Battery, sync button, and mobile menu */}
        <div className="flex items-center gap-3 justify-self-end">
          {/* Battery indicator - visible on medium screens and up */}
          <div className="hidden md:flex items-center">
            <div className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-900/55 px-3 text-slate-300 backdrop-blur-sm">
              <Battery className="h-4 w-4 text-slate-400/90" />
              <span className="text-xs font-medium tracking-[0.01em] text-slate-200/90">{batteryLabel}</span>
            </div>
          </div>

          {/* Sync button - visible on medium screens and up */}
          <div className="hidden md:flex items-center">
            {onSyncClick && (
              <button
                onClick={onSyncClick}
                disabled={isSyncing}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-slate-900/55 text-slate-300 backdrop-blur-sm transition-colors duration-200 hover:bg-slate-800/70 hover:text-white"
                aria-label="Sync data"
              >
                <RefreshCw className={isSyncing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="h-10 w-10 rounded-lg border border-white/10 bg-slate-900/45 text-slate-300 transition-colors duration-200 hover:bg-slate-800/70 hover:text-white lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5 transition-transform duration-200" />
            ) : (
              <Menu className="h-5 w-5 transition-transform duration-200" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-cyan-300/15 bg-[linear-gradient(180deg,rgba(2,6,23,0.95),rgba(2,6,23,0.88))] backdrop-blur-xl lg:hidden">
          <div className="w-full px-4 py-3 sm:px-6">
            <nav
              className="flex flex-col gap-1.5"
              aria-label="Mobile navigation"
            >
              {navItems.map((item) => {
                const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                  className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-200',
                      'text-slate-300/80 hover:text-white',
                      'hover:bg-white/[0.06]',
                      isActive
                        ? 'bg-cyan-300/16 text-cyan-50 ring-1 ring-cyan-200/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'bg-transparent'
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <item.icon
                      className={cn(
                        'h-4.5 w-4.5 transition-colors duration-200',
                        isActive ? 'text-cyan-100' : 'text-slate-400'
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-cyan-300/15 pb-2 pt-2 space-y-2">
              <div className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-slate-900/65 px-4 text-slate-300 backdrop-blur-sm">
                <Battery className="h-4 w-4 text-slate-400/90" />
                <span className="text-sm font-medium tracking-[0.01em] text-slate-200/90">Charge 6 {batteryLabel}</span>
              </div>

              {/* Mobile sync button */}
              {onSyncClick && (
                <button
                  onClick={onSyncClick}
                  disabled={isSyncing}
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-cyan-300/20 bg-slate-900/65 px-4 text-slate-300 backdrop-blur-sm transition-colors duration-200 hover:bg-slate-800/70 hover:text-white"
                >
                  <RefreshCw className={isSyncing ? 'h-4 w-4 animate-spin mr-2' : 'h-4 w-4 mr-2'} />
                  {isSyncing ? 'Syncing...' : 'Sync Data'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
