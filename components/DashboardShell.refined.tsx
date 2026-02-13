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
    <div className="flex flex-col h-screen bg-background text-foreground">
      {/* Simplified Top Bar with sync functionality */}
      <TopBar
        onSyncClick={() => syncMutation.mutate()}
        isSyncing={syncMutation.isPending}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
