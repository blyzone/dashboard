'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TopBar } from '@/components/TopBar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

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

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-900 to-slate-950 text-slate-100">
      {/* Simplified Top Bar with sync functionality */}
      <TopBar
        onSyncClick={() => syncMutation.mutate()}
        isSyncing={syncMutation.isPending}
      />

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <div className="mx-auto flex h-full min-h-0 max-w-7xl flex-col px-4 py-3 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
