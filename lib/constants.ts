// Health Metrics Threshold Constants
export const HEALTH_THRESHOLDS = {
  // Sleep Score
  SLEEP_SCORE_EXCELLENT: 80,
  SLEEP_SCORE_GOOD: 70,
  
  // HRV (Heart Rate Variability)
  HRV_RECOVERY_THRESHOLD: 30, // Below this indicates preservation needed
  HRV_SIGNIFICANT_CHANGE: 10, // Change that triggers insights
  
  // Heart Rate
  HEART_RATE_ELEVATED_THRESHOLD: 95, // Above this is considered elevated
  
  // SpO2 (Blood Oxygen Saturation)
  SPO2_LOW_THRESHOLD: 93, // Below this is concerning
  SPO2_SIGNIFICANT_CHANGE: 2, // Change that triggers insights
  
  // Steps
  STEPS_MINIMAL_THRESHOLD: 4000, // Below this is minimal movement
  STEPS_ACTIVE_THRESHOLD: 12000, // Above this is active day
  STEPS_SIGNIFICANT_CHANGE_PERCENT: 25, // Percent change that triggers insights
  
  // Neuropathy Pain
  NEUROPATHY_PAIN_HIGH: 7, // High pain level
  NEUROPATHY_PAIN_MODERATE: 4, // Moderate pain level
  NEUROPATHY_PAIN_REGION_COUNT_HIGH: 4, // High number of affected regions
  NEUROPATHY_PAIN_SIGNIFICANT_CHANGE: 1.5, // Change that triggers insights
  
  // Temperature
  TEMPERATURE_SHIFT_THRESHOLD: 0.5, // Absolute value that triggers insights
  
  // Sleep Stage Thresholds
  NEUROPATHY_BURNING_HIGH: 7, // High burning sensation rating
  NEUROPATHY_TINGLING_HIGH: 7, // High tingling sensation rating
};