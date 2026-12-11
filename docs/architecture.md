# ARUNA FLOW — Technical Architecture Specification

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Document Type:** System Architecture & Engineering Contract  
**Stack:** React 18 + TypeScript + Vite + Tailwind CSS + Recharts | Python + FastAPI + SQLAlchemy + SQLite (PostgreSQL-ready) + WebSockets  
**Deployment Model:** Zero-budget, local-first modular monolith with clean seams for future sensor/PostgreSQL integration.

---

## 1. Architectural Framing & Trade-offs

- **Single System Job:** Convert zone-level crowd observations into deterministic queue-flow diagnostics, safety alerts, human-approved admission recommendations, and accessible waiting guidance across four connected interfaces.
- **Modular Monolith over Microservices:** Chosen intentionally for zero-budget single-node deployment, strong ACID consistency between zone state, incident creation, and operator audit logs, and low operational overhead. Strict internal boundaries (`api/` -> `services/` -> `engines/` -> `repositories/`) allow extracting the telemetry ingestion or simulation engine later without rewriting domain logic.
- **Deterministic Intelligence First:** All crowd, stoppage, and admission engines are deterministic, unit-tested, and explainable. No unverified ML claims are made; every recommendation cites the exact rule, metric, and threshold that triggered it.
- **Safety-First Human Oversight:** Software generates **recommendations** (`CONTINUE`, `REDUCE`, `PAUSE`, `MANUAL_REVIEW`) and **never** actuates physical gates or turnstiles autonomously. Only authenticated human operators (`OPERATOR`, `SUPERVISOR`, `ADMIN`) can record an operational decision, logged immutably with timestamp and rationale.

---

## 2. Logical Zone Model (Prototype Configuration)

All capacities and thresholds below are **configurable prototype demonstration parameters**, not verified physical limits of Arunachaleswarar Temple:

| Zone ID | Name | Role in Flow | Demo Capacity (Configurable) | Primary Risk Monitored |
|---|---|---|---|---|
| `Z1` | Outer Queue *(Rajagopuram / Outer Holding)* | Buffers incoming devotees & Girivalam arrivals | 600 | Surge overflow, external spillback |
| `Z2` | Intermediate Queue *(Outer Prakaram / Mandapam)* | Staggered serpentine queue pacing | 420 | Slowdown propagation, heat/wait fatigue |
| `Z3` | Inner Queue *(Inner Prakaram Approach)* | Pre-sanctum funnel; merges/checks | 260 | Downstream saturation, compression buildup |
| `Z4` | Sanctum Approach *(Garbhagriha Threshold)* | Final darshan approach & exit clearance | 140 | Unexpected stoppage, ritual pause vs. obstruction |

---

## 3. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Clients["Four Connected Interfaces (React + TypeScript)"]
    A["/ Public Govt Presentation"]
    B["/admin Temple Operations Control Room"]
    C["/devotee Mobile-First Bilingual Portal"]
    D["/simulation Crowd Simulation Lab"]
  end

  subgraph Edge["Edge / Telemetry Boundary (Simulated in Prototype)"]
    S1["Zone Counters & Manual Tallies (Zero-PII)"]
    S2["Sensor Health Heartbeat"]
  end

  subgraph Backend["FastAPI Modular Monolith (backend/app/)"]
    API["REST API (/api/v1/*) + WS (/ws/live)"]
    AUTH["RBAC & Session Auth + Rate Limiter"]
    ENG["Deterministic Engines (Crowd, Queue, Admission, Alert)"]
    SIM["Background Telemetry & Comparison Simulator"]
    SVC["Application Services & Audit Logger"]
    REPO["SQLAlchemy Repositories"]
  end

  DB[("SQLite DB (PostgreSQL-compatible DDL)")]

  Edge --> API
  Clients <-->|"HTTPS / JSON + WebSocket"| API
  API --> AUTH --> SVC
  SVC --> ENG
  SIM --> ENG
  SVC --> REPO --> DB
```

---

## 4. Connected Applications & Routes

1. **Application A — Public Government Presentation Website (`/`)**
   - Multi-page narrative & technical showcase for TN HR&CE officials:
     - `/` (Home), `/problem`, `/innovation`, `/how-it-works`, `/technology`, `/safety`, `/roadmap`, `/proposal` (with print stylesheet / browser PDF export), `/research`, `/contact`.
   - Includes a persistent **Read-Only Government Demo Mode** banner and guided presentation tour link.
2. **Application B — Temple Operations Dashboard (`/admin`)**
   - Control-room views: Overview, Live Monitoring, Queue Zones (`Z1`–`Z4` + configurable capacities), Sanctum Guardian, Admission Control (human-in-the-loop approval), Incidents & Alerts, Analytics (Recharts + CSV export), Settings & Audit Log.
   - Supports **Demonstration Mode** (read-only exploration for `GOV_REVIEWER`) and authenticated operator actions (`OPERATOR`, `SUPERVISOR`, `ADMIN`), plus **Manual Fallback Mode** when simulated sensor/network outages occur.
3. **Application C — Devotee Portal (`/devotee`)**
   - Mobile-first, high-contrast, large touch-target bilingual UI (English / Tamil `Noto Sans Tamil`).
   - Demo token registration (party size, optional display label, language, accessibility assistance flag, optional Girivalam completion window), live token status lookup (`REGISTERED` -> `WAITING` -> `REPORT_NOW` -> `ADMITTED` -> `COMPLETED` / `CANCELLED`), zero-cost fairness notice (no paid priority darshan), and explicit offline alternatives (physical counters, printed slips, public boards, volunteers).
4. **Application D — Crowd Simulation Lab (`/simulation`)**
   - Interactive four-zone simulation engine supporting all 10 required scenarios:
     1. Normal weekday, 2. Weekend crowd, 3. Pournami crowd, 4. Sudden crowd surge, 5. Sanctum queue stoppage, 6. Planned ritual pause, 7. Reverse movement, 8. Sensor failure, 9. Network outage, 10. Emergency incident.
   - Manual parameter sliders (inflow/min, outflow/min, zone capacities, stoppage duration, movement speed).
   - **Side-by-Side Comparison Mode (`BASELINE` vs. `ARUNA FLOW`)**: runs identical arrival schedules and starting occupancies through unthrottled admission vs. adaptive recommendation-guided admission, reporting queue accumulation, estimated wait, stoppage duration, peak occupancy, and safe throughput without rigging parameters.

---

## 5. Backend Module Structure (`backend/app/`)

```
backend/
├── app/
│   ├── main.py                 # FastAPI app factory, lifespan, CORS, security headers, WS mount
│   ├── config.py               # Typed pydantic-settings config from environment variables
│   ├── database.py             # SQLAlchemy engine/session factory (SQLite WAL + PostgreSQL-ready)
│   ├── models/                 # SQLAlchemy ORM models (UTC timestamps, explicit indexes)
│   ├── schemas/                # Pydantic v2 request/response envelopes & validation
│   ├── api/
│   │   ├── deps.py             # Auth, RBAC permission checks, rate-limiting dependencies
│   │   └── v1/                 # auth, zones, telemetry, admission, incidents, tokens, simulation, health
│   ├── engines/                # Pure, I/O-free deterministic algorithms (100% unit-testable)
│   │   ├── crowd_engine.py     # Net accumulation, flow ratio, occupancy %, density proxy, wait estimate
│   │   ├── queue_engine.py     # Stoppage detection window & classification (NORMAL..SENSOR_FAILURE)
│   │   ├── admission_engine.py # Downstream-aware CONTINUE / REDUCE / PAUSE / MANUAL_REVIEW
│   │   └── alert_engine.py     # Alert & incident evaluation with deduplication & severity mapping
│   ├── services/               # Transaction-scoped orchestration, audit logging, CSV export
│   ├── simulator/              # Scenario runner, Baseline vs ARUNA FLOW deterministic comparator, live loop
│   └── seed.py                 # Idempotent demo zones, thresholds, demo accounts (env-configured)
└── tests/
    ├── unit/                   # Engine & security unit tests
    └── integration/            # FastAPI + SQLite API, RBAC, WebSocket, failure-mode tests
```

---

## 6. Database Schema (9 Core Tables + Auth/Audit)

All primary keys use opaque string IDs or UUIDs where appropriate; all timestamps are stored in **UTC** (ISO 8601) and rendered in the client's local timezone.

1. **`zones`** — `id` (`Z1`..`Z4`), `code`, `name`, `name_ta`, `sequence_order`, `demo_capacity`, `warning_threshold_pct`, `critical_threshold_pct`, `base_service_rate_per_min`, `is_manual_fallback`, `updated_at`.
2. **`crowd_readings`** — `id`, `zone_id` (FK), `occupancy`, `entry_count`, `exit_count`, `net_accumulation`, `flow_ratio`, `movement_speed_mps`, `sensor_ok`, `source_mode` (`SIMULATED` / `MANUAL`), `recorded_at` (indexed `(zone_id, recorded_at)`).
3. **`queue_events`** — `id`, `zone_id` (FK), `queue_state` (`NORMAL`, `SLOW`, `STOPPED`, `PLANNED_RITUAL_PAUSE`, `SENSOR_FAILURE`), `cause_classification`, `window_seconds`, `details_json`, `detected_at` (indexed `(zone_id, detected_at)`).
4. **`admission_decisions`** — `id`, `zone_id` (FK), `recommended_action` (`CONTINUE`, `REDUCE`, `PAUSE`, `MANUAL_REVIEW`), `reason`, `downstream_zone_id`, `operator_decision` (`APPROVED`, `OVERRIDDEN`, `DEFERRED`, `PENDING`), `operator_id` (FK nullable), `operator_note`, `resulting_state`, `recommended_at`, `decided_at`.
5. **`devotee_tokens`** — `id`, `token_number` (unique), `display_label` (optional, non-PII), `party_size`, `preferred_language` (`en`/`ta`), `needs_accessibility`, `girivalam_completed_window`, `assigned_zone_id`, `status` (`REGISTERED`, `WAITING`, `REPORT_NOW`, `ADMITTED`, `COMPLETED`, `CANCELLED`), `estimated_wait_minutes`, `created_at`, `updated_at` (indexed `(status, created_at)`).
6. **`incidents`** — `id`, `incident_code`, `zone_id` (FK), `category` (`CROWD_SURGE`, `QUEUE_STOPPAGE`, `OBSTRUCTION`, `SENSOR_FAILURE`, `NETWORK_FAILURE`, `PERSON_FALL`, `EMERGENCY`), `severity` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), `status` (`OPEN`, `ACKNOWLEDGED`, `RESOLVED`), `title`, `description`, `acknowledged_by`, `acknowledged_at`, `resolved_by`, `resolved_at`, `created_at` (indexed `(status, severity)`).
7. **`operator_actions`** (Immutable Audit Log) — `id`, `actor_id`, `actor_role`, `action_type`, `target_type`, `target_id`, `summary`, `metadata_json`, `ip_address`, `created_at` (indexed `created_at`).
8. **`simulation_runs`** — `id`, `scenario_name`, `mode` (`SINGLE`, `COMPARISON`), `params_json`, `baseline_summary_json`, `aruna_summary_json`, `timeseries_json`, `created_by`, `created_at`.
9. **`system_health`** — `id`, `component_name`, `status` (`HEALTHY`, `DEGRADED`, `OFFLINE`), `network_ok`, `sensor_feed_ok`, `manual_fallback_active`, `last_heartbeat_at`, `details`.
10. **`users`** — `id`, `username` (unique), `display_name`, `role` (`ADMIN`, `OPERATOR`, `SUPERVISOR`, `GOV_REVIEWER`, `DEVOTEE`), `password_hash` (salted PBKDF2-SHA256 / Argon2), `is_active`, `created_at`.

**PostgreSQL Migration Readiness:** Standard ANSI SQL types via SQLAlchemy 2.0 ORM, explicit foreign keys, zero SQLite-specific raw SQL in services/repositories, and `DATABASE_URL` swap support (`sqlite:///...` -> `postgresql+psycopg://...`).

---

## 7. Deterministic Crowd Intelligence Specification

### 7.1 Flow & Accumulation (`crowd_engine.py`)
- **Net Accumulation:** $\Delta N = E - X$ (entries minus exits per interval).
- **Flow Ratio:** $R = \frac{X}{E}$ if $E > 0$; if $E = 0$ and $X > 0$ then $R = 1.0$ (draining); if $E = 0$ and $X = 0$ then $R = 0.0$ (stagnant if occupancy $> 0$, idle if occupancy $= 0$).
- **Occupancy Ratio:** $U = \frac{\text{occupancy}}{\text{demo\_capacity}}$ clamped gracefully (allowing $> 1.0$ overflow flagging without division-by-zero when capacity $> 0$).
- **Estimated Wait Window:** Derived from upstream cumulative occupancy divided by effective downstream service rate (people/min), bounded and adjusted when a planned ritual pause is active.

### 7.2 Stoppage Detection & Ritual Differentiation (`queue_engine.py`)
Evaluates rolling observation windows (default configurable 90 s):
1. If `sensor_ok == False` -> **`SENSOR_FAILURE`** (triggers manual fallback prompt, not a crowd crush alarm).
2. Else if `planned_ritual_pause == True` -> **`PLANNED_RITUAL_PAUSE`** (informational state; adjusts wait messaging without false emergency escalation).
3. Else if `occupancy > 0` and `exits == 0` and `movement_speed_mps < 0.1` for $\ge$ stoppage window -> **`STOPPED`** (unexpected stoppage; raises bottleneck alert).
4. Else if `flow_ratio < 0.75` and `net_accumulation > 0` or `movement_speed_mps < 0.45` -> **`SLOW`**.
5. Else -> **`NORMAL`**.

### 7.3 Adaptive Admission Recommendations (`admission_engine.py`)
Evaluates target zone $Z_i$ alongside **all downstream zones** $Z_{i+1} \dots Z_4$:
- **`MANUAL_REVIEW`**: Triggered if any relevant zone reports `SENSOR_FAILURE`, network outage, or active `EMERGENCY` / `PERSON_FALL` incident.
- **`PAUSE`**: Triggered if any downstream zone occupancy $\ge 90\%$ of configured capacity, OR downstream state is unexpected `STOPPED`, OR `PLANNED_RITUAL_PAUSE` has filled the immediate holding buffer ($\ge 80\%$).
- **`REDUCE`**: Triggered if downstream occupancy is $75\%\text{–}89\%$, OR downstream queue state is `SLOW` with positive net accumulation.
- **`CONTINUE`**: Downstream capacity $< 75\%$ and downstream flow is `NORMAL` or draining.

---

## 8. Security, Privacy & Reliability Architecture

- **STRIDE Threat Controls:**
  - *Spoofing:* Signed Bearer session JWT with `exp`, `iss`, role claims, and strong salted password hashing.
  - *Tampering:* Strict Pydantic schema validation on all inputs; server-side state transitions only.
  - *Repudiation:* Every admission approval/override, capacity change, incident resolution, and login attempt writes to `operator_actions`.
  - *Information Disclosure:* Zero PII stored; no stack traces in HTTP 500 responses; security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `CSP`).
  - *Denial of Service:* In-memory sliding-window rate limiter on auth and token creation endpoints; bounded history queries.
  - *Elevation of Privilege:* Backend RBAC dependencies enforce role permissions (`GOV_REVIEWER` is strictly read-only on `/admin` mutations).
- **Manual Fallback Mode:** If simulated sensor feed or network connectivity fails (`system_health.network_ok == False` or `sensor_feed_ok == False`), operators can switch zones to manual headcount entry and log offline admission pacing locally until connectivity restores.
