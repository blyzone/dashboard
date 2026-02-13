'use client';

import { Card } from '@/components/ui/card';
import { MessageSquare, Tag, CircleDot } from 'lucide-react';
import { format, subDays } from 'date-fns';
import type { Annotation } from '@/lib/types';

interface QuestionnaireEntry {
  time: string;
  source: string | null;
  answers: Record<string, string>;
}

interface NotesDisplayProps {
  annotations: Annotation[] | null;
  questionnaireData: QuestionnaireEntry[] | null;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  selectedDate: Date;
}

// Define the mapping of question IDs to readable labels
const QUESTION_LABELS: Record<string, string> = {
  'q_burning': 'Burning Sensations',
  'q_tingling': 'Tingling Sensations',
  'q_numbness': 'Numbness',
  'q_temp_sensitivity': 'Temperature Sensitivity',
  'brain_fog': 'Brain Fog',
  'breathing_swallowing': 'Breathing/Swallowing',
  'energy_pem': 'Energy/PEM',
  'feeling_comparison': 'Feeling Comparison',
  'mental_state': 'Mental State',
  'pain_nerve': 'Nerve Pain',
  'pots_dizziness': 'POTS/Dizziness',
  'recovery_sense': 'Recovery Sense',
  'tinnitus': 'Tinnitus',
  'q_zone_head_face': 'Head/Face Zone',
  'q_zone_upper_limbs': 'Upper Limbs Zone',
  'q_zone_chest_upper_back': 'Chest/Upper Back Zone',
  'q_zone_abdomen_lower_back': 'Abdomen/Lower Back Zone',
  'q_zone_groin_hips': 'Groin/Hips Zone',
  'q_zone_lower_limbs': 'Lower Limbs Zone',
  'q_zone_whole_body': 'Whole Body Zone',
  'optional_note': 'Additional Notes',
};

export function NotesDisplay({ 
  annotations, 
  questionnaireData,
  isLoading = false, 
  isError = false, 
  errorMessage 
}: NotesDisplayProps) {
  if (isLoading) {
    return (
      <Card>
        <div className="p-4 border-b border-white/10">
          <h3 className="font-semibold text-white">Daily Notes</h3>
          <p className="text-sm text-foreground/60">Your recorded observations</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-foreground/60">Loading notes...</p>
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <div className="p-4 border-b border-white/10">
          <h3 className="font-semibold text-white">Daily Notes</h3>
          <p className="text-sm text-foreground/60">Your recorded observations</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-red-400">Error loading notes: {errorMessage || 'Unknown error'}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="p-4 border-b border-white/10">
        <h3 className="font-semibold text-white">Daily Notes</h3>
        <p className="text-sm text-foreground/60">Your recorded observations</p>
      </div>
      <div className="p-4 space-y-4">
        {/* Questionnaire Data (Symptom Notes) - Better/Worse compared to yesterday at the top, then Recovery */}
        {questionnaireData && questionnaireData.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground/80">Symptom Check-in</h4>
            {questionnaireData.map((entry, entryIndex) => {
              // Extract only the recovery and feeling comparison answers
              const recoveryAnswer = entry.answers['recovery_sense'] || null;
              const feelingAnswer = entry.answers['feeling_comparison'] || null;
              
              // Only show if at least one of these answers exists
              if (!recoveryAnswer && !feelingAnswer) return null;
              
              return (
                <div key={entryIndex} className="border-l-2 border-blue-400/30 pl-3 py-1">
                  <div className="flex items-center gap-2 mb-1">
                    <CircleDot className="h-3 w-3 text-blue-400" />
                    <span className="text-xs text-foreground/60">
                      {entry.time ? format(new Date(entry.time), 'HH:mm') : 'Time unknown'}
                    </span>
                  </div>
                  <div className="space-y-1 ml-1">
                    {/* Better/Worse compared to yesterday at the top */}
                    {feelingAnswer && feelingAnswer.toLowerCase() !== 'skipped' && feelingAnswer.trim() && (
                      <div className="text-sm">
                        <span className="text-foreground/60">Better/Worse than yesterday:</span>{' '}
                        <span className="text-foreground/90">{feelingAnswer}</span>
                      </div>
                    )}
                    {/* Recovery underneath */}
                    {recoveryAnswer && recoveryAnswer.toLowerCase() !== 'skipped' && recoveryAnswer.trim() && (
                      <div className="text-sm">
                        <span className="text-foreground/60">Recovery:</span>{' '}
                        <span className="text-foreground/90">{recoveryAnswer}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Traditional Annotations */}
        {annotations && annotations.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground/80">Manual Notes</h4>
            {annotations.map((annotation, index) => (
              <div key={index} className="border-l-2 border-white/20 pl-3 py-1">
                <div className="flex items-center gap-2 mb-1">
                  <MessageSquare className="h-3 w-3 text-foreground/50" />
                  <span className="text-xs text-foreground/60">
                    {annotation.time ? format(new Date(annotation.time), 'HH:mm') : 'Time unknown'}
                  </span>
                </div>
                <p className="text-sm text-foreground/90 mb-1">{annotation.note}</p>
                {annotation.tags && annotation.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {annotation.tags.map((tag, tagIndex) => (
                      <span 
                        key={tagIndex} 
                        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-white/10 text-foreground/70"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* No data message */}
        {(!questionnaireData || questionnaireData.length === 0) && 
         (!annotations || annotations.length === 0) && (
          <p className="text-sm text-foreground/60 italic">No notes or check-in data recorded for this day</p>
        )}
      </div>
    </Card>
  );
}