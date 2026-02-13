'use client';

interface ChartPlaceholderProps {
  title: string;
}

export function ChartPlaceholder({ title }: ChartPlaceholderProps) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center p-6">
      <div className="bg-gradient-to-br from-muted/50 to-muted/30 rounded-2xl p-6 mb-6 border border-border/30 backdrop-blur-sm">
        <div className="bg-gradient-to-br from-foreground/10 to-foreground/5 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
        </div>
      </div>
      <h3 className="text-lg font-semibold text-foreground tracking-tight">{title}</h3>
      <p className="text-sm text-foreground/60 mt-2 max-w-xs leading-relaxed">
        Detailed visualization of your health metrics over time will appear here
      </p>
    </div>
  );
}