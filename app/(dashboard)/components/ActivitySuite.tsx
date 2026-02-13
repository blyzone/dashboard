'use client';

import { HeartRateChart } from './charts/HeartRateChart';
import { StepsChart } from './charts/StepsChart';
import type { HeartRatePoint, StepsPoint } from '@/lib/types';
import type { AdaptiveStepsPlan } from '@/lib/adaptive-steps';

type ActivitySuiteProps = {
  heartRateData: HeartRatePoint[];
  stepsData: StepsPoint[];
  adaptiveStepsPlan?: AdaptiveStepsPlan | null;
};

export function ActivitySuite({ heartRateData, stepsData, adaptiveStepsPlan }: ActivitySuiteProps) {
  return (
    <div className="grid h-full min-h-0 grid-rows-2 gap-2">
      <HeartRateChart data={heartRateData} />
      <StepsChart data={stepsData} adaptivePlan={adaptiveStepsPlan ?? null} />
    </div>
  );
}
