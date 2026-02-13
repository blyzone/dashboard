export type HeartRatePoint = {
  time: string;
  heart_rate: number;
};

export type StepsPoint = {
  time: string;
  steps: number;
  // Optional derived fields when computed server-side (InfluxDB SQL).
  activeValue?: number | null;
  lowValue?: number | null;
  cumulative_active?: number | null;
};

export type SleepSession = {
  time: string;
  duration: number;
  efficiency_percent: number;
  minutes_Asleep: number;
  minutes_Awake: number;
  minutes_ToFallAsleep: number;
  minutes_AfterWakeup: number;
  timeInBed: number;
  sleep_log_id: string;
};

export type SleepStageSummary = {
  time: string;
  stage: 'deep' | 'light' | 'rem' | 'wake';
  total_minutes: number;
  count: number;
  sleep_log_id: string;
};

export type SleepStageEvent = {
  time: string;
  stage: 'deep' | 'light' | 'rem' | 'wake';
  duration_seconds: number;
  sleep_log_id: string;
};

export type HrvSummary = {
  time: string;
  rmssd_nightly: number;
  rmssd_count: number;
  date: string;
};

export type HrvIntradayPoint = {
  time: string;
  rmssd: number;
  coverage: number;
  hf_power: number;
  lf_power: number;
  date: string;
};

export type Spo2Point = {
  time: string;
  spo2_percentage: number;
  date: string;
};

export type TemperaturePoint = {
  time: string;
  nightly_relative_temperature: number;
  date: string;
};

export type NeuropathyZonePoint = {
  time: string;
  zone: string;
  intensity: number;
  date: string;
};

export type NeuropathyDailySummary = {
  time: string;
  date: string;
  overall_pain: number | null;
  burning: number | null;
  tingling: number | null;
  numbness: number | null;
  temp_sensitivity: number | null;
  fatigue: number | null;
  brain_fog?: string | null;
  breathing_swallowing?: string | null;
  energy_pem?: string | null;
  feeling_comparison?: string | null;
  mental_state?: string | null;
  pain_nerve?: string | null;
  pots_dizziness?: string | null;
  recovery_sense?: string | null;
  tinnitus?: string | null;
  avg_intensity?: number | null;
  max_intensity?: number | null;
  region_count?: number | null;
  trigger?: string | null;
  notes?: string | null;
};

export type DailySummary = {
  date: string;
  averageHeartRate: number | null;
  restingHeartRate: number | null;
  totalSteps: number | null;
  sleepScore: number | null;
  hrvRmssd: number | null;
  spo2Average: number | null;
  activeMinutes: number | null;
};

export type TrendPoint = {
  date: string;
  value: number;
};

export type TreatmentLog = {
  time: string;
  treatment_name: string;
  treatment_type: string;
  dosage: string | null;
  date?: string | null;
  dose_unit?: string | null;
  mg_amount?: number | null;
  vial_mg?: number | null;
  reconstitution_ml?: number | null;
  stock_remaining_mg?: number | null;
  route?: string | null;
  status?: string | null;
  user_id?: string | null;
  source?: string | null;
};

export type TreatmentProfileSnapshot = {
  time: string;
  treatment_name: string;
  treatment_type: string;
  display_name?: string | null;
  status?: string | null;
  source?: string | null;
  user_id?: string | null;
  last_log_time?: string | number | null;
  dry_vials_count?: number | null;
  dry_total_mg?: number | null;
  vial_mg?: number | null;
  reconstitution_ml?: number | null;
  syringe_units_per_ml?: number | null;
  remaining_mg?: number | null;
  expiration_date?: string | null;
  is_reconstituted?: number | null;
  reconstitution_date?: string | null;
};

export type Annotation = {
  id?: string;
  date: string;
  time?: string;
  note: string;
  tags: string[];
};
