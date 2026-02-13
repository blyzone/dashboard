# Neuropathy Bot Documentation

This document describes the Telegram “neuropathy bot” under `/home/bly/Bureaublad/sfn/neuropathy_bot`: how it runs, what it asks, what it stores, and how the dashboard reads the data.

## Purpose

The neuropathy bot is a single-user Telegram bot that:

- Sends a daily symptom questionnaire (neuropathy check-in).
- Sends daily reminders with snooze support.
- Tracks and logs treatments (peptides, medications, supplements), including inventory/stock and vial status.
- Writes questionnaire answers and treatment events into InfluxDB so the dashboard can query them.
- Persists bot state locally in SQLite (with optional encryption-at-rest).

Key entrypoints:

- Telegram bot: `neuropathy_bot/main.py` and `neuropathy_bot/async_bot.py`
- Optional HTTP API: `neuropathy_bot/api.py` (FastAPI, API-key protected)

## Configuration and Authorization

Config is loaded from environment via `Config.from_env()` in `neuropathy_bot/config.py`.

Hard requirements:

- `TELEGRAM_BOT_TOKEN`
- `DASHBOARD_API_KEY` (required at config-load time; used for the HTTP API auth)
- InfluxDB config:
  - `INFLUXDB_HOST` (default `http://localhost`)
  - `INFLUXDB_PORT`
  - `INFLUXDB_DATABASE`
  - `INFLUXDB_TOKEN` or `INFLUXDB_V3_ACCESS_TOKEN`

Single-user enforcement:

- Must have either:
  - `SINGLE_USER_ID`, or
  - `TELEGRAM_ALLOWED_CHAT_IDS` with exactly one chat id.
- If `SINGLE_USER_ID` is set, the allowed set must match it.

## Runtime Architecture (Telegram Path)

### Polling loop

`AsyncNeuropathyCheckinBot.run()` (`neuropathy_bot/async_bot.py`) is a long-polling loop:

- Calls `ReminderHandler.tick()` each iteration.
- Calls `TelegramClient.get_updates(...)` and dispatches:
  - messages to `handle_message_async(...)`
  - callback queries to `handle_callback_async(...)`
- Bounded concurrency:
  - uses an `asyncio.Semaphore` to limit in-flight handler work.

### Telegram client

`TelegramClient` (`neuropathy_bot/telegram_client.py`) wraps Telegram HTTP calls and provides:

- Retry/backoff for transient errors.
- Handling for “callback query too old” errors (skips answering instead of crashing).

### Router and authorization

`UpdateRouter` (`neuropathy_bot/router.py`) centralizes:

- Chat authorization checks.
- Callback validation (`validate_callback_data(...)`).
- Callback deduplication (prevents double-processing).
- Routing to handlers:
  - questionnaire
  - treatments
  - reminders (snooze)

Dedup state is persisted by `StateStore` (`neuropathy_bot/state_store.py`).

## State Storage (SQLite + Optional Encryption)

`StateStore` (`neuropathy_bot/state_store.py`) stores:

- `sessions` table: per-chat session JSON blobs (questionnaire state, treatment flow state).
- `reminders` table: `last_sent_date`, `snooze_until`.
- `dedup` and `action_dedup` tables: TTL-based dedup for callback actions.

Encryption behavior:

- If `STATE_ENCRYPTION_KEY` is set and `cryptography` is installed, session payloads are encrypted (Fernet).
- Otherwise payloads are stored plaintext and the bot logs a warning.

## Questionnaire (Daily Check-in)

### Question set and branching

The canonical definition is `neuropathy_bot/questionnaire_flow.py`.

Answer scale:

- Most questions are 0–10 multiple choice with options: `"0"` through `"10"` (strings).

Order and IDs:

1. Always first:
   - `feeling_comparison` (choice)
   - options include: “Still in the same crash”

2. Conditional crash confirmation:
   - shown only if `feeling_comparison == "🔄 Still in the same crash"`
   - `crash_confirmation` (choice)
   - options:
     - `✅ Quick confirm (same as yesterday)`
     - `🔍 Full check-in`

3. Core questions (always asked in full check-in, 8 items):
   - `energy`
   - `brain_fog`
   - `tinnitus`
   - `orthostatic`
   - `breathing`
   - `autonomic`
   - `anxiety`
   - `burden`

4. Sensory neuropathy qualities (always asked in full check-in, 5 items):
   - `q_burning`
   - `q_tingling`
   - `q_numbness`
   - `q_temp_sensitivity`
   - `q_allodynia`

5. Conditional burning “zones” (7 items):
   - only included if `q_burning >= 2`
   - `q_zone_head_face`
   - `q_zone_upper_limbs`
   - `q_zone_chest_upper_back`
   - `q_zone_abdomen_lower_back`
   - `q_zone_groin_hips`
   - `q_zone_lower_limbs`
   - `q_zone_whole_body`

6. Final note:
   - `optional_note` (free-text)

### Handler behavior

`QuestionnaireHandler` (`neuropathy_bot/handlers/questionnaire.py`) manages:

- Per-chat state:
  - `step_index`
  - `answers` dict
  - `awaiting_text_id` for the text question
- Daily completion lockout:
  - uses `UserProfile.last_questionnaire_date` to prevent multiple submissions per day.
- Completion:
  - writes answers to InfluxDB.
  - updates streak (`questionnaire_streak`) and stores it in the local treatment profile.
- Crash quick-confirm:
  - short-circuits and writes a minimal record (no full questionnaire answers).

### Callback encoding

Inline keyboard callbacks use actions routed by `UpdateRouter`:

- `q|<question_id>|<option_index>`: select an option
- `qskip|<question_id>`: skip current question

## Treatments (Logging + Inventory)

The treatment system is orchestrated by `TreatmentHandler` (`neuropathy_bot/handlers/treatment.py`) and `TreatmentManager` (`neuropathy_bot/treatment_manager.py`).

High-level capabilities:

- Maintain a user profile containing:
  - lists of treatments by type (peptides/medications/supplements)
  - per-treatment details (stock, expiration, dosing metadata, vial status)
  - daily reminder time override
  - last questionnaire date + streak
- Log treatment events to InfluxDB (including optional injection site, route, mg/IU amounts, remaining stock).
- Keep treatment profile snapshots mirrored into InfluxDB so the dashboard can render inventory without needing local SQLite access.
- Support “dry stock” vs “active/reconstituted” vial status and tombstone snapshots for deletions.

Profile data model:

- `TreatmentDetails`, `UserProfile`, `TreatmentFlow` in `neuropathy_bot/treatment_data_models.py`.

Local persistence:

- `TreatmentProfileStore` in `neuropathy_bot/treatment_storage.py` stores `UserProfile` in SQLite (encrypted if enabled).

## Reminders

`ReminderHandler.tick()` (`neuropathy_bot/handlers/reminder.py`) sends reminders:

- After the scheduled HH:MM in the configured timezone.
- Once per day per chat id (tracked via `ReminderState.last_sent_date`).
- Supports snoozing:
  - `snooze|2h`
  - `snooze|tomorrow`

It can also emit low-stock and expiring-vial alerts by inspecting the treatment profile.

## InfluxDB Writes (Measurements)

All Influx writes are performed through `InfluxWriter` (`neuropathy_bot/influx_writer.py`).

Measurements written:

- `health_questionnaire`
  - tags: `date`, `source=neuropathy_bot`, `question_id`
  - fields: `answer` (string), and sometimes additional minimal fields for crash quick-confirm
- `health_treatment_logs`
  - tags: `date`, `source`, `treatment_type`, `treatment_name`, plus optional tags like `injection_site`, `dose_unit`, `route`, `user_id`, `status`
  - fields: includes `dosage` (string) and numeric fields as available (mg, IU, remaining stock, etc)
  - contains a `present` field to avoid tags-only points being dropped
- `health_treatment_profiles`
  - profile snapshot points (inventory/state) including delete tombstones (`status=deleted`, `present=0`)

## How the Dashboard Uses Neuropathy Data

The dashboard reads neuropathy answers from `health_questionnaire` where `source='neuropathy_bot'`:

- Daily summary endpoint: `dashboard/app/api/health-data/summary/[date]/route.ts`
  - loads the latest answer per `question_id`
  - maps those IDs into a `neuropathy.daily` summary object
- Trend endpoint: `dashboard/app/api/health-data/trends/[metric]/route.ts` for `metric=neuropathy`
  - averages numeric neuropathy question answers per day

## Optional HTTP API (FastAPI)

`neuropathy_bot/api.py` exposes endpoints like:

- `GET /health`
- `GET /profile`
- `GET /treatments`
- `GET /logs`

Auth:

- bearer token using `DASHBOARD_API_KEY`.

Note:

- `api.py` initializes `TreatmentProfileStore` against `bot_state.db`, while the Telegram bot uses `treatment_profiles.db` in normal runtime. If you rely on the API’s profile data, this inconsistency should be reconciled.

