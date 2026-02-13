'use client';

import { useMemo } from 'react';
import { differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';
import { useQuery } from '@tanstack/react-query';

import { fetchTreatmentInventory, fetchTreatmentProfiles, fetchTreatments } from '@/lib/health-data';
import type { TreatmentLog, TreatmentProfileSnapshot } from '@/lib/types';
import {
  type TreatmentEntity,
  LOW_STOCK_THRESHOLD_PCT,
  EXPIRING_SOON_DAYS,
  TYPE_LABELS,
  TYPE_ORDER,
  formatName,
  formatTreatmentDisplayName,
  getAccent,
  getActivePct,
  shouldShowExpiration,
} from '@/lib/treatment-utils';

export function useTreatmentEntities(selectedDate: Date) {
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  const treatmentsQuery = useQuery({
    queryKey: ['treatments', dateKey],
    queryFn: () => fetchTreatments(dateKey),
  });

  const inventoryQuery = useQuery({
    queryKey: ['treatments-inventory', dateKey],
    queryFn: () => fetchTreatmentInventory(dateKey),
  });

  const profilesQuery = useQuery({
    queryKey: ['treatment-profiles', dateKey],
    queryFn: () => fetchTreatmentProfiles(dateKey),
  });

  const rows: TreatmentLog[] = treatmentsQuery.data?.data ?? [];
  const inventoryRaw: TreatmentLog[] = inventoryQuery.data?.data ?? [];
  const profilesBuckets = profilesQuery.data?.data ?? null;
  const isLoading = treatmentsQuery.isLoading || inventoryQuery.isLoading || profilesQuery.isLoading;
  const isError = treatmentsQuery.isError || inventoryQuery.isError || profilesQuery.isError;

  const inventoryByName = useMemo(() => {
    const map = new Map<string, TreatmentLog>();
    for (const row of inventoryRaw) {
      if (!row.treatment_name) continue;
      map.set(row.treatment_name, row);
    }
    return map;
  }, [inventoryRaw]);

  const logsByName = useMemo(() => {
    const map = new Map<string, TreatmentLog[]>();
    for (const row of rows) {
      if (!row.treatment_name) continue;
      const list = map.get(row.treatment_name) ?? [];
      list.push(row);
      map.set(row.treatment_name, list);
    }
    for (const [k, list] of map.entries()) {
      map.set(
        k,
        [...list].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()),
      );
    }
    return map;
  }, [rows]);

  const entities: TreatmentEntity[] = useMemo(() => {
    const byName = new Map<string, TreatmentEntity>();

    const upsert = (name: string, partial: Partial<TreatmentEntity>) => {
      const existing = byName.get(name);
      if (existing) {
        byName.set(name, { ...existing, ...partial });
        return;
      }
      const treatment_type = partial.treatment_type ?? 'other';
      byName.set(name, {
        treatment_name: name,
        display_name: partial.display_name ?? formatName(name),
        treatment_type,
        accent: getAccent(treatment_type),
        active: partial.active ?? null,
        dry: partial.dry ?? null,
        inventory: partial.inventory ?? null,
        todayLogs: partial.todayLogs ?? [],
        lowStock: partial.lowStock ?? false,
        expiringSoon: partial.expiringSoon ?? false,
      });
    };

    if (profilesBuckets) {
      const all = [
        ...(profilesBuckets.peptides ?? []),
        ...(profilesBuckets.medications ?? []),
        ...(profilesBuckets.supplements ?? []),
        ...(profilesBuckets.other ?? []),
      ];

      const profilesByTreatment = new Map<string, TreatmentProfileSnapshot[]>();
      for (const p of all) {
        if (!p.treatment_name) continue;
        const list = profilesByTreatment.get(p.treatment_name) ?? [];
        list.push(p);
        profilesByTreatment.set(p.treatment_name, list);
      }

      for (const [name, list] of profilesByTreatment.entries()) {
        const active = list.find((p) => (p.status ?? '').toLowerCase() === 'active') ?? null;
        const dry = list.find((p) => (p.status ?? '').toLowerCase() === 'dry_stock') ?? null;
        const any = active ?? dry ?? list[0]!;

        upsert(name, {
          display_name: formatTreatmentDisplayName(any.display_name ?? any.treatment_name, any.treatment_type),
          treatment_type: any.treatment_type ?? 'other',
          active,
          dry,
        });
      }
    }

    for (const [name, list] of logsByName.entries()) {
      const first = list[0] ?? null;
      upsert(name, {
        display_name: formatTreatmentDisplayName(name, first?.treatment_type),
        treatment_type: first?.treatment_type ?? 'other',
        todayLogs: list,
      });
    }

    for (const [name, inv] of inventoryByName.entries()) {
      upsert(name, {
        display_name: formatTreatmentDisplayName(name, inv.treatment_type),
        treatment_type: inv.treatment_type ?? 'other',
        inventory: inv,
      });
    }

    const result: TreatmentEntity[] = [];
    for (const entity of byName.values()) {
      const pct = getActivePct(entity.active, entity.inventory);
      const lowStock = pct != null ? pct <= LOW_STOCK_THRESHOLD_PCT : false;

      let expiringSoon = false;
      const exp = entity.active?.expiration_date;
      if (exp && shouldShowExpiration(entity, selectedDate)) {
        try {
          const days = differenceInCalendarDays(startOfDay(parseISO(exp)), startOfDay(selectedDate));
          expiringSoon = Number.isFinite(days) && days >= 0 && days <= EXPIRING_SOON_DAYS;
        } catch {
          expiringSoon = false;
        }
      }

      const accent = getAccent(entity.treatment_type);
      result.push({ ...entity, accent, lowStock, expiringSoon });
    }

    return result.sort((a, b) => {
      const aUrgent = Number(a.lowStock || a.expiringSoon);
      const bUrgent = Number(b.lowStock || b.expiringSoon);
      if (aUrgent !== bUrgent) return bUrgent - aUrgent;

      const aLogged = Number(a.todayLogs.length > 0);
      const bLogged = Number(b.todayLogs.length > 0);
      if (aLogged !== bLogged) return bLogged - aLogged;

      return a.display_name.localeCompare(b.display_name);
    });
  }, [inventoryByName, logsByName, profilesBuckets, selectedDate]);

  const groupedEntities = useMemo(() => {
    const groups: { type: string; label: string; items: TreatmentEntity[] }[] = [];
    for (const typeKey of TYPE_ORDER) {
      const items = entities.filter(
        (e) => (e.treatment_type?.trim().toLowerCase() || 'other') === typeKey,
      );
      if (items.length > 0) {
        groups.push({ type: typeKey, label: TYPE_LABELS[typeKey] ?? 'Other', items });
      }
    }
    return groups;
  }, [entities]);

  return { entities, groupedEntities, isLoading, isError };
}
