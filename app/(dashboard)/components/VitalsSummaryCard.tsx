'use client';

import { Card } from '@/components/ui/card';
import { Heart, Footprints, Thermometer } from 'lucide-react';

type VitalRow = {
  label: string;
  value: string;
  unit: string;
  icon: typeof Heart;
  color: string;
};

export function VitalsSummaryCard({
  restingHr,
  totalSteps,
  temperature,
  activeMinutes,
}: {
  restingHr: number | null;
  totalSteps: number | null;
  temperature: number | null;
  activeMinutes: number | null;
}) {
  const vitals: VitalRow[] = [
    {
      label: 'Resting HR',
      value: restingHr != null ? Math.round(restingHr).toString() : '--',
      unit: 'bpm',
      icon: Heart,
      color: 'hsl(var(--metric-hr))',
    },
    {
      label: 'Steps',
      value: totalSteps != null ? totalSteps.toLocaleString() : '--',
      unit: activeMinutes != null ? `${activeMinutes} active min` : '',
      icon: Footprints,
      color: 'hsl(var(--metric-steps))',
    },
    {
      label: 'Temp Shift',
      value: temperature != null ? `${temperature > 0 ? '+' : ''}${temperature.toFixed(2)}` : '--',
      unit: '°C',
      icon: Thermometer,
      color: 'hsl(var(--metric-temp))',
    },
  ];

  return (
    <Card className="overflow-hidden animate-fade-slide-in" style={{ animationDelay: '0.25s' }}>
      <div className="px-4 pt-4 pb-2 border-b border-white/[0.04]">
        <p className="section-title-sm">Vitals</p>
      </div>

      <div className="px-4 py-3 flex flex-col gap-3">
        {vitals.map(vital => (
          <div key={vital.label} className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${vital.color}10` }}
            >
              <vital.icon className="w-3.5 h-3.5" style={{ color: vital.color, opacity: 0.6 }} />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] text-white/30 uppercase tracking-wide">{vital.label}</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-mono font-semibold text-white/85 leading-tight">{vital.value}</span>
                <span className="text-[11px] text-white/30">{vital.unit}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
