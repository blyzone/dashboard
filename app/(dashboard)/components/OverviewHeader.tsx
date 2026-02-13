'use client';

import { Calendar, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OverviewHeaderProps {
  title: string;
  subtitle: string;
  actions?: { label: string; value: string }[];
}

export function OverviewHeader({ title, subtitle, actions }: OverviewHeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 tracking-tight">{title}</h1>
        <p className="text-sm text-slate-400 mt-1">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {actions && (
          <div className="relative">
            <select
              className="appearance-none bg-card border border-border rounded-lg py-2 pl-3 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors bg-gradient-to-br from-slate-900/50 to-slate-800/50 backdrop-blur-sm border-slate-700/50 text-slate-200"
              defaultValue={actions[0]?.value}
            >
              {actions.map((action) => (
                <option key={action.value} value={action.value}>
                  {action.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-foreground/60">
              <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        )}

        <button className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-700/50 bg-gradient-to-br from-slate-900/50 to-slate-800/50 backdrop-blur-sm text-slate-200 hover:from-slate-800/60 hover:to-slate-700/60 transition-all">
          <Download className="w-4 h-4 inline mr-2" />
          Export Data
        </button>
      </div>
    </header>
  );
}