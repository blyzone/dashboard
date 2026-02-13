'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function ExportActions({ date, className }: { date: Date; className?: string }) {
  const [copied, setCopied] = useState(false);
  const dateKey = format(date, 'yyyy-MM-dd');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className={cn('h-full', className)}>
      <CardContent className="flex h-full flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="section-title-sm">Export & Share</p>
          <p className="section-subtitle">Generate reports for clinicians or caregivers.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Button
            asChild
            variant="outline"
            className="border-[hsl(var(--border))] bg-[hsl(var(--muted))] text-foreground hover:text-foreground hover:bg-[hsl(var(--accent))]"
          >
            <a href={`/api/export/pdf/${dateKey}`}>Export PDF</a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-[hsl(var(--border))] bg-[hsl(var(--muted))] text-foreground hover:text-foreground hover:bg-[hsl(var(--accent))]"
          >
            <a href={`/api/export/csv/${dateKey}`}>Export CSV</a>
          </Button>
          <Button
            variant="secondary"
            onClick={handleCopy}
            className="bg-[hsl(var(--muted))] text-foreground hover:bg-[hsl(var(--accent))]"
          >
            {copied ? 'Link copied' : 'Copy share link'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
