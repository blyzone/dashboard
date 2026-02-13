'use client';

import React from 'react';
import { Pill, Syringe } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import {
  type TreatmentEntity,
  type StockLevel,
  formatDose,
  formatMg,
  safeFormat,
  getActivePct,
  getStockLevel,
  sumMgAmount,
} from '@/lib/treatment-utils';

type TreatmentCardProps = {
  entity: TreatmentEntity;
  selectedDate: Date;
};

const CARD_CHROME: Record<string, string> = {
  peptides:
    'border-[#2E4E5A] bg-[linear-gradient(180deg,rgba(66,133,158,0.26)_0%,rgba(26,31,38,0.94)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_34px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md',
  medications:
    'border-[#334354] bg-[linear-gradient(180deg,rgba(77,111,156,0.24)_0%,rgba(26,31,38,0.94)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_34px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md',
  supplements:
    'border-[#4C4333] bg-[linear-gradient(180deg,rgba(162,122,56,0.24)_0%,rgba(26,31,38,0.94)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_34px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md',
  other:
    'border-[#373E48] bg-[linear-gradient(180deg,rgba(72,82,96,0.26)_0%,rgba(26,31,38,0.94)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_34px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md',
};

type Metric = { label: string; value: string; urgency?: StockLevel };

function computeMetrics(
  typeKey: string,
  entity: TreatmentEntity,
  _selectedDate: Date,
): Metric[] {
  const active = entity.active ?? null;
  const inv = entity.inventory ?? null;

  const remaining = active?.remaining_mg ?? inv?.stock_remaining_mg ?? null;
  const vial = active?.vial_mg ?? inv?.vial_mg ?? null;
  const pct = getActivePct(active, inv);

  const todayTotalMg = sumMgAmount(entity.todayLogs);
  const lastDoseMg = entity.todayLogs[0]?.mg_amount ?? null;
  const invDoseMg = inv?.mg_amount ?? null;
  const typicalDose = todayTotalMg != null && todayTotalMg > 0 ? todayTotalMg : lastDoseMg ?? invDoseMg;
  const daysLeft = remaining != null && typicalDose != null && typicalDose > 0 ? remaining / typicalDose : null;

  const lastLog = entity.todayLogs[0] ?? null;

  const stockLevel = getStockLevel(pct);

  if (typeKey === 'peptides') {
    return [
      { label: 'Remaining', value: remaining != null ? `${formatMg(remaining)} mg` : '--', urgency: stockLevel },
      { label: 'Dose', value: typicalDose != null ? `${formatMg(typicalDose)} mg` : '--' },
      { label: 'Days left', value: daysLeft != null ? `${Math.max(0, Math.floor(daysLeft))} d` : '--', urgency: daysLeft != null && daysLeft <= 3 ? 'low' : daysLeft != null && daysLeft <= 7 ? 'fair' : 'good' },
      { label: 'Stock', value: pct != null ? `${(pct * 100).toFixed(0)}%` : '--', urgency: stockLevel },
    ];
  }

  const route = lastLog?.route ?? inv?.route ?? null;
  const normalizedRoute = String(route ?? '').trim().toLowerCase();
  const routeLabel = normalizedRoute === ''
    ? '--'
    : normalizedRoute === 'po' || normalizedRoute === 'oral'
      ? 'Oral'
      : normalizedRoute === 'sc' || normalizedRoute === 'im' || normalizedRoute === 'iv'
        ? 'Inject'
        : normalizedRoute.toUpperCase();

  if (typeKey === 'medications' || typeKey === 'supplements') {
    const shortDose = lastLog?.mg_amount != null ? `${formatMg(lastLog.mg_amount)} mg` : lastLog ? formatDose(lastLog) : '--';
    return [
      { label: 'Dose', value: shortDose },
      { label: 'Time', value: lastLog?.time ? safeFormat(lastLog.time, 'HH:mm') : '--' },
      { label: 'Count', value: `${entity.todayLogs.length}x` },
      { label: 'Route', value: routeLabel },
    ];
  }

  const otherDose = lastLog?.mg_amount != null ? `${formatMg(lastLog.mg_amount)} mg` : lastLog ? formatDose(lastLog) : '--';
  return [
    { label: 'Dose', value: otherDose },
    { label: 'Time', value: lastLog?.time ? safeFormat(lastLog.time, 'HH:mm') : '--' },
    { label: 'Count', value: `${entity.todayLogs.length}x` },
    { label: 'Route', value: routeLabel },
  ];
}

/* ── Shared sub-components ── */

const URGENCY_BORDER: Record<string, string> = {
  low: 'border-rose-400/45',
  fair: 'border-amber-400/40',
};

function CardShell({ chrome, className, isUrgent, children }: {
  chrome: string;
  className?: string;
  isUrgent?: StockLevel;
  children: React.ReactNode;
}) {
  const urgencyClasses = isUrgent && isUrgent !== 'good' ? URGENCY_BORDER[isUrgent] : undefined;

  return (
    <Card className={cn(
      'group/card relative overflow-hidden rounded-2xl transition-all duration-200',
      chrome,
      urgencyClasses,
      className,
    )}>
      {children}
    </Card>
  );
}

function StatusBadge({ entity }: { entity: TreatmentEntity }) {
  if (!entity.lowStock && !entity.expiringSoon) return null;
  return (
    <span className={cn(
      'shrink-0 inline-flex h-[18px] items-center rounded-full px-1.5 text-[8px] font-bold uppercase tracking-wider leading-none border',
      entity.lowStock
        ? 'border-rose-400/28 bg-rose-500/16 text-rose-200/92'
        : 'border-amber-400/28 bg-amber-500/16 text-amber-200/92',
    )}>
      {entity.lowStock ? 'Low' : 'Exp'}
    </span>
  );
}

function LeadingRouteIcon({ route, accent }: { route: string | null | undefined; accent: string }) {
  const normalized = String(route).trim().toLowerCase();
  const isInjection = normalized === 'sc' || normalized === 'im' || normalized === 'iv';
  const Icon = isInjection ? Syringe : Pill;

  return (
    <span
      className="shrink-0 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06]"
      style={{ color: accent }}
    >
      <Icon className="h-3 w-3" />
    </span>
  );
}

const URGENCY_VALUE_COLOR: Record<string, string> = {
  low: 'text-rose-400',
  fair: 'text-amber-400',
};

const URGENCY_CELL_BG: Record<string, string> = {
  low: 'bg-rose-500/[0.06] border-rose-400/[0.10]',
  fair: 'bg-amber-500/[0.04] border-amber-400/[0.08]',
};

function MetricCell({ label, value, accent, urgency }: { label: string; value: string; accent?: string; urgency?: StockLevel }) {
  const isEmpty = value === '--';
  const isWarn = urgency && urgency !== 'good' && !isEmpty;
  return (
    <div className={cn(
      'min-w-0 rounded-lg border px-2.5 py-2',
      isWarn ? URGENCY_CELL_BG[urgency] : 'border-white/[0.10] bg-white/[0.04]',
    )}>
      <p className="text-[7px] font-semibold uppercase tracking-[0.12em] text-white/40">{label}</p>
      <p
        className={cn(
          'mt-0.5 truncate text-[12px] font-semibold tabular-nums leading-tight',
          isEmpty ? 'text-white/20' : isWarn ? URGENCY_VALUE_COLOR[urgency] : 'text-white/80',
        )}
        style={!isEmpty && !isWarn && accent ? { color: accent } : undefined}
      >
        {value}
      </p>
    </div>
  );
}

/* ── Peptide card ── */

const PeptideCard = React.memo(function PeptideCard({ entity, selectedDate }: TreatmentCardProps) {
  const todayTotalMg = sumMgAmount(entity.todayLogs);
  const metrics = computeMetrics('peptides', entity, selectedDate);
  const chrome = CARD_CHROME.peptides;
  const pct = getActivePct(entity.active ?? null, entity.inventory ?? null);
  const stockLevel = getStockLevel(pct);

  const todayHero = todayTotalMg != null
    ? { value: formatMg(todayTotalMg), unit: 'mg' }
    : entity.todayLogs.length > 0
      ? { value: String(entity.todayLogs.length), unit: 'dose' }
      : { value: '0', unit: 'doses' };

  const inv = entity.inventory ?? null;
  const badgeRoute = entity.todayLogs[0]?.route ?? inv?.route ?? null;
  const isUrgent = entity.lowStock || entity.expiringSoon ? stockLevel === 'good' ? 'fair' as StockLevel : stockLevel : 'good' as StockLevel;

  return (
    <CardShell chrome={chrome} isUrgent={isUrgent}>
      <div className="relative z-10 min-h-[128px] px-3.5 py-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <LeadingRouteIcon route={badgeRoute} accent={entity.accent} />
            <h3 className="min-w-0 truncate text-[13px] font-semibold tracking-tight text-white/92">
              {entity.display_name}
            </h3>
            <StatusBadge entity={entity} />
          </div>
          <div className="shrink-0 text-right">
            <p
              className={cn(
                'text-[15px] font-bold tabular-nums leading-none tracking-tight',
                entity.todayLogs.length > 0 ? 'text-white/90' : 'text-white/25',
              )}
              style={entity.todayLogs.length > 0 && todayTotalMg != null ? { color: entity.accent } : undefined}
            >
              {todayHero.value}
            </p>
            <p className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/30">
              {todayHero.unit}
            </p>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {metrics.map((m) => (
            <MetricCell key={m.label} label={m.label} value={m.value} urgency={m.urgency} />
          ))}
        </div>
      </div>
    </CardShell>
  );
});

/* ── Compact card: horizontal row for meds & vitamins ── */

const CompactCard = React.memo(function CompactCard({ entity, selectedDate }: TreatmentCardProps) {
  const typeKey = entity.treatment_type?.trim().toLowerCase() || 'other';
  const todayTotalMg = sumMgAmount(entity.todayLogs);
  const chrome = CARD_CHROME[typeKey] ?? CARD_CHROME.other;
  const isUrgent: StockLevel = entity.lowStock ? 'low' : entity.expiringSoon ? 'fair' : 'good';
  const lastLog = entity.todayLogs[0] ?? null;
  const doseValue = lastLog?.mg_amount != null ? `${formatMg(lastLog.mg_amount)} mg` : lastLog ? formatDose(lastLog) : '--';
  const totalValue = todayTotalMg != null ? `${formatMg(todayTotalMg)} mg` : `${entity.todayLogs.length}x`;
  const route = lastLog?.route ?? entity.inventory?.route ?? null;
  const countText = `${entity.todayLogs.length}x`;

  return (
    <CardShell chrome={chrome} isUrgent={isUrgent} className="mx-auto w-full max-w-[292px]">
      <div className="relative z-10 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <LeadingRouteIcon route={route} accent={entity.accent} />
          <h3 className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-white/92" title={entity.display_name}>
            {entity.display_name}
          </h3>
          <StatusBadge entity={entity} />
          <div className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-right">
            <p
              className={cn(
                'text-[12px] font-bold tabular-nums leading-none tracking-tight',
                entity.todayLogs.length > 0 ? 'text-white/90' : 'text-white/25',
              )}
              style={entity.todayLogs.length > 0 && todayTotalMg != null ? { color: entity.accent } : undefined}
            >
              {totalValue}
            </p>
          </div>
        </div>
        <p className="mt-1.5 truncate text-[11px] text-white/65">
          {doseValue} · {countText}
        </p>
      </div>
    </CardShell>
  );
});

/* ── Main export ── */

export const TreatmentCard = React.memo(function TreatmentCard({ entity, selectedDate }: TreatmentCardProps) {
  const typeKey = entity.treatment_type?.trim().toLowerCase() || 'other';

  if (typeKey === 'peptides') {
    return <PeptideCard entity={entity} selectedDate={selectedDate} />;
  }

  return <CompactCard entity={entity} selectedDate={selectedDate} />;
});
