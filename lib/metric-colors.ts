export type MetricKey =
  | 'heart_rate'
  | 'steps'
  | 'sleep'
  | 'hrv'
  | 'spo2'
  | 'temperature'
  | 'pain';

export type MetricColorConfig = {
  cssVar: string;
  hsl: string;
  hex: string;
  label: string;
};

export const METRIC_COLORS: Record<MetricKey, MetricColorConfig> = {
  heart_rate: {
    cssVar: '--metric-hr',
    hsl: 'hsl(var(--metric-hr))',
    hex: '#f87171',
    label: 'Heart Rate',
  },
  steps: {
    cssVar: '--metric-steps',
    hsl: 'hsl(var(--metric-steps))',
    hex: '#4ade80',
    label: 'Steps',
  },
  sleep: {
    cssVar: '--metric-sleep',
    hsl: 'hsl(var(--metric-sleep))',
    hex: '#818cf8',
    label: 'Sleep',
  },
  hrv: {
    cssVar: '--metric-hrv',
    hsl: 'hsl(var(--metric-hrv))',
    hex: '#34d399',
    label: 'HRV',
  },
  spo2: {
    cssVar: '--metric-spo2',
    hsl: 'hsl(var(--metric-spo2))',
    hex: '#38bdf8',
    label: 'SpO2',
  },
  temperature: {
    cssVar: '--metric-temp',
    hsl: 'hsl(var(--metric-temp))',
    hex: '#fbbf24',
    label: 'Temperature',
  },
  pain: {
    cssVar: '--metric-pain',
    hsl: 'hsl(var(--metric-pain))',
    hex: '#fb923c',
    label: 'Pain',
  },
};

/** Returns gradient stop configs for Recharts <linearGradient> */
export function metricGradientStops(key: MetricKey) {
  const color = METRIC_COLORS[key].hsl;
  return {
    id: `metric-gradient-${key}`,
    color,
    stops: [
      { offset: '0%', opacity: 0.25 },
      { offset: '100%', opacity: 0 },
    ],
  };
}

/** Returns the CSS var string for a metric key (for inline styles) */
export function metricHsl(key: MetricKey) {
  return METRIC_COLORS[key].hsl;
}

/** Returns the CSS variable name for a metric key */
export function metricCssVar(key: MetricKey) {
  return METRIC_COLORS[key].cssVar;
}
