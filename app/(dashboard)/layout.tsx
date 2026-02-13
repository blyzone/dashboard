'use client';

import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/DashboardShell';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell>
      <div className="flex min-h-0 h-full flex-col bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="mx-auto flex w-full h-full min-h-0 flex-col">
          {children}
        </div>
      </div>
    </DashboardShell>
  );
}
