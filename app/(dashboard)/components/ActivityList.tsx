'use client';

import { Clock, Activity, Footprints, HeartPulse, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActivityItem {
  id: string;
  title: string;
  time: string;
  type: 'step' | 'heart_rate' | 'exercise' | 'other';
}

interface ActivityListProps {
  items: ActivityItem[];
  isLoading?: boolean;
}

// Skeleton loader for activity items
function ActivityItemSkeleton() {
  return (
    <div 
      className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-transparent animate-pulse"
      role="listitem"
    >
      <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
        <div className="w-3 h-3 rounded-full bg-muted-foreground/20"></div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="h-4 bg-muted-foreground/20 rounded w-3/4 mb-2"></div>
        <div className="flex items-center gap-2">
          <div className="h-3 bg-muted-foreground/20 rounded w-16"></div>
          <div className="h-5 w-16 bg-muted-foreground/20 rounded-full"></div>
        </div>
      </div>
    </div>
  );
}

export function ActivityList({ items, isLoading = false }: ActivityListProps) {
  // Get icon based on activity type
  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'step':
        return <Footprints className="w-5 h-5 text-foreground/70" />;
      case 'heart_rate':
        return <HeartPulse className="w-5 h-5 text-foreground/70" />;
      case 'exercise':
        return <Zap className="w-5 h-5 text-foreground/70" />;
      default:
        return <Activity className="w-5 h-5 text-foreground/70" />;
    }
  };

  // Get badge color based on activity type
  const getBadgeColor = (type: ActivityItem['type']) => {
    switch (type) {
      case 'step':
        return 'bg-[hsl(var(--metric-steps)/0.1)] text-[hsl(var(--metric-steps))] border-[hsl(var(--metric-steps)/0.2)]';
      case 'heart_rate':
        return 'bg-[hsl(var(--metric-hr)/0.1)] text-[hsl(var(--metric-hr))] border-[hsl(var(--metric-hr)/0.2)]';
      case 'exercise':
        return 'bg-[hsl(var(--metric-hrv)/0.1)] text-[hsl(var(--metric-hrv))] border-[hsl(var(--metric-hrv)/0.2)]';
      default:
        return 'bg-muted text-foreground/70 border-border';
    }
  };

  if (isLoading) {
    return (
      <div role="list" className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <ActivityItemSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div role="list" className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          role="listitem"
          tabIndex={0}
          className={cn(
            "flex items-center gap-4 p-4 rounded-2xl bg-card border border-transparent transition-all duration-200",
            "hover:border-border/50 hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08)] hover:bg-accent/30",
            "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          )}
        >
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center backdrop-blur-sm"
            aria-hidden="true"
          >
            {getActivityIcon(item.type)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground truncate">{item.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <time 
                dateTime={item.time} 
                className="text-xs text-foreground/60 flex items-center gap-1"
              >
                <Clock className="w-3 h-3" />
                {item.time}
              </time>
              <span
                className={cn(
                  "text-xs px-2.5 py-0.5 rounded-full border font-medium",
                  getBadgeColor(item.type)
                )}
                aria-label={`Activity type: ${item.type}`}
              >
                {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
              </span>
            </div>
          </div>
        </div>
      ))}

      {items.length === 0 && (
        <div 
          role="status" 
          className="py-12 text-center rounded-2xl border-2 border-dashed border-border/50 bg-muted/10"
        >
          <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-foreground/40" />
          </div>
          <p className="text-foreground/60">No recent activity</p>
          <p className="text-xs text-foreground/40 mt-1">Check back later for updates</p>
        </div>
      )}
    </div>
  );
}