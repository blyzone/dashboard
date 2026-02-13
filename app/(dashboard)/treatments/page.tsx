'use client';

import { useMemo } from 'react';
import { Pill, Syringe } from 'lucide-react';
import { useDashboardDate } from '@/components/DashboardDateContext';
import { Card } from '@/components/ui/card';
import type { TreatmentLog } from '@/lib/types';
import { formatDose, safeFormat } from '@/lib/treatment-utils';
import { cn } from '@/lib/utils';

import { PageDateHeader } from '../components/PageDateHeader';
import { EmptyState } from '../components/EmptyState';
import { useTreatmentEntities } from '../hooks/useTreatmentEntities';

import { TreatmentCard } from './components/TreatmentCard';
import { TreatmentsSkeleton } from './components/TreatmentsSkeleton';
import type { TreatmentEntity } from '@/lib/treatment-utils';

type TreatmentSectionProps = {
  items: TreatmentEntity[];
  gridClassName: string;
  selectedDate: Date;
};

function TreatmentSection({ items, gridClassName, selectedDate }: TreatmentSectionProps) {
  return (
    <section className="min-h-0">
      <div className={cn('grid gap-2', gridClassName)}>
        {items.map((entity) => (
          <TreatmentCard
            key={entity.treatment_name}
            entity={entity}
            selectedDate={selectedDate}
          />
        ))}
      </div>
    </section>
  );
}

const PEPTIDE_GRID_CLASS = '[grid-template-columns:repeat(2,minmax(0,1fr))] lg:[grid-template-columns:repeat(3,minmax(0,1fr))] 2xl:[grid-template-columns:repeat(4,minmax(0,1fr))]';
const COMPACT_GRID_CLASS = 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

export default function TreatmentsPage() {
  const { selectedDate } = useDashboardDate();
  const { entities, groupedEntities, isLoading } = useTreatmentEntities(selectedDate);

  const visibleByType = useMemo(() => {
    const map = new Map<string, { visible: typeof entities }>();
    for (const group of groupedEntities) {
      const typeKey = group.type;
      const limit = typeKey === 'peptides' ? group.items.length : typeKey === 'medications' || typeKey === 'supplements' ? 6 : 6;
      const visible = group.items.slice(0, limit);
      map.set(typeKey, { visible });
    }
    return map;
  }, [groupedEntities, entities]);

  const peptideItems = useMemo(
    () => visibleByType.get('peptides')?.visible ?? [],
    [visibleByType],
  );

  const compactItems = useMemo(() => {
    const out: TreatmentEntity[] = [];
    for (const group of groupedEntities) {
      if (group.type === 'peptides') continue;
      const visible = visibleByType.get(group.type)?.visible ?? [];
      if (visible.length > 0) out.push(...visible);
    }
    return out;
  }, [groupedEntities, visibleByType]);

  const allLogs = useMemo(() => {
    const out: Array<TreatmentLog & { display_name?: string; accent?: string }> = [];
    for (const e of entities) {
      for (const l of e.todayLogs) {
        if (!l?.time) continue;
        out.push({ ...l, display_name: e.display_name, accent: e.accent });
      }
    }
    out.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    return out;
  }, [entities]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-2 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
        <PageDateHeader title="Treatments" />
        <div className="min-h-0 flex-1 overflow-hidden">
          <TreatmentsSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in duration-300"
      style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif" }}
    >
      <PageDateHeader title="Treatments" />

      <div className="min-h-0 flex-1 overflow-hidden">
        {entities.length === 0 ? (
          <Card className="px-6 py-6">
            <EmptyState
              title="No treatments found"
              description="Once the bot records a dose or profile snapshot, it will appear here."
              compact
            />
          </Card>
        ) : (
          <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr),minmax(0,38vh)] gap-2 lg:grid-cols-[1fr,268px] lg:grid-rows-1">
            <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto">
              {peptideItems.length > 0 ? (
                <TreatmentSection
                  items={peptideItems}
                  gridClassName={PEPTIDE_GRID_CLASS}
                  selectedDate={selectedDate}
                />
              ) : null}
              {compactItems.length > 0 ? (
                <TreatmentSection
                  items={compactItems}
                  gridClassName={COMPACT_GRID_CLASS}
                  selectedDate={selectedDate}
                />
              ) : null}
            </div>

            {/* Right panel */}
            <Card className={cn(
              'flex h-full min-h-0 max-h-full flex-col overflow-hidden rounded-2xl border border-[#2C2C2E]',
              'bg-[#1C1C1E] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
            )}>
              <div className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5">
                {allLogs.length === 0 ? (
                  <div className="px-3 py-4">
                    <EmptyState
                      title="No doses logged"
                      description="Doses recorded for this date will show up here."
                      compact
                    />
                  </div>
                ) : (
                  <LogList logs={allLogs} />
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

type LogEntry = TreatmentLog & { display_name?: string; accent?: string };

function LogList({ logs }: { logs: LogEntry[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-[#1C1C1E]">
      {logs.map((l, i) => (
        (() => {
          const route = String(l.route ?? '').trim().toLowerCase();
          const isInjection = route === 'sc' || route === 'im' || route === 'iv';
          const doseText = formatDose(l);

          return (
            <div
              key={`${l.treatment_name}-${l.time}-${i}`}
              className="flex min-h-[50px] items-center gap-2.5 border-b border-[#2C2C2E] px-3 py-1.5 last:border-b-0"
            >
              <span
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#3A3A3C] bg-[#2C2C2E]"
                style={{ color: l.accent ?? '#AEB5BD' }}
              >
                {isInjection ? <Syringe className="h-2.5 w-2.5" /> : <Pill className="h-2.5 w-2.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold tracking-tight text-[#F2F2F7] break-words">
                  {l.display_name ?? l.treatment_name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#8E8E93] break-words">
                  {doseText ?? '--'}
                </p>
              </div>
              <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#8E8E93]">
                {safeFormat(l.time, 'HH:mm')}
              </span>
            </div>
          );
        })()
      ))}
    </div>
  );
}
