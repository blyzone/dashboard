# `fit.py` (Fitbit -> InfluxDB3 Sync) Documentation

This document describes what `/home/bly/Bureaublad/sfn/fit.py` does: configuration, runtime behavior, API calls, Influx measurements written, and scheduling.

## Purpose

`fit.py` runs a production-style sync service that:

- Reads Fitbit OAuth credentials + an existing refresh token from disk.
- Calls the Fitbit Web API for a set of daily and intraday endpoints.
- Converts Fitbit JSON payloads into InfluxDB v3 `Point`s.
- Writes those points to InfluxDB 3 Enterprise.
- Emits a `fitbit_sync_events` measurement per sync run (success/failure + points count).

## Configuration

Configuration is loaded by `Config` (Pydantic `BaseSettings`) from `./.env` (relative to where you run the script).

Required environment variables:

- `FITBIT_CLIENT_ID`
- `FITBIT_CLIENT_SECRET`
- `INFLUXDB_DATABASE`
- `INFLUXDB_V3_ACCESS_TOKEN`

Common optional environment variables (with defaults in `fit.py`):

- `FITBIT_TOKEN_DIR` (default `./tokens`)
- `INFLUXDB_HOST` (default `http://localhost`)
- `INFLUXDB_PORT` (default `8181`)
- `SYNC_SLEEP_TIME` (default `09:00`)
- `SYNC_INTRADAY_INTERVAL_MINUTES` (default `15`)
- `SYNC_ENABLE_SLEEP_SYNC` (default `true`)
- `SYNC_ENABLE_INTRADAY_SYNC` (default `true`)
- `SYNC_BACKFILL_DAYS` (default `0`)
- `FALLBACK_TIMEZONE` (default `Europe/Brussels`)
- Retry/timeouts: `API_MAX_RETRIES`, `API_TIMEOUT_SECONDS`, `API_RETRY_BACKOFF_FACTOR`, `API_RATE_LIMIT_DEFAULT_WAIT_SECONDS`
- Circuit breaker: `CB_MAX_FAILURES`, `CB_RESET_MINUTES`
- Concurrency: `SEMAPHORE_SLEEP`, `SEMAPHORE_INTRADAY`

## OAuth Tokens (How Auth Works)

`fit.py` implements refresh-token handling only.

- Tokens are stored at: `<FITBIT_TOKEN_DIR>/fitbit_tokens.json`.
- The script will:
  - load the token file,
  - check `expires_at`,
  - refresh via `POST https://api.fitbit.com/oauth2/token` when needed,
  - atomically rewrite the token file (file-locked, temp file + replace).
- If the token file does not exist or contains an invalid refresh token, sync cannot proceed.

## Fitbit API Calls

The Fitbit endpoints are defined in `FitbitClient`:

Sleep group endpoints (`SLEEP_ENDPOINTS`):

- `sleep`: `.../sleep/date/{date}.json`
- `hrv_intraday`: `.../hrv/date/{date}/all.json`
- `spo2_intraday`: `.../spo2/date/{date}/all.json`
- `temperature_skin`: `.../temp/skin/date/{date}.json`
- `breathing_rate`: `.../br/date/{date}.json`
- `heart_daily_summary`: `.../activities/heart/date/{date}.json`

Intraday group endpoints (`INTRADAY_ENDPOINTS`):

- `heart_intraday`: `.../activities/heart/date/{date}/1d/1min.json`
- `steps_intraday`: `.../activities/steps/date/{date}/1d/15min.json`

Additionally:

- Profile: `.../profile.json` (used to discover timezone)
- Devices: `.../devices.json` (written during intraday sync)

### Resilience controls

`FitbitClient.call_api(...)` includes:

- Per-category circuit breakers (`sleep`, `intraday`, `profile`).
- Per-category semaphores (limits concurrent calls).
- Retries with exponential backoff.
- Rate-limit handling for `429` (waits based on `Fitbit-Rate-Limit-Reset` when available).
- Token refresh handling for `401`.
- “scope problem” handling for `403` (records failure and stops retrying for that call).

## Timezone and Timestamps

Influx points are written with UTC timestamps.

- `DataConverter._parse_timestamp(...)` attempts to interpret timestamps from Fitbit payloads.
- If timestamps are naive, the converter assumes a local timezone (`DataConverter.tz`) and converts to UTC.
- `FitbitSyncService.fetch_timezone()` attempts to set the timezone from Fitbit user profile (`user.timezone`).
- If timezone cannot be fetched/validated, `FALLBACK_TIMEZONE` is used.

## JSON -> Influx Measurements

Conversion happens in `DataConverter`. Key outputs:

- Sleep session and stages:
  - `fitbit_sleep_session`
  - `fitbit_sleep_stage_event`
  - `fitbit_sleep_stage_summary`
- HRV:
  - `fitbit_hrv_intraday`
  - `fitbit_hrv_summary`
- SpO2:
  - `fitbit_spo2_intraday`
- Skin temperature:
  - `fitbit_temperature_skin`
- Breathing rate:
  - `fitbit_breathing_rate_summary` (tagged with a sleep-stage bucket)
- Heart:
  - `fitbit_heart_intraday`
  - `fitbit_heart_daily_summary` (resting HR + minutes in zones)
- Steps:
  - `fitbit_steps_intraday`
- Devices (written during intraday sync):
  - `fitbit_devices`

Write path:

- The converter returns `List[Point]`.
- `InfluxDBWriter.write_points(...)` writes them to InfluxDB (write precision `s`).

## Sync Orchestration

`FitbitSyncService.sync_metrics(group, date, trigger)`:

1. Picks metric types based on `group`:
   - `sleep`: all keys in `SLEEP_ENDPOINTS`
   - `intraday`: all keys in `INTRADAY_ENDPOINTS`
2. Fetches all metrics concurrently with `fetch_metrics_batch(...)`.
3. Converts each payload into points using a `conversion_map`.
4. If `group == "intraday"`, additionally fetches devices and writes `fitbit_devices` points.
5. Writes all points via `InfluxDBWriter`.
6. Writes a `fitbit_sync_events` point containing:
   - tags: `group`, `trigger`
   - fields: `points`, `success`, `date`

## Scheduling

Long-running loop:

- Optional backfill (`SYNC_BACKFILL_DAYS`, capped by `BACKFILL_MAX_DAYS`).
- Fetch timezone from Fitbit profile.
- Initial sync on startup for today:
  - `sleep` (if enabled)
  - `intraday` (if enabled)
- Schedule jobs via `schedule`:
  - Intraday: every `SYNC_INTRADAY_INTERVAL_MINUTES`
  - Sleep: 4x per day at `SYNC_SLEEP_TIME`, `12:00`, `15:00`, `18:00`
    - Each sleep job syncs both yesterday and today.

## CLI / One-shot Mode

`fit.py` supports:

- `--run-once`
- `--intraday-only` (only in one-shot mode)
- `--sleep-only` (only in one-shot mode)

## Logging

Logs go to:

- stdout
- `fitbit_sync.log` (append)

## Operational Notes / Gotchas

- Initial Fitbit auth is out-of-scope for this script; you must provide the initial refresh token file yourself.
- DNS/network failures will surface as API call failures; circuit breakers can suppress further calls temporarily.
- The service writes many points per run; backfill multiplies the load (it sleeps longer between backfill days).

