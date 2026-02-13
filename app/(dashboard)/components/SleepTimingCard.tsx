'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Bed, Clock } from 'lucide-react';

interface SleepTimingCardProps {
  sleepStageItems: { label: string; value: string }[];
}

export function SleepTimingCard({ sleepStageItems }: SleepTimingCardProps) {
  // Extract sleep timing information from the sleepStageItems
  const sleepTimeItem = sleepStageItems.find(item => item.label === 'Fell Asleep');
  const wakeTimeItem = sleepStageItems.find(item => item.label === 'Woke Up');

  return (
    <Card>
      <div className="p-4 border-b border-white/10">
        <h3 className="font-semibold text-white">Sleep Timing</h3>
        <p className="text-sm text-foreground/60">When you fell asleep and woke up</p>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bed className="h-5 w-5 text-indigo-400" />
            <span className="text-sm font-medium text-foreground/80">Fell Asleep</span>
          </div>
          <span className="font-mono text-lg font-semibold text-foreground">
            {sleepTimeItem?.value || '--:--'}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-emerald-400" />
            <span className="text-sm font-medium text-foreground/80">Woke Up</span>
          </div>
          <span className="font-mono text-lg font-semibold text-foreground">
            {wakeTimeItem?.value || '--:--'}
          </span>
        </div>
      </div>
    </Card>
  );
}