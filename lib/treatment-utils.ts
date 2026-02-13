import { differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';
import type { TreatmentLog, TreatmentProfileSnapshot } from '@/lib/types';

/* ─── Constants ─── */

export const TYPE_LABELS: Record<string, string> = {
  peptides: 'Peptides',
  medications: 'Medications',
  supplements: 'Supplements',
};

export const TYPE_ACCENTS: Record<string, string> = {
  peptides: 'hsl(var(--metric-hrv))',
  medications: 'hsl(var(--primary))',
  supplements: 'hsl(var(--metric-steps))',
  other: 'hsl(var(--foreground) / 0.45)',
};

export const TYPE_ORDER = ['peptides', 'medications', 'supplements', 'other'] as const;

export const ROUTE_LABELS: Record<string, string> = {
  po: 'Oral',
  sc: 'SubQ',
  im: 'IM',
  iv: 'IV',
  topical: 'Topical',
  nasal: 'Nasal',
  sublingual: 'Sublingual',
};

export const ROUTE_SHORT: Record<string, string> = {
  po: 'PO',
  sc: 'SC',
  im: 'IM',
  iv: 'IV',
  topical: 'TOP',
  nasal: 'NAS',
  sublingual: 'SL',
};

export const LOW_STOCK_THRESHOLD_PCT = 0.2;
export const FAIR_STOCK_THRESHOLD_PCT = 0.5;
export const EXPIRING_SOON_DAYS = 7;
export const EXPIRATION_STALE_DAYS = 15;

/* ─── Types ─── */

export type StockLevel = 'good' | 'fair' | 'low';

export type TreatmentEntity = {
  treatment_name: string;
  display_name: string;
  treatment_type: string;
  accent: string;
  active: TreatmentProfileSnapshot | null;
  dry: TreatmentProfileSnapshot | null;
  inventory: TreatmentLog | null;
  todayLogs: TreatmentLog[];
  lowStock: boolean;
  expiringSoon: boolean;
};

/* ─── Stock status config ─── */

export const stockStatusConfig: Record<StockLevel, { color: string; bg: string; border: string; bar: string }> = {
  good: {
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/20',
    bar: 'bg-emerald-400',
  },
  fair: {
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/20',
    bar: 'bg-amber-400',
  },
  low: {
    color: 'text-rose-400',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/20',
    bar: 'bg-rose-400',
  },
};

/* ─── Formatting helpers ─── */

export function formatName(value: string | null | undefined) {
  if (!value) return '--';
  return value.replace(/_/g, ' ');
}

function formatPeptideCode(value: string) {
  const raw = value.trim();
  if (!raw) return '--';

  // Normalize separators and casing, then ensure common LETTERS+NUM pattern becomes `LETTERS-NUM`.
  let s = raw
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toUpperCase();

  s = s.replace(/^([A-Z]+)(\d+)$/, '$1-$2');
  s = s.replace(/^([A-Z]+)-(\d+)-?([A-Z0-9]+)?$/, (_m, a, b, c) => {
    if (!c) return `${a}-${b}`;
    return `${a}-${b}-${String(c)}`;
  });

  return s;
}

function formatSupplementName(value: string) {
  const raw = value.trim();
  if (!raw) return '--';

  // "vitamine d3" / "vitamin_d3" / "Vitamine D3" → "Vit D3"
  const vitMatch = raw.match(/^vitaminn?e?\s*[-_]?\s*(.+)$/i);
  if (vitMatch) {
    const rest = vitMatch[1]!.replace(/[-_]/g, ' ').trim().toUpperCase();
    return `Vit ${rest}`;
  }

  return formatName(raw);
}

export function formatTreatmentDisplayName(
  value: string | null | undefined,
  treatmentType: string | null | undefined,
) {
  if (!value) return '--';
  const typeKey = treatmentType?.trim().toLowerCase() || 'other';
  if (typeKey === 'peptides') return formatPeptideCode(value);
  if (typeKey === 'supplements') return formatSupplementName(value);
  return formatName(value);
}

export function formatType(value: string | null | undefined) {
  if (!value) return 'Other';
  const normalized = value.trim().toLowerCase();
  return TYPE_LABELS[normalized] ?? formatName(value);
}

export function formatRoute(value: string | null | undefined) {
  if (!value) return '--';
  const normalized = value.trim().toLowerCase();
  return ROUTE_LABELS[normalized] ?? value.replace(/_/g, ' ').toUpperCase();
}

export function formatRouteShort(value: string | null | undefined) {
  if (!value) return '--';
  const normalized = value.trim().toLowerCase();
  return ROUTE_SHORT[normalized] ?? formatRoute(value);
}

export function normalizeDosageText(value: string) {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  const m = trimmed.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z/]+)$/);
  if (!m) return trimmed;

  const num = m[1]!;
  const rawUnit = m[2]!;
  const unitLower = rawUnit.toLowerCase();
  const unit = unitLower === 'iu' ? 'IU' : unitLower;
  return `${num} ${unit}`;
}

export function formatNumberTrim(value: number | null | undefined, maxDecimals: number) {
  if (value == null) return '--';
  if (!Number.isFinite(value)) return '--';
  const s = value.toFixed(maxDecimals);
  if (maxDecimals === 0) return s;
  return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

export function formatMg(value: number | null | undefined) {
  return formatNumberTrim(value, 2);
}

export function formatDose(row: TreatmentLog) {
  if (row.dosage) return normalizeDosageText(row.dosage);
  if (row.mg_amount != null) {
    const unit = row.dose_unit?.trim() || 'mg';
    const decimals = unit.toLowerCase() === 'mg' ? 2 : 0;
    const n = formatNumberTrim(row.mg_amount, decimals);
    return `${n} ${unit.toLowerCase() === 'iu' ? 'IU' : unit.toLowerCase()}`;
  }
  return '--';
}

export function formatExpirationLabelCompact(expirationDate: string | null | undefined, asOf: Date) {
  if (!expirationDate) return null;

  let exp: Date;
  try {
    exp = parseISO(expirationDate);
  } catch {
    return `Exp ${expirationDate}`;
  }

  const days = differenceInCalendarDays(startOfDay(exp), startOfDay(asOf));
  if (!Number.isFinite(days)) return `Exp ${expirationDate}`;

  if (days < 0) return `Expired (${Math.abs(days)}d)`;
  if (days === 0) return 'Today';

  const short = format(exp, 'MMM d');
  return `${short} (${days}d)`;
}

export function formatExpirationLabel(expirationDate: string | null | undefined, asOf: Date) {
  if (!expirationDate) return null;

  let exp: Date;
  try {
    exp = parseISO(expirationDate);
  } catch {
    return `Exp ${expirationDate}`;
  }

  const days = differenceInCalendarDays(startOfDay(exp), startOfDay(asOf));
  if (!Number.isFinite(days)) return `Exp ${expirationDate}`;
  if (days < 0) return `Expired (${Math.abs(days)}d)`;
  if (days === 0) return 'Expires today';
  if (days <= EXPIRING_SOON_DAYS) return `Exp ${expirationDate} (${days}d)`;
  return `Exp ${expirationDate} (${days}d)`;
}

export function safeDate(value: string | number | null | undefined) {
  if (!value) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    const ms =
      value > 1e15 ? value / 1e6 : value > 1e12 ? value : value > 1e9 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return null;
  return d;
}

export function safeFormat(value: string | number | null | undefined, fmt: string, fallback = '--') {
  const d = safeDate(value);
  if (!d) return fallback;
  try {
    return format(d, fmt);
  } catch {
    return fallback;
  }
}

/* ─── Computation helpers ─── */

export function getAccent(treatmentType: string | null | undefined) {
  const normalized = treatmentType?.trim().toLowerCase() || 'other';
  return TYPE_ACCENTS[normalized] ?? TYPE_ACCENTS.other;
}

export function getStockLevel(pct: number | null): StockLevel {
  if (pct == null) return 'good';
  if (pct <= LOW_STOCK_THRESHOLD_PCT) return 'low';
  if (pct <= FAIR_STOCK_THRESHOLD_PCT) return 'fair';
  return 'good';
}

export function getActivePct(active: TreatmentProfileSnapshot | null, inventory: TreatmentLog | null) {
  const remaining = active?.remaining_mg ?? inventory?.stock_remaining_mg ?? null;
  const vial = active?.vial_mg ?? inventory?.vial_mg ?? null;
  if (remaining == null || vial == null || vial <= 0) return null;
  return remaining / vial;
}

export function sumMgAmount(logs: TreatmentLog[]) {
  let total = 0;
  let any = false;
  for (const l of logs) {
    if (l.mg_amount == null) continue;
    total += l.mg_amount;
    any = true;
  }
  return any ? total : null;
}

export function daysSince(dateValue: string | number | null | undefined, asOf: Date) {
  if (dateValue == null) return null;
  const d = safeDate(dateValue);
  if (!d) return null;
  return differenceInCalendarDays(startOfDay(asOf), startOfDay(d));
}

export function shouldShowExpiration(
  entity: Pick<TreatmentEntity, 'treatment_name' | 'treatment_type' | 'active' | 'inventory' | 'todayLogs'>,
  asOf: Date,
) {
  const expRaw = entity.active?.expiration_date ?? null;
  if (!expRaw) return false;

  const type = entity.treatment_type?.trim().toLowerCase() || 'other';
  if (type !== 'peptides') return true;

  const remaining = entity.active?.remaining_mg ?? entity.inventory?.stock_remaining_mg ?? null;
  if (remaining == null || remaining <= 0) return false;

  let expDays: number | null = null;
  try {
    expDays = differenceInCalendarDays(startOfDay(parseISO(expRaw)), startOfDay(asOf));
  } catch {
    expDays = null;
  }
  if (expDays != null && expDays <= EXPIRING_SOON_DAYS) return true;

  const lastLog = entity.active?.last_log_time ?? entity.inventory?.time ?? null;
  const since = daysSince(lastLog, asOf);
  if (since == null) return false;
  return since >= EXPIRATION_STALE_DAYS;
}
