'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { TrendPoint } from '@/lib/types';
import { 
  Heart, 
  Brain, 
  Moon, 
  Thermometer, 
  Footprints, 
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  Zap,
  Droplets,
  Clock,
  Gauge
} from 'lucide-react';
import type { AfiyahBalance } from '@/lib/health-calculations';
import { useState, useMemo } from 'react';

// Simplified types
interface MetricData {
  value: number | null;
  status: 'optimal' | 'good' | 'fair' | 'poor';
  trend: TrendPoint[];
  unit: string;
  label: string;
  description?: string;
}

interface HealthOverviewSectionProps {
  // Core metrics
  cardiovascular: {
    avgHr: MetricData;
    restingHr: MetricData;
    hrv: MetricData;
    spo2: MetricData;
  };
  sleep: {
    score: MetricData;
    duration: MetricData;
    timing: { asleep: string | null; awake: string | null };
  };
  activity: {
    steps: MetricData;
    intensity: MetricData;
  };
  sensation: {
    pain: MetricData;
    temperature: MetricData;
  };
  readiness?: AfiyahBalance | null;
  // Simplified data
  annotations: { text: string; time: string }[] | null;
  selectedDate: Date;
}

// Status config
const statusConfig = {
  optimal: { 
    color: 'text-emerald-400', 
    bg: 'bg-emerald-400/10', 
    border: 'border-emerald-400/20',
    label: 'Optimal'
  },
  good: { 
    color: 'text-sky-400', 
    bg: 'bg-sky-400/10', 
    border: 'border-sky-400/20',
    label: 'Good'
  },
  fair: { 
    color: 'text-amber-400', 
    bg: 'bg-amber-400/10', 
    border: 'border-amber-400/20',
    label: 'Fair'
  },
  poor: { 
    color: 'text-rose-400', 
    bg: 'bg-rose-400/10', 
    border: 'border-rose-400/20',
    label: 'Poor'
  },
};

// Format helpers
const formatValue = (value: number | null, unit: string): string => {
  if (value === null) return '--';
  
  switch (unit) {
    case 'bpm':
    case 'ms':
      return Math.round(value).toString();
    case '%':
      return value.toFixed(0);
    case '°C':
      return `${value > 0 ? '+' : ''}${value.toFixed(1)}`;
    case 'hrs':
      return value.toFixed(1);
    case 'steps':
      return value.toLocaleString();
    case '/10':
      return value.toFixed(1);
    default:
      return value.toString();
  }
};

// Trend indicator
const TrendIndicator = ({ trend }: { trend: TrendPoint[] }) => {
  if (trend.length < 2) {
    return <Minus className="w-3 h-3 text-foreground/40" />;
  }
  
  const last = trend[trend.length - 1]?.value;
  const prev = trend[trend.length - 2]?.value;
  
  if (last === null || prev === null) {
    return <Minus className="w-3 h-3 text-foreground/40" />;
  }
  
  if (last > prev) {
    return <TrendingUp className="w-3 h-3 text-emerald-400" />;
  } else if (last < prev) {
    return <TrendingDown className="w-3 h-3 text-rose-400" />;
  }
  
  return <Minus className="w-3 h-3 text-foreground/40" />;
};

// Metric card component
const MetricCard = ({ 
  metric,
  icon: Icon,
  compact = false
}: { 
  metric: MetricData;
  icon: React.ComponentType<{ className?: string }>;
  compact?: boolean;
}) => {
  const status = statusConfig[metric.status];
  
  if (compact) {
    return (
      <div className={cn(
        "rounded-lg border p-3 transition-colors hover:bg-white/5",
        status.border
      )}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={cn("p-1.5 rounded-lg", status.bg)}>
              <Icon className={cn("w-4 h-4", status.color)} />
            </div>
            <span className="text-sm font-medium text-foreground/80">{metric.label}</span>
          </div>
          <TrendIndicator trend={metric.trend} />
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold">{formatValue(metric.value, metric.unit)}</span>
          <span className="text-sm text-foreground/50">{metric.unit}</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className={cn(
      "rounded-xl border p-4 transition-colors hover:bg-white/5",
      status.border
    )}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={cn("p-2 rounded-lg", status.bg)}>
              <Icon className={cn("w-5 h-5", status.color)} />
            </div>
            <span className="text-sm font-semibold text-foreground">{metric.label}</span>
          </div>
          {metric.description && (
            <p className="text-xs text-foreground/60">{metric.description}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className={cn("text-xs font-medium px-2 py-1 rounded-full", status.bg, status.color)}>
            {status.label}
          </span>
          <TrendIndicator trend={metric.trend} />
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold">{formatValue(metric.value, metric.unit)}</span>
        <span className="text-sm text-foreground/50">{metric.unit}</span>
      </div>
    </div>
  );
};

// System section
const SystemSection = ({ 
  title, 
  description,
  children 
}: { 
  title: string; 
  description?: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-4">
    <div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="text-sm text-foreground/60 mt-1">{description}</p>
      )}
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {children}
    </div>
  </div>
);

// Readiness display
const ReadinessDisplay = ({ readiness }: { readiness: AfiyahBalance | null }) => {
  if (!readiness) return null;
  
  const status = readiness.status === 'Optimal' ? 'optimal' :
                 readiness.status === 'Good' ? 'good' :
                 'poor'; // 'Pay Attention' maps to 'poor'
  const config = statusConfig[status];
  
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Zap className={cn("w-4 h-4", config.color)} />
        <span className="text-sm font-medium text-foreground">Readiness</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold">{Math.round(readiness.score)}</span>
        <span className="text-sm text-foreground/60">/100</span>
      </div>
      <div className={cn("text-xs px-2 py-1 rounded-full", config.bg, config.color)}>
        {readiness.status}
      </div>
    </div>
  );
};

// Notes preview
const NotesPreview = ({ annotations }: { annotations: { text: string; time: string }[] | null }) => {
  if (!annotations || annotations.length === 0) {
    return (
      <div className="text-center py-6">
        <AlertCircle className="w-8 h-8 text-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-foreground/60">No notes for today</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-3">
      {annotations.slice(0, 3).map((note, index) => (
        <div key={index} className="border-l-2 border-emerald-400/50 pl-3 py-1">
          <p className="text-sm text-foreground/80 line-clamp-2">{note.text}</p>
          <span className="text-xs text-foreground/50 mt-1">{note.time}</span>
        </div>
      ))}
      {annotations.length > 3 && (
        <p className="text-xs text-foreground/60 text-center">
          +{annotations.length - 3} more notes
        </p>
      )}
    </div>
  );
};

export function HealthOverviewSection({
  cardiovascular,
  sleep,
  activity,
  sensation,
  readiness,
  annotations,
  selectedDate,
}: HealthOverviewSectionProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'insights'>('metrics');
  
  // Calculate daily summary
  const dailySummary = useMemo(() => {
    const metrics = [
      cardiovascular.avgHr,
      cardiovascular.hrv,
      cardiovascular.spo2,
      sleep.score,
      activity.steps,
      sensation.pain
    ];
    
    const optimalCount = metrics.filter(m => m.status === 'optimal').length;
    const poorCount = metrics.filter(m => m.status === 'poor').length;
    
    return {
      optimalCount,
      poorCount,
      total: metrics.length
    };
  }, [cardiovascular, sleep, activity, sensation]);
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Health Overview</h2>
          <p className="text-sm text-foreground/60">
            {selectedDate.toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}
          </p>
        </div>
        {readiness && <ReadinessDisplay readiness={readiness} />}
      </div>
      
      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 bg-emerald-400/5 border-emerald-400/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-400/10">
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-foreground/60">Optimal</p>
              <p className="text-xl font-bold">{dailySummary.optimalCount}/{dailySummary.total}</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4 bg-rose-400/5 border-rose-400/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-400/10">
              <AlertCircle className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <p className="text-sm text-foreground/60">Needs Attention</p>
              <p className="text-xl font-bold">{dailySummary.poorCount}</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4 bg-sky-400/5 border-sky-400/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-400/10">
              <Clock className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <p className="text-sm text-foreground/60">Sleep Time</p>
              <p className="text-xl font-bold">
                {sleep.timing.asleep && sleep.timing.awake 
                  ? `${sleep.timing.asleep} → ${sleep.timing.awake}`
                  : '--:--'
                }
              </p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4 bg-amber-400/5 border-amber-400/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-400/10">
              <Gauge className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-foreground/60">Activity</p>
              <p className="text-xl font-bold">
                {activity.steps.value ? `${(activity.steps.value / 1000).toFixed(1)}k` : '--'}
              </p>
            </div>
          </div>
        </Card>
      </div>
      
      {/* Tabs */}
      <div className="border-b border-foreground/10">
        <div className="flex space-x-4">
          <button
            onClick={() => setActiveTab('metrics')}
            className={cn(
              "pb-2 text-sm font-medium transition-colors",
              activeTab === 'metrics'
                ? "text-foreground border-b-2 border-emerald-400"
                : "text-foreground/60 hover:text-foreground"
            )}
          >
            All Metrics
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={cn(
              "pb-2 text-sm font-medium transition-colors",
              activeTab === 'insights'
                ? "text-foreground border-b-2 border-emerald-400"
                : "text-foreground/60 hover:text-foreground"
            )}
          >
            Insights
          </button>
        </div>
      </div>
      
      {activeTab === 'metrics' ? (
        <div className="space-y-8">
          {/* Cardiovascular System */}
          <SystemSection 
            title="Cardiovascular System" 
            description="Heart rate variability and oxygen levels"
          >
            <MetricCard 
              metric={cardiovascular.avgHr}
              icon={Heart}
            />
            <MetricCard 
              metric={cardiovascular.hrv}
              icon={Brain}
            />
            <MetricCard 
              metric={cardiovascular.spo2}
              icon={Droplets}
            />
          </SystemSection>
          
          {/* Sleep & Recovery */}
          <SystemSection 
            title="Sleep & Recovery" 
            description="Sleep quality and timing"
          >
            <MetricCard 
              metric={sleep.score}
              icon={Moon}
            />
            <MetricCard 
              metric={sleep.duration}
              icon={Clock}
            />
            <div className="col-span-1 md:col-span-2 lg:col-span-1">
              <Card className="p-4 h-full">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-sky-400" />
                    <span className="text-sm font-medium">Sleep Timing</span>
                  </div>
                  <div className="text-center py-4">
                    <div className="text-3xl font-bold mb-2">
                      {sleep.timing.asleep && sleep.timing.awake ? (
                        <>
                          <span className="text-foreground">{sleep.timing.asleep}</span>
                          <span className="text-foreground/40 mx-2">→</span>
                          <span className="text-foreground">{sleep.timing.awake}</span>
                        </>
                      ) : '--:--'}
                    </div>
                    <p className="text-sm text-foreground/60">Asleep → Awake</p>
                  </div>
                </div>
              </Card>
            </div>
          </SystemSection>
          
          {/* Activity & Sensation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <SystemSection 
              title="Physical Activity" 
              description="Daily movement and intensity"
            >
              <MetricCard 
                metric={activity.steps}
                icon={Footprints}
                compact
              />
              <MetricCard 
                metric={activity.intensity}
                icon={Zap}
                compact
              />
            </SystemSection>
            
            <SystemSection 
              title="Body Sensation" 
              description="Comfort and temperature"
            >
              <MetricCard 
                metric={sensation.pain}
                icon={AlertCircle}
                compact
              />
              <MetricCard 
                metric={sensation.temperature}
                icon={Thermometer}
                compact
              />
            </SystemSection>
          </div>
        </div>
      ) : (
        /* Insights View */
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Health Insights</h3>
            <div className="space-y-4">
              {/* Data-driven insights based on metrics */}
              <div className="p-4 rounded-lg bg-emerald-400/5 border border-emerald-400/20">
                <p className="text-sm text-foreground/80">
                  Recovery metrics indicate <span className="font-semibold text-emerald-400">good</span> readiness for activity today.
                </p>
              </div>
              
              {sleep.score.status === 'poor' && (
                <div className="p-4 rounded-lg bg-amber-400/5 border border-amber-400/20">
                  <p className="text-sm text-foreground/80">
                    Sleep quality <span className="font-semibold text-amber-400">below target</span>. Consider adjusting bedtime routine.
                  </p>
                </div>
              )}
              
              {sensation.pain.status === 'poor' && (
                <div className="p-4 rounded-lg bg-rose-400/5 border border-rose-400/20">
                  <p className="text-sm text-foreground/80">
                    Pain levels <span className="font-semibold text-rose-400">elevated</span>. Prioritize comfort-focused activities.
                  </p>
                </div>
              )}
              
              {activity.steps.value && activity.steps.value < 5000 && (
                <div className="p-4 rounded-lg bg-sky-400/5 border border-sky-400/20">
                  <p className="text-sm text-foreground/80">
                    Activity <span className="font-semibold text-sky-400">below target</span>. Small movement breaks can help.
                  </p>
                </div>
              )}
            </div>
          </Card>
          
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Daily Notes</h3>
            <NotesPreview annotations={annotations} />
          </Card>
        </div>
      )}
    </div>
  );
}