'use client';

import { Card } from '@/components/ui/card';
import { EmptyState } from './EmptyState';
import { AlertTriangle } from 'lucide-react';
import type { NeuropathyDailySummary } from '@/lib/types';

function painHeatColor(intensity: number): string {
  // 0 = cool grey, 10 = hot orange-red
  const t = Math.min(intensity / 10, 1);
  const hue = 40 - t * 12;       // 40 → 28
  const sat = 80 - t * 10;        // 80% → 70%
  const light = 90 - t * 40;      // 90% → 50%
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

type Symptom = { label: string; value: number | null };

export function NeuropathyOverviewCard({ daily }: { daily: NeuropathyDailySummary | null }) {
  if (!daily) {
    return (
      <Card className="overflow-hidden animate-fade-slide-in" style={{ animationDelay: '0.1s' }}>
        <div className="px-4 pt-4 pb-2 border-b border-white/[0.04]">
          <p className="section-title-sm">Neuropathy</p>
        </div>
        <div className="px-4 py-4">
          <EmptyState
            title="No check-in today"
            description="Neuropathy data will appear after your daily report."
            compact
          />
        </div>
      </Card>
    );
  }

  const symptoms: Symptom[] = [
    { label: 'Burning', value: daily.burning },
    { label: 'Tingling', value: daily.tingling },
    { label: 'Numbness', value: daily.numbness },
    { label: 'Fatigue', value: daily.fatigue },
  ];

  const overallPain = daily.overall_pain;
  const painColor = overallPain != null ? painHeatColor(overallPain) : 'rgba(255,255,255,0.2)';

  return (
    <Card className="overflow-hidden animate-fade-slide-in" style={{ animationDelay: '0.1s' }}>
      <div className="px-4 pt-4 pb-2 border-b border-white/[0.04] flex items-center justify-between">
        <p className="section-title-sm">Neuropathy</p>
        {daily.trigger && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-white/30 flex items-center gap-1">
            <AlertTriangle className="w-2.5 h-2.5" />
            {daily.trigger}
          </span>
        )}
      </div>

      <div className="px-4 py-4 flex items-start gap-5">
        {/* Overall pain score */}
        <div className="text-center shrink-0">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center border"
            style={{
              borderColor: `${painColor}30`,
              background: `${painColor}08`,
            }}
          >
            <span
              className="font-mono text-2xl font-bold"
              style={{ color: painColor }}
            >
              {overallPain != null ? Math.round(overallPain) : '--'}
            </span>
          </div>
          <span className="text-[10px] text-white/25 mt-1 block">/10 pain</span>
        </div>

        {/* Symptom pills */}
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-2 gap-2">
            {symptoms.map(s => {
              const opacity = s.value != null ? Math.max(0.15, s.value / 10) : 0.08;
              return (
                <div
                  key={s.label}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
                  style={{ background: `rgba(251,146,60,${opacity * 0.15})`, border: `1px solid rgba(251,146,60,${opacity * 0.3})` }}
                >
                  <span className="text-[11px] text-white/35">{s.label}</span>
                  <span className="text-xs font-mono font-medium text-white/55">
                    {s.value != null ? s.value.toFixed(1) : '--'}
                  </span>
                </div>
              );
            })}
          </div>
          {daily.region_count != null && daily.region_count > 0 && (
            <p className="text-[10px] text-white/25 mt-2">
              {daily.region_count} body region{daily.region_count > 1 ? 's' : ''} affected
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
