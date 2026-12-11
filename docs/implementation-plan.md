# ARUNA FLOW — Implementation Plan & Skill Alignment

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Document Type:** Phased Execution Plan  
**Target Stack:** Python 3.14 + FastAPI + SQLAlchemy + SQLite | React 18 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide React + Vitest/Playwright

---

## 1. Installed Antigravity Skills Mapping

During Phase 0.2, all available skills in `C:\Users\Jagadeesh\.gemini\config\skills\` were inspected. The following verified skills directly govern our engineering practices:

| Installed Skill | How It Is Applied in ARUNA FLOW |
|---|---|
| `research-agent` | Guided Phase 0.3 primary-source collection, cross-referencing, source register, and explicit separation of facts vs. assumptions. |
| `system-design` | Informed the modular monolith choice, explicit consistency/availability trade-offs, and graceful degradation / manual fallback design. |
| `database-architect` | Governs 3NF relational schema design across 9+ tables, composite indexes, UTC timestamps, explicit FKs, and PostgreSQL migration readiness. |
| `api-design` | Governs `/api/v1/*` noun-based REST endpoints, consistent JSON response/error envelopes, ISO 8601 UTC timestamps, OpenAPI docs, and HTTP status codes. |
| `backend-dev` | Enforces thin `api/` handlers, framework-agnostic `services/` & `engines/`, `repositories/`, startup env validation, and `/health` + `/ready` endpoints. |
| `python-development` | Enforces typed boundaries, Pydantic v2 validation, deterministic pure-function engines, explicit exceptions, and `pytest` conventions. |
| `security-engineer` | Drives STRIDE threat modeling, RBAC middleware, password hashing, OWASP Top 10 defenses, security headers, rate limiting, and audit logging. |
| `frontend-design` | Establishes the Annamalaiyar-inspired design tokens, disciplined stone/ivory/maroon visual hierarchy, non-color status cues, and responsive behavior. |
| `react-development` | Enforces clean route/feature ownership, explicit async UI states (loading/empty/error/success), semantic HTML, and accessible interaction contracts. |
| `typescript-development` | Enforces strict TypeScript (`strict: true`), discriminated unions, runtime boundary validation, and zero `any`/`@ts-ignore` escapes. |
| `test-writer` | Guides unit, integration, and regression test structure (Arrange/Act/Assert, factories, boundary/error path testing). |
| `webapp-testing` | Guides browser-level verification across `/`, `/admin`, `/devotee`, and `/simulation` (navigation, language switching, console errors). |
| `technical-writer` | Governs Diataxis documentation structure (`docs/research.md`, `architecture.md`, `user-guide.md`, `deployment-guide.md`, `security-and-privacy.md`, `testing-report.md`). |

*(Note: No separate dedicated IoT hardware-driver skill or Tamil localization skill exists in the environment; standard open-source hardware-abstraction interfaces and `Noto Sans Tamil` + i18n dictionary engineering practices are applied directly without claiming non-existent skills.)*

---

## 2. Controlled Phased Implementation Roadmap

Each phase is built, verified with automated tests/builds, and logged in `docs/BUILD_PROGRESS.md` before advancing.

### Phase A — Repository Scaffolding, Design Tokens & Backend Core (Steps 4, 7)
1. Initialize `backend/` (`pyproject.toml` / `requirements.txt`, FastAPI, SQLAlchemy, Pydantic, `pytest`, `httpx`) and `frontend/` (Vite + React + TypeScript + Tailwind CSS + Lucide + Recharts + React Router).
2. Implement `backend/app/config.py`, `database.py`, all 10 SQLAlchemy ORM models, and `seed.py` (idempotent demo zones `Z1`–`Z4`, demo users loaded from env/dev seed defaults).
3. Implement `frontend/src/styles/tokens.css`, Tailwind theme tokens (`#5A1F25`, `#351317`, `#B38B45`, `#F7F4ED`, `#EAE5D9`), Inter + Noto Sans Tamil fonts, and shared accessible UI primitives (`StatusBadge`, `SimulatedBanner`, `GopuramDivider`, `ErrorBoundary`).
4. **Gate:** `pytest` DB initialization check + `npm run build` clean pass.

### Phase B — Deterministic Crowd Intelligence Engines & Security Layer (Steps 8, 12)
1. Implement pure deterministic engines in `backend/app/engines/`:
   - `crowd_engine.py` (accumulation, flow ratio with zero-entry safety, occupancy %, wait-time estimation).
   - `queue_engine.py` (configurable stoppage detection window, `NORMAL`, `SLOW`, `STOPPED`, `PLANNED_RITUAL_PAUSE`, `SENSOR_FAILURE`).
   - `admission_engine.py` (downstream-aware `CONTINUE`, `REDUCE`, `PAUSE`, `MANUAL_REVIEW`).
   - `alert_engine.py` (surge, stoppage, obstruction, sensor/network failure, person-fall, emergency with deduplication).
2. Implement RBAC auth (`ADMIN`, `OPERATOR`, `SUPERVISOR`, `GOV_REVIEWER`, `DEVOTEE`), password hashing, rate limiter, security headers, and immutable `operator_actions` audit logging.
3. **Gate:** Comprehensive unit tests for every engine edge case, RBAC enforcement, and authorization failures (`pytest tests/unit`).

### Phase C — REST APIs, WebSocket Stream & Simulation Engine (Steps 7, 9, 11)
1. Implement `/api/v1/*` routes (`auth`, `zones`, `telemetry`, `admission`, `incidents`, `tokens`, `simulation`, `analytics/export.csv`, `health`, `ready`) and `/ws/live` WebSocket broadcaster.
2. Implement `backend/app/simulator/` supporting all 10 scenarios, manual overrides, background live tick service, and **identical-arrival Baseline vs. ARUNA FLOW comparison runner**.
3. **Gate:** Full FastAPI integration test suite (`pytest tests/integration`) including WebSocket, CSV export, sensor/network failure fallback, and simulation comparison invariants.

### Phase D — Four Connected Frontend Applications (Steps 5, 6, 9, 10, 14)
1. **Application A (`/`):** All 10 public government presentation pages (`/`, `/problem`, `/innovation`, `/how-it-works`, `/technology`, `/safety`, `/roadmap`, `/proposal` with print stylesheet, `/research`, `/contact`), bilingual toggle where applicable, and **Guided Government Demo Tour**.
2. **Application B (`/admin`):** Temple Operations Control Room (Overview, Live Monitoring, Zone Configuration, Sanctum Guardian, Human-Supervised Admission Control, Incident Workflow, Recharts Analytics + CSV export, Manual Fallback toggle, Audit Log, and Read-Only Demo Mode for `GOV_REVIEWER`).
3. **Application C (`/devotee`):** Mobile-first English/Tamil Devotee Portal (Demo Token registration, live token tracking through all 6 states, accessibility assistance guidance, zero-fee fairness notice, offline physical counter/board instructions).
4. **Application D (`/simulation`):** Interactive Crowd Simulation Lab (10 scenario presets, parameter sliders, 4-zone live visualization, Baseline vs. ARUNA FLOW comparison charts and metrics).
5. **Gate:** Frontend unit/component tests (Vitest + React Testing Library), `tsc --noEmit`, and Vite production build (`npm run build`).

### Phase E — End-to-End Integration, Browser Verification & Documentation (Steps 13, 14)
1. Start live backend + frontend and run automated browser / E2E verification across all 4 applications (navigation, login/RBAC, token creation, language switch, simulation run & comparison, alert acknowledge/resolve, console error check).
2. Produce final deliverables:
   - `docs/testing-report.md` (with exact executed commands and observed counts)
   - `docs/user-guide.md`
   - `docs/deployment-guide.md` (including SQLite backup & PostgreSQL migration steps)
   - `docs/security-and-privacy.md`
   - `README.md`
   - Finalize `docs/BUILD_PROGRESS.md`.
