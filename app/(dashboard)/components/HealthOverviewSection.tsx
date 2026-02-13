'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { TrendPoint } from '@/lib/types';
import {
  HeartPulse,
  Activity,
  Bed,
  Thermometer,
  Flame,
  Footprints,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronRight,
  Zap,
  Droplets
} from 'lucide-react';
import type { AfiyahBalance } from '@/lib/health-calculations';
import { NotesDisplay } from './NotesDisplay';
import { HealthOverviewSection as NewHealthOverviewSection } from './HealthOverviewSectionNew';
import { HEALTH_THRESHOLDS } from '@/lib/constants';
import type { MetricStatus } from '@/types/metrics';

// Define types for better type safety
type Annotation = {
  id: string;
  createdAt: string;
  text: string;
  tags?: string[];
};
type QuestionnaireEntry = {
  id: string;
  createdAt: string;
  answers: Record<string, unknown>;
  time: string;
  source: string | null;
};

interface HealthOverviewSectionProps {
  avgHr: number | null;
  restingHr: number | null;
  hrv: number | null;
  spo2: number | null;
  readiness?: AfiyahBalance | null;
  hrStatus: MetricStatus;
  hrvStatus: MetricStatus;
  spo2Status: MetricStatus;
  hrTrend: TrendPoint[];
  hrvTrend: TrendPoint[];
  spo2Trend: TrendPoint[];
  sleepScore: number | null;
  sleepStatus: MetricStatus;
  sleepTrend: TrendPoint[];
  sleepStageItems: { label: string; value: string }[];
  temperature: number | null;
  totalSteps: number | null;
  neuropathyPain: number | null;
  painStatus: MetricStatus;
  stepsTrend: TrendPoint[];
  painTrend: TrendPoint[];
  annotations: Annotation[] | null;
  questionnaireData: QuestionnaireEntry[] | null;
  annotationsLoading: boolean;
  questionnaireLoading: boolean;
  annotationsError: boolean;
  questionnaireError: boolean;
  annotationsErrorMessage: string | undefined;
  questionnaireErrorMessage: string | undefined;
  selectedDate: Date;
}

// Status colors (used sparingly)
const statusColors = {
  good: 'text-emerald-400/70',
  moderate: 'text-amber-300/70',
  low: 'text-rose-400/70',
  muted: 'text-foreground/40',
};

// Format value helpers
function formatValue(value: number | null, unit: string): string {
  if (value == null) return '--';
  if (unit === 'bpm' || unit === '/100' || unit === '/10' || unit === 'ms') {
    return Math.round(value).toString();
  }
  if (unit === '%') {
    return value.toFixed(1);
  }
  if (unit === '°C') {
    return value > 0 ? `+${value.toFixed(2)}°C` : `${value.toFixed(2)}°C`;
  }
  if (unit === 'steps') {
    return value.toLocaleString();
  }
  return value.toString();
}

// Map old status to new status
function mapOldStatusToNew(status: MetricStatus): Extract<MetricStatus, 'optimal' | 'good' | 'fair' | 'poor'> {
  switch (status) {
    // Old status values that need mapping to new equivalents
    case 'good': return 'optimal';      // old 'good' → 'optimal'
    case 'moderate': return 'good';     // old 'moderate' → 'good'  
    case 'low': return 'poor';          // old 'low' → 'poor'
    case 'muted': return 'fair';        // old 'muted' → 'fair'
    // If already a new status value, return as-is
    case 'optimal': return 'optimal';
    case 'fair': return 'fair';
    case 'poor': return 'poor';
    default:
      // Exhaustive check
      const _exhaustiveCheck: never = status;
      return 'fair';
  }
}

export function HealthOverviewSection({
  avgHr,
  restingHr,
  hrv,
  spo2,
  readiness,
  hrStatus,
  hrvStatus,
  spo2Status,
  hrTrend,
  hrvTrend,
  spo2Trend,
  sleepScore,
  sleepStatus,
  sleepTrend,
  sleepStageItems,
  temperature,
  totalSteps,
  neuropathyPain,
  painStatus,
  stepsTrend,
  painTrend,
  annotations,
  questionnaireData,
  annotationsLoading,
  questionnaireLoading,
  annotationsError,
  questionnaireError,
  annotationsErrorMessage,
  questionnaireErrorMessage,
  selectedDate,
}: HealthOverviewSectionProps) {
  // Convert old props to new structure
  const cardiovascular = {
    avgHr: {
      value: avgHr,
      status: mapOldStatusToNew(hrStatus),
      trend: hrTrend,
      unit: 'bpm',
      label: 'Avg. Heart Rate',
      description: 'Average heart rate throughout the day'
    },
    restingHr: {
      value: restingHr,
      status: mapOldStatusToNew(hrStatus),
      trend: [],
      unit: 'bpm',
      label: 'Resting Heart Rate',
      description: 'Heart rate at rest'
    },
    hrv: {
      value: hrv,
      status: mapOldStatusToNew(hrvStatus),
      trend: hrvTrend,
      unit: 'ms',
      label: 'HRV',
      description: 'Heart rate variability'
    },
    spo2: {
      value: spo2,
      status: mapOldStatusToNew(spo2Status),
      trend: spo2Trend,
      unit: '%',
      label: 'Blood Oxygen',
      description: 'Blood oxygen saturation'
    }
  };

  // Extract sleep timing information
  const sleepTimeItem = sleepStageItems.find(item => item.label === 'Fell Asleep');
  const wakeTimeItem = sleepStageItems.find(item => item.label === 'Woke Up');

  const sleep = {
    score: {
      value: sleepScore,
      status: mapOldStatusToNew(sleepStatus),
      trend: sleepTrend,
      unit: '/100',
      label: 'Sleep Score',
      description: 'Overall sleep quality score'
    },
    duration: {
      value: null, // Not available in old props
      status: 'fair' as const,
      trend: [],
      unit: 'hrs',
      label: 'Duration',
      description: 'Total sleep duration'
    },
    timing: {
      asleep: sleepTimeItem?.value || null,
      awake: wakeTimeItem?.value || null
    }
  };

  const activity = {
    steps: {
      value: totalSteps,
      status:
        totalSteps == null
          ? mapOldStatusToNew('muted')
          : totalSteps >= HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD
            ? mapOldStatusToNew('good')
            : totalSteps < HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD
              ? mapOldStatusToNew('low')
              : mapOldStatusToNew('moderate'),
      trend: stepsTrend,
      unit: 'steps',
      label: 'Steps',
      description: 'Daily step count'
    },
    intensity: {
      value: null, // Not available in old props
      status: 'fair' as const,
      trend: [],
      unit: '',
      label: 'Intensity',
      description: 'Activity intensity level'
    }
  };

  const sensation = {
    pain: {
      value: neuropathyPain,
      status: mapOldStatusToNew(painStatus),
      trend: painTrend,
      unit: '/10',
      label: 'Pain',
      description: 'Pain level rating'
    },
    temperature: {
      value: temperature,
      status: temperature == null ? mapOldStatusToNew('muted') : Math.abs(temperature) > 0.5 ? mapOldStatusToNew('moderate') : mapOldStatusToNew('good'),
      trend: [],
      unit: '°C',
      label: 'Body Temperature',
      description: 'Body temperature vs baseline'
    }
  };

  // Convert annotations to new format
  const convertedAnnotations = annotations?.map(annotation => ({
    text: annotation.text,
    time: new Date(annotation.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  })) || null;

  return (
    <div className="bg-[#0a0c10] p-4 rounded-2xl">
      <NewHealthOverviewSection
        cardiovascular={cardiovascular}
        sleep={sleep}
        activity={activity}
        sensation={sensation}
        readiness={readiness}
        annotations={convertedAnnotations}
        selectedDate={selectedDate}
      />
    </div>
  );
}
