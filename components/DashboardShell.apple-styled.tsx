'use client';

import * as React from 'react';
import { Cloud, Battery, RefreshCw, Menu, X } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import { DashboardNav } from '@/components/DashboardNav';
import { fetchDevices, fetchSyncStatus } from '@/lib/health-data';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

import { Badge } from '@/components/ui/badge';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [syncLabel, setSyncLabel] = React.useState('Not synced yet');
  const [hasSync, setHasSync] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  const devicesQuery = useQuery({
    queryKey: ['devices'],
    queryFn: fetchDevices,
    refetchInterval: 60_000,
  });

  const syncStatusQuery = useQuery({
    queryKey: ['sync-status'],
    queryFn: fetchSyncStatus,
    refetchInterval: 30_000,
  });

  const charge6 = devicesQuery.data?.charge6 ?? null;
  const mobileTrack = devicesQuery.data?.mobileTrack ?? null;
  const batteryLabel = charge6?.batteryLevel != null ? `${charge6.batteryLevel}%` : charge6?.battery ?? '--';

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/sync/manual', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Sync request failed');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  const syncDisplayLabel = syncMutation.isPending ? 'Syncing…' : syncLabel;

  React.useEffect(() => {
    function update() {
      const syncEventTimeString = syncStatusQuery.data?.sync?.lastSyncTime ?? null;
      let syncEventTime = null;

      if (syncEventTimeString) {
        syncEventTime = new Date(syncEventTimeString);
        // Check if the date is valid before calling getTime()
        if (syncEventTime && !isNaN(syncEventTime.getTime())) {
          setHasSync(true);
          setSyncLabel(`Synced ${formatDistanceToNow(syncEventTime, { addSuffix: true })}`);
          return;
        }
      }

      const mobileTrackSyncTimeString = mobileTrack?.lastSyncTime ?? null;
      let mobileTrackSyncTime = null;

      if (mobileTrackSyncTimeString) {
        mobileTrackSyncTime = new Date(mobileTrackSyncTimeString);
        // Check if the date is valid before calling getTime()
        if (mobileTrackSyncTime && !isNaN(mobileTrackSyncTime.getTime())) {
          setHasSync(true);
          setSyncLabel(`Synced ${formatDistanceToNow(mobileTrackSyncTime, { addSuffix: true })}`);
          return;
        }
      }

      setHasSync(false);
      setSyncLabel('Not synced yet');
    }
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, [syncStatusQuery.data?.sync?.lastSyncTime, mobileTrack?.lastSyncTime]);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen bg-background text-foreground">
        {/* Header with Apple-like design */}
        <header className="sticky top-0 z-[100] bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-gray-200/60 dark:border-slate-800/60 supports-[backdrop-filter]:bg-white/60 supports-[backdrop-filter]:dark:bg-slate-900/60 transition-all duration-300">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-8">
              {/* Brand with Apple-like styling */}
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-300/50 dark:border-slate-700/50 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-slate-800/80 dark:to-slate-900/80 shadow-sm">
                  <svg 
                    viewBox="0 0 20 20" 
                    className="w-5 h-5 text-primary transition-transform duration-300 hover:scale-110"
                  >
                    <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.8" />
                    <path d="M10 3 L16 10 L10 17 L4 10 Z" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.9" />
                  </svg>
                </div>
                <span className="text-xl font-semibold tracking-tight text-foreground transition-opacity duration-300 hover:opacity-90">
                  Afiyah
                </span>
              </div>

              {/* Desktop Nav */}
              <div className="hidden md:flex">
                <DashboardNav orientation="horizontal" variant="inline" />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Device & Sync Status with Apple-like styling */}
              <div className="hidden lg:flex items-center gap-3">
                {charge6 && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200/70 dark:border-slate-800/70 bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-800/80 transition-all duration-300 shadow-sm backdrop-blur-sm">
                        <Battery className="h-4 w-4 text-muted-foreground transition-colors duration-300" />
                        <span className="font-medium text-foreground">{batteryLabel}</span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Charge 6 battery</p>
                    </TooltipContent>
                  </Tooltip>
                )}

                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200/70 dark:border-slate-800/70 bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-800/80 transition-all duration-300 shadow-sm backdrop-blur-sm">
                      <Cloud className="h-4 w-4 text-muted-foreground transition-colors duration-300" />
                      <span className="text-muted-foreground">{syncDisplayLabel}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Last sync: {syncDisplayLabel}</p>
                  </TooltipContent>
                </Tooltip>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => syncMutation.mutate()}
                  disabled={syncMutation.isPending}
                  className="h-8 w-8 p-0 rounded-xl transition-all duration-300 hover:shadow-md"
                >
                  <RefreshCw className={syncMutation.isPending ? 'h-4 w-4 animate-spin' : 'h-4 w-4 transition-transform duration-300 hover:rotate-180'} />
                </Button>
              </div>

              {/* Mobile menu */}
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden rounded-xl transition-all duration-300 hover:shadow-md"
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
              >
                {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          {/* Mobile Nav */}
          {mobileNavOpen && (
            <div className="relative z-[99] border-t border-gray-200/60 dark:border-slate-800/60 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl shadow-lg">
              <div className="px-4 py-3">
                <DashboardNav orientation="horizontal" variant="inline" showLabels />
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}
