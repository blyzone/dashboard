'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { Bed, Clock, Moon, Sun, Eye, Zap, Cloud, Coffee } from 'lucide-react';
import { normalizeSleepDurationToMs } from '@/lib/health-calculations';
import type { SleepSession, SleepStageSummary } from '@/lib/types';

type DetailedSleepMetricsProps = {
  sleepSession: SleepSession | null;
  sleepSummary: SleepStageSummary[];
};

export function DetailedSleepMetrics({ sleepSession, sleepSummary }: DetailedSleepMetricsProps) {
  // Calculate sleep metrics
  const startTime = sleepSession?.time ? new Date(sleepSession.time) : null;
  const endTime =
    startTime && Number.isFinite(sleepSession?.duration)
      ? new Date(startTime.getTime() + normalizeSleepDurationToMs(sleepSession?.duration))
      : null;
  const bedtime = startTime ? format(startTime, 'HH:mm') : '--:--';
  const wakeupTime = endTime ? format(endTime, 'HH:mm') : '--:--';
  const totalSleepMinutes = sleepSession?.minutes_Asleep || 0;
  const totalSleepHours = totalSleepMinutes ? Math.floor(totalSleepMinutes / 60) : 0;
  const totalSleepRemainder = totalSleepMinutes ? totalSleepMinutes % 60 : 0;
  
  // Extract stage summaries
  const deepSleep = sleepSummary.find(stage => stage.stage === 'deep')?.total_minutes ?? 0;
  const remSleep = sleepSummary.find(stage => stage.stage === 'rem')?.total_minutes ?? 0;
  const lightSleep = sleepSummary.find(stage => stage.stage === 'light')?.total_minutes ?? 0;
  const awakeTime = sleepSession?.minutes_Awake ?? 0;
  
  const sleepMetrics = [
    {
      title: 'Bedtime',
      value: bedtime,
      icon: Bed,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'Wake Up',
      value: wakeupTime,
      icon: Sun,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'Total Sleep',
      value: `${totalSleepHours}h ${totalSleepRemainder}m`,
      icon: Clock,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'Deep Sleep',
      value: `${Math.floor(deepSleep / 60)}h ${deepSleep % 60}m`,
      icon: Moon,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'REM Sleep',
      value: `${Math.floor(remSleep / 60)}h ${remSleep % 60}m`,
      icon: Eye,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'Light Sleep',
      value: `${Math.floor(lightSleep / 60)}h ${lightSleep % 60}m`,
      icon: Cloud,
      color: 'text-[hsl(var(--sleep))]',
    },
    {
      title: 'Awake Time',
      value: `${Math.floor(awakeTime / 60)}h ${awakeTime % 60}m`,
      icon: Coffee,
      color: 'text-[hsl(var(--sleep))]',
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="section-title-sm flex items-center gap-2">
          <Zap className="w-5 h-5 text-[hsl(var(--sleep))]" />
          <span>Sleep Architecture</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {sleepMetrics.map((metric, index) => {
            let IconComponent;
            switch(metric.title) {
              case 'Bedtime':
                IconComponent = Bed;
                break;
              case 'Wake Up':
                IconComponent = Sun;
                break;
              case 'Total Sleep':
                IconComponent = Clock;
                break;
              case 'Deep Sleep':
                IconComponent = Moon;
                break;
              case 'REM Sleep':
                IconComponent = Eye;
                break;
              case 'Light Sleep':
                IconComponent = Cloud;
                break;
              case 'Awake Time':
                IconComponent = Coffee;
                break;
              default:
                IconComponent = null;
            }

            return (
              <div
                key={index}
                className="flex flex-col items-center justify-center p-4 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))]"
              >
                {IconComponent ? <IconComponent className={`w-5 h-5 mb-1 ${metric.color}`} /> :
                 <div className={`w-5 h-5 mb-1 rounded-full ${metric.color.replace('text-', 'bg-')}`}></div>}
                <span className="text-[11px] text-foreground/60 text-center">{metric.title}</span>
                <span className="text-[13px] font-semibold text-foreground">{metric.value}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
