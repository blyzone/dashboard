'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Annotation } from '@/lib/types';

async function fetchAnnotations(date: string) {
  const response = await fetch(`/api/annotations?date=${date}`);
  if (!response.ok) return [];
  const json = await response.json();
  return json.data as Annotation[];
}

async function createAnnotation(payload: Annotation) {
  const response = await fetch('/api/annotations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error('Failed to save annotation');
  return response.json();
}

type AnnotationsPanelProps = {
  date: Date;
};

export function AnnotationsPanel({ date }: AnnotationsPanelProps) {
  const dateKey = format(date, 'yyyy-MM-dd');
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');

  const { data = [], isLoading } = useQuery({
    queryKey: ['annotations', dateKey],
    queryFn: () => fetchAnnotations(dateKey),
  });

  const mutation = useMutation({
    mutationFn: createAnnotation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['annotations', dateKey] });
      setNote('');
      setTags('');
    },
  });

  return (
    <Card>
      <CardContent className="space-y-4">
        <div>
          <p className="section-title-sm">Body Observation</p>
          <p className="section-subtitle">Observe sensations, taking the means, or activity notes.</p>
        </div>
        <div className="space-y-4">
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note about sensations, taking the means, or activities..."
          />
          <Input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="Tags (comma separated)"
          />
          <Button
            onClick={() =>
              mutation.mutate({
                date: dateKey,
                note,
                tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
              })
            }
            disabled={!note || mutation.isPending}
          >
            {mutation.isPending ? 'Saving...' : 'Save reflection'}
          </Button>
        </div>
        <div className="space-y-3">
          {isLoading ? (
            <p className="text-sm text-foreground/60">Loading annotations...</p>
          ) : data.length ? (
            data.map((item, index) => (
              <div key={`${item.time ?? index}`} className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
                <p className="text-[14px] text-foreground">{item.note}</p>
                <div className="mt-2 text-sm text-foreground/60">
                  {item.tags?.length ? `Tags: ${item.tags.join(', ')}` : 'No tags'}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-foreground/60">No annotations for this day yet.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
