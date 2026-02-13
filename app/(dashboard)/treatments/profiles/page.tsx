'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTreatmentProfiles } from '@/lib/health-data';
import { PageDateHeader } from '../../components/PageDateHeader';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { TreatmentProfileSnapshot } from '@/lib/types';
import { formatTreatmentDisplayName } from '@/lib/treatment-utils';

function TreatmentsProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-6 w-40 mb-4" />
            {[...Array(4)].map((_, j) => (
              <Skeleton key={j} className="h-4 w-full mb-2" />
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}

function StatusDot({ value }: { value: string | null | undefined }) {
  if (!value) return null;

  const normalized = value.trim().toLowerCase();
  const accent =
    normalized === 'active'
      ? 'hsl(var(--recovery))'
      : normalized === 'dry_stock'
        ? 'hsl(var(--metric-sleep))'
        : normalized === 'paused'
          ? 'hsl(var(--strain))'
          : 'hsl(var(--foreground) / 0.55)';

  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-foreground/55">
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent, opacity: 0.85 }} />
      {value.replace(/_/g, ' ')}
    </span>
  );
}

function ProfileLine({ profile }: { profile: TreatmentProfileSnapshot }) {
  const name = formatTreatmentDisplayName(profile.display_name ?? profile.treatment_name, profile.treatment_type);
  const remaining = profile.remaining_mg != null ? `${profile.remaining_mg.toFixed(1)} mg` : null;
  const dry = profile.dry_total_mg != null ? `${profile.dry_total_mg.toFixed(1)} mg dry` : null;
  const exp = profile.expiration_date ? `Exp ${profile.expiration_date}` : null;
  const reconst = profile.is_reconstituted ? `Reconst ${profile.reconstitution_date ?? '--'}` : null;

  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground/50">
          {profile.vial_mg != null && <span>{profile.vial_mg.toFixed(1)} mg vial</span>}
          {profile.reconstitution_ml != null && <span>{profile.reconstitution_ml.toFixed(1)} ml</span>}
          {profile.syringe_units_per_ml != null && <span>{profile.syringe_units_per_ml} u/ml</span>}
          {reconst && <span>{reconst}</span>}
          {exp && <span>{exp}</span>}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <StatusDot value={profile.status ?? null} />
        <div className="mt-2 space-y-1">
          {remaining && (
            <p className="text-sm font-semibold tabular-nums text-foreground/80">{remaining}</p>
          )}
          {!remaining && dry && (
            <p className="text-sm font-semibold tabular-nums text-foreground/70">{dry}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TreatmentsProfilePage() {
  const profilesQuery = useQuery({
    queryKey: ['treatment-profiles'],
    queryFn: () => fetchTreatmentProfiles(),
  });

  const { peptides = [], medications = [], supplements = [], other = [] } = profilesQuery.data?.data || {};
  const isLoading = profilesQuery.isLoading;

  const latestProfileTime = useMemo(() => {
    const all = [...peptides, ...medications, ...supplements, ...other];
    const times = all.map((p) => new Date(p.time).getTime()).filter((t) => Number.isFinite(t));
    if (!times.length) return null;
    return new Date(Math.max(...times));
  }, [peptides, medications, supplements, other]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
        <PageDateHeader title="Treatment Profiles" />
        <div className="min-h-0 flex-1 overflow-auto pr-1">
          <TreatmentsProfileSkeleton />
        </div>
      </div>
    );
  }

  const totalTreatments = peptides.length + medications.length + supplements.length + other.length;

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in duration-300">
      <PageDateHeader title="Treatment Profiles" />
      <div className="min-h-0 flex flex-1 flex-col gap-6 overflow-auto pr-1">
        <div>
          <p className="section-title-sm">Treatment Profiles</p>
          <p className="text-xs text-foreground/50 mt-1">
            Latest profile snapshot per treatment
            {latestProfileTime ? ` · Updated ${latestProfileTime.toLocaleString()}` : ''}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="relative flex min-h-0 flex-col overflow-hidden">
            <span
              className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
              style={{ background: 'linear-gradient(90deg, hsl(var(--metric-hrv)) 0%, transparent 50%)' }}
            />
            <div className="card-header horizontal">
              <div>
                <p className="section-title-sm">Peptides</p>
                <p className="section-subtitle mt-1">{peptides.length} in profile</p>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
              {peptides.length > 0 ? (
                peptides.map((p) => (
                  <ProfileLine key={`${p.treatment_name}-${p.status ?? 'unknown'}`} profile={p} />
                ))
              ) : (
                <p className="text-sm text-foreground/40 italic">No peptides added</p>
              )}
            </div>
          </Card>

          <Card className="relative flex min-h-0 flex-col overflow-hidden">
            <span
              className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
              style={{ background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, transparent 50%)' }}
            />
            <div className="card-header horizontal">
              <div>
                <p className="section-title-sm">Medications</p>
                <p className="section-subtitle mt-1">{medications.length} in profile</p>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
              {medications.length > 0 ? (
                medications.map((p) => (
                  <ProfileLine key={`${p.treatment_name}-${p.status ?? 'unknown'}`} profile={p} />
                ))
              ) : (
                <p className="text-sm text-foreground/40 italic">No medications added</p>
              )}
            </div>
          </Card>

          <Card className="relative flex min-h-0 flex-col overflow-hidden">
            <span
              className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
              style={{ background: 'linear-gradient(90deg, hsl(var(--strain)) 0%, transparent 50%)' }}
            />
            <div className="card-header horizontal">
              <div>
                <p className="section-title-sm">Supplements</p>
                <p className="section-subtitle mt-1">{supplements.length} in profile</p>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
              {supplements.length > 0 ? (
                supplements.map((p) => (
                  <ProfileLine key={`${p.treatment_name}-${p.status ?? 'unknown'}`} profile={p} />
                ))
              ) : (
                <p className="text-sm text-foreground/40 italic">No supplements added</p>
              )}
            </div>
          </Card>
        </div>

        {other.length > 0 && (
          <Card className="relative flex min-h-0 flex-col overflow-hidden">
            <div className="card-header horizontal">
              <div>
                <p className="section-title-sm">Other</p>
                <p className="section-subtitle mt-1">{other.length} unclassified</p>
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              {other.map((p) => (
                <ProfileLine key={`${p.treatment_name}-${p.status ?? 'unknown'}`} profile={p} />
              ))}
            </div>
          </Card>
        )}

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold text-foreground">Total Treatments</p>
              <p className="text-sm text-foreground/50">All treatments in your profile</p>
            </div>
            <div className="text-3xl font-bold text-primary">{totalTreatments}</div>
          </div>
        </Card>
      </div>
    </div>
  );
}
