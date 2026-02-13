import { useMemo } from 'react';
import { NeuropathyDailySummary } from '@/lib/types';

interface SymptomNotesProps {
  daily: NeuropathyDailySummary | null;
}

const CHECKIN_FIELDS = [
  { key: 'brain_fog', label: 'Brain Fog', scored: true },
  { key: 'breathing_swallowing', label: 'Breathing', scored: true },
  { key: 'energy_pem', label: 'Energy', scored: true },
  { key: 'pots_dizziness', label: 'Orthostatic', scored: true },
  { key: 'recovery_sense', label: 'Autonomic', scored: true },
  { key: 'pain_nerve', label: 'Burden', scored: true },
  { key: 'mental_state', label: 'Anxiety', scored: true },
  { key: 'tinnitus', label: 'Tinnitus', scored: true },
  { key: 'feeling_comparison', label: 'Trend', scored: false },
];

function normalizeFeelingComparison(value: string): string {
  const cleaned = value.replace(/^[^A-Za-z0-9]+/, '').trim().toLowerCase();
  if (cleaned === 'much worse') return 'Worse';
  if (cleaned === 'slightly worse') return 'Slightly Worse';
  if (cleaned === 'same') return 'Stable';
  if (cleaned === 'slightly better') return 'Slightly Better';
  if (cleaned === 'much better') return 'Better';
  if (!cleaned) return value.trim();
  return cleaned
    .split(/\s+/)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ');
}

export function SymptomNotes({ daily }: SymptomNotesProps) {
  const checkInNotes = useMemo(
    () =>
      CHECKIN_FIELDS.map((field) => {
        const rawValue = (daily as Record<string, string | null> | null)?.[field.key] ?? null;
        const cleanedValue =
          field.key === 'feeling_comparison' && rawValue
            ? normalizeFeelingComparison(rawValue)
            : rawValue;
        const numericValue = rawValue != null ? Number(rawValue) : NaN;
        const isScore = field.scored && Number.isFinite(numericValue);
        const clamped = isScore ? Math.max(0, Math.min(10, numericValue)) : null;

        return {
          ...field,
          value: cleanedValue,
          score: clamped,
          isScore,
        };
      }).filter((item) => {
        if (item.value == null) return false;
        return String(item.value).trim().length > 0;
      }),
    [daily],
  );

  const optionalNote = daily?.notes ?? null;
  const trigger = daily?.trigger ?? null;

  return (
    <div className="space-y-2.5">
      <div className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/90 shadow-[0_0_6px_rgba(103,232,249,0.6)]" />
        <p className="text-[10px] font-medium tracking-[0.03em] text-slate-200/88">Symptom Notes</p>
      </div>

      <div className="space-y-1.5 text-[11px] leading-[1.35] text-slate-200/82">
        {trigger && (
          <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <span className="block text-[9px] font-medium uppercase tracking-[0.05em] text-cyan-100/80">Trigger</span>
            <span className="text-slate-100/92">{trigger}</span>
          </div>
        )}
        {optionalNote && (
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <span className="block text-[9px] font-medium uppercase tracking-[0.05em] text-slate-300/72">Notes</span>
            <span className="text-slate-100/88">{optionalNote}</span>
          </div>
        )}
        {checkInNotes.map((item) => (
          <div
            key={item.key}
            className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
          >
            <span className="block text-[9px] font-medium uppercase tracking-[0.05em] text-slate-300/74">{item.label}</span>
            {item.isScore ? (
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 flex-1 rounded-full bg-white/[0.1]">
                  <span
                    className="block h-1.5 rounded-full bg-slate-200/70"
                    style={{
                      width: `${Math.max(((item.score ?? 0) / 10) * 100, 3)}%`,
                      backgroundImage: 'linear-gradient(90deg,rgba(103,232,249,0.92),rgba(147,197,253,0.84))',
                    }}
                  />
                </span>
                <span className="w-[42px] text-right font-mono text-[11px] text-slate-100/92">
                  {item.score?.toFixed(0) ?? '--'}/10
                </span>
              </div>
            ) : (
              <span className="mt-1 block text-slate-100/90">{item.value}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
