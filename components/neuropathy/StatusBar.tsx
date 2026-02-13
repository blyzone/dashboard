import { format } from 'date-fns';

interface StatusBarProps {
  overallPain: number | null;
  zones: any[]; // Using any for simplicity since we only need the length
  avgIntensity: number | null;
  time: string | null;
}

export function StatusBar({ overallPain, zones, avgIntensity, time }: StatusBarProps) {
  const checkInTime = time ? format(new Date(time), 'HH:mm') : '--:--';

  return (
    <div className="absolute bottom-6 left-1/2 z-20 w-[min(900px,92%)] -translate-x-1/2">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-full border border-foreground/10 bg-card/60 px-6 py-3 text-xs uppercase tracking-[0.25em] text-foreground/60 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="text-xs">Overall Pain</span>
          <span className="font-mono text-sm text-foreground/90">{overallPain?.toFixed(0) ?? '--'}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs">Avg Intensity</span>
          <span className="font-mono text-sm text-foreground/90">{avgIntensity?.toFixed(1) ?? '--'}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs">Check-in</span>
          <span className="font-mono text-sm text-foreground/90">{checkInTime}</span>
        </div>
      </div>
    </div>
  );
}