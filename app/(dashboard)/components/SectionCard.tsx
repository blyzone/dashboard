'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface SectionCardProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  accentColor?: string;
  className?: string;
  headerRight?: React.ReactNode;
}

export function SectionCard({ title, subtitle, children, accentColor = '#64748B', className, headerRight }: SectionCardProps) {
  return (
    <Card className={cn('relative flex h-full min-h-0 flex-col overflow-hidden', className)}>
      {/* Accent line */}
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: `linear-gradient(90deg, ${accentColor} 0%, transparent 50%)` }}
      />
      {/* Radial glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      {/* Header */}
      <div className="card-header horizontal">
        <div>
          <p className="section-title-sm">{title}</p>
          <p className="section-subtitle mt-1">{subtitle}</p>
        </div>
        {headerRight}
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 min-h-0 px-5 py-4">
        {children}
      </div>
    </Card>
  );
}
