import type {
  HeartRatePoint,
  StepsPoint,
  HrvIntradayPoint,
  HrvSummary,
  SleepSession,
  SleepStageEvent,
  SleepStageSummary,
  Spo2Point,
  TemperaturePoint,
  DailySummary,
  TrendPoint,
  NeuropathyZonePoint,
  NeuropathyDailySummary,
  TreatmentLog,
  TreatmentProfileSnapshot,
} from './types';

type SleepResponse = {
  session: SleepSession | null;
  stageSummary: SleepStageSummary[];
  stageEvents: SleepStageEvent[];
};

type HrvResponse = {
  summary: HrvSummary | null;
  intraday: HrvIntradayPoint[];
};

type NeuropathyResponse = {
  zones: NeuropathyZonePoint[];
  daily: NeuropathyDailySummary | null;
};

type SummaryWithNeuropathy = DailySummary & {
  neuropathy?: NeuropathyResponse;
};

const DEFAULT_REQUEST_TIMEOUT_MS = 12_000;

async function fetchJson<T>(url: string, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`Request timed out: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch data (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function fetchHeartRate(date: string) {
  return fetchJson<{ data: HeartRatePoint[] }>(`/api/health-data/heart-rate/${date}`);
}

export function fetchSteps(date: string) {
  return fetchJson<{ data: StepsPoint[] }>(`/api/health-data/steps/${date}`);
}

export function fetchHrv(date: string) {
  return fetchJson<HrvResponse>(`/api/health-data/hrv/${date}`);
}

export function fetchSleep(date: string) {
  return fetchJson<SleepResponse>(`/api/health-data/sleep/${date}`);
}

export function fetchSpo2(date: string) {
  return fetchJson<{ data: Spo2Point[] }>(`/api/health-data/spo2/${date}`);
}

export function fetchTemperature(date: string) {
  return fetchJson<{ data: TemperaturePoint[] }>(`/api/health-data/temperature/${date}`);
}

export function fetchNeuropathy(date: string) {
  return fetchJson<SummaryWithNeuropathy>(
    `/api/health-data/summary/${date}?include=neuropathy`,
  ).then((data) => data.neuropathy ?? { zones: [], daily: null });
}

export function fetchSummary(date: string) {
  return fetchJson<DailySummary>(`/api/health-data/summary/${date}`);
}

export function fetchSummaryFull(date: string) {
  return fetchJson<SummaryWithNeuropathy>(
    `/api/health-data/summary/${date}?include=neuropathy`,
  ).then((data) => ({
    summary: {
      date: data.date,
      averageHeartRate: data.averageHeartRate,
      restingHeartRate: data.restingHeartRate,
      totalSteps: data.totalSteps,
      sleepScore: data.sleepScore,
      hrvRmssd: data.hrvRmssd,
      spo2Average: data.spo2Average,
      activeMinutes: data.activeMinutes,
    } as DailySummary,
    neuropathy: data.neuropathy ?? { zones: [], daily: null },
  }));
}

export function fetchTrends(metric: string, date: string, rangeDays?: number) {
  const rangeParam = rangeDays ? `&range=${rangeDays}` : '';
  return fetchJson<{ data: TrendPoint[] }>(
    `/api/health-data/trends/${metric}?date=${date}${rangeParam}`,
  );
}

export function fetchDevices() {
  return fetchJson<{
    charge6: {
      deviceId: string | null;
      deviceVersion: string | null;
      deviceType: string | null;
      battery: string | null;
      batteryLevel: number | null;
      lastSyncTime: string | null;
      time: string | null;
    } | null;
    mobileTrack: {
      deviceId: string | null;
      deviceVersion: string | null;
      deviceType: string | null;
      battery: string | null;
      batteryLevel: number | null;
      lastSyncTime: string | null;
      time: string | null;
    } | null;
  }>(`/api/health-data/devices`);
}

export function fetchSyncStatus() {
  return fetchJson<{
    sync: {
      lastSyncTime: string | null;
      group: string | null;
      trigger: string | null;
      points: number | null;
      date: string | null;
      success: boolean | string | null;
    } | null;
  }>(`/api/health-data/sync-status`);
}

export function fetchTreatments(date: string) {
  return fetchJson<{ data: TreatmentLog[] }>(`/api/health-data/treatments/${date}`);
}

export function fetchTreatmentInventory(date: string) {
  return fetchJson<{ data: TreatmentLog[] }>(
    `/api/health-data/treatments/inventory?date=${date}`,
  );
}

export function fetchTreatmentProfiles(date?: string) {
  const dateParam = date ? `?date=${encodeURIComponent(date)}` : '';
  return fetchJson<{
    data: {
      peptides: TreatmentProfileSnapshot[];
      medications: TreatmentProfileSnapshot[];
      supplements: TreatmentProfileSnapshot[];
      other: TreatmentProfileSnapshot[];
    };
  }>(`/api/health-data/treatments/profiles${dateParam}`);
}

export function fetchAnnotations(date: string) {
  return fetchJson<{ data: any[] }>(`/api/annotations?date=${date}`);
}

export function fetchQuestionnaireData(date: string) {
  return fetchJson<{ data: any[] }>(`/api/questionnaire?date=${date}`);
}
