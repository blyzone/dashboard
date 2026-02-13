import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function TreatmentsSkeleton() {
  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-2 lg:grid-cols-[1fr,320px]">
      <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto">
        {/* Peptides skeleton */}
        <div className="min-h-0 space-y-2">
          <Skeleton className="h-3 w-24 ml-1" />
          <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="relative overflow-hidden rounded-2xl border-white/[0.08] p-0">
                <div className="px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-2 w-2 rounded-full" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <div className="text-right">
                      <Skeleton className="h-5 w-10 ml-auto" />
                      <Skeleton className="mt-1 h-2 w-12 ml-auto" />
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <div key={j} className="rounded-lg bg-white/[0.03] border border-white/[0.04] px-2.5 py-1.5">
                        <Skeleton className="h-2 w-10" />
                        <Skeleton className="mt-1 h-3 w-14" />
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Meds & Vitamins skeleton */}
        {Array.from({ length: 2 }).map((_, section) => (
          <div key={section} className="min-h-0 space-y-2">
            <Skeleton className="h-3 w-20 ml-1" />
            <div className="grid gap-2 grid-cols-1 lg:grid-cols-2">
              {Array.from({ length: 4 }).map((__, i) => (
                <Card key={i} className="relative overflow-hidden rounded-2xl border-white/[0.08] p-0">
                  <div className="flex items-center gap-3 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Skeleton className="h-1.5 w-1.5 rounded-full shrink-0" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <div className="flex-1" />
                    <div className="hidden sm:flex items-center gap-1">
                      {Array.from({ length: 4 }).map((___, k) => (
                        <div key={k} className="rounded-md bg-white/[0.03] border border-white/[0.04] px-2.5 py-1">
                          <Skeleton className="h-2 w-8 mx-auto" />
                          <Skeleton className="mt-0.5 h-3 w-10 mx-auto" />
                        </div>
                      ))}
                    </div>
                    <div className="text-right">
                      <Skeleton className="h-4 w-8 ml-auto" />
                      <Skeleton className="mt-1 h-2 w-10 ml-auto" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Right panel skeleton */}
      <Card className="min-h-0 overflow-hidden border-white/[0.08]">
        <div className="px-5 py-3 border-b border-white/[0.06]">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-2 h-3 w-28" />
        </div>
        <div className="px-4 py-3 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl px-3 py-2 border border-white/[0.04] bg-white/[0.025]">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-2/3" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
