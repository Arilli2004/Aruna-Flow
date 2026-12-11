# ARUNA FLOW — Automated Testing & Verification Report

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Date:** December 11, 2026  
**Verification Scope:** Backend unit & integration tests (`pytest`), Frontend TypeScript strict check (`tsc`), Frontend component/navigation tests (`vitest`), Production bundle (`vite build`), and live full-stack browser QA (`127.0.0.1:4173` + `127.0.0.1:8000`).

---

## 1. Backend Test Suite (`pytest`)

**Command Executed:**
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

**Observed Result:** **25 passed** in `15.09s` (exit code `0`, 0 failures, 0 skipped).

| Suite | File | Cases Covered | Status |
|---|---|---|---|
| **Unit — Deterministic Engines** | `backend/tests/unit/test_engines.py` | Net accumulation, zero-entry flow ratio safety, occupancy %, wait-time estimation, `NORMAL`/`SLOW`/`STOPPED`/`PLANNED_RITUAL_PAUSE`/`SENSOR_FAILURE` classification, downstream-aware `CONTINUE`/`REDUCE`/`PAUSE`/`MANUAL_REVIEW`, alert suppression on ritual pauses, sensor+network failure alerting | **15 / 15 Passed** |
| **Unit — Security & RBAC** | `backend/tests/unit/test_security.py` | PBKDF2-SHA256 salted password hashing & constant-time verification, HS256 JWT creation/expiry/secret validation, `GOV_REVIEWER` read-only RBAC enforcement vs `OPERATOR`/`SUPERVISOR`, sliding-window rate limiter | **4 / 4 Passed** |
| **Integration — FastAPI + SQLite + WS** | `backend/tests/integration/test_api.py` | `/health` & `/ready` + security headers, 401/403 RBAC guards, zone config updates, ritual pause & admission approval + incident create/ack/resolve lifecycle, network/sensor failure Manual Fallback Mode & manual reading submission, public devotee token registration/lookup/progression, 10 simulation presets + Baseline vs. ARUNA FLOW comparison, CSV export, `/ws/live` WebSocket snapshot | **6 / 6 Passed** |

---

## 2. Frontend Typecheck, Tests & Production Build

**Commands Executed:**
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```

**Observed Results:**
- `npm run typecheck` (`tsc --noEmit`): **Passed** (exit code `0`).
- `npm test` (`vitest run`): **12 passed** across 2 test files (`2` test files passed, 0 failures, 0 skipped):
  - `src/test/PublicSite.test.tsx` (9 tests): Homepage hero/CTAs/disclaimer, English/Tamil switching, `/problem` interactive zone explorer, `/how-it-works` scenario & 7-stage stepping, `/research` source filtering, `/proposal` print trigger, all remaining public routes, `/contact` summary + switcher links, 404 route.
  - `src/test/PlatformApps.test.tsx` (3 tests): `/admin` Read-Only Demonstration Mode, `/devotee` bilingual token registration & Tamil toggle, `/simulation` Baseline vs. ARUNA FLOW comparison rendering.
- `npm run build` (`tsc -b && vite build`): **Passed** (exit code `0`), producing `dist/index.html` (`1.07 kB`), CSS (`26.85 kB`), and JS (`828.36 kB`).

---

## 3. Live Full-Stack Browser Verification

**Environment:** FastAPI (`uvicorn app.main:app --host 127.0.0.1 --port 8000`) + Vite Preview (`http://127.0.0.1:4173`)

- **Public Presentation Site (`/`):** Verified zero console/page errors across `/`, `/problem`, `/how-it-works`, `/proposal`, `/research`; verified EN/Tamil switching and responsive zero-overflow header layouts at `1280×800` and `390×844`.
- **Operations Dashboard (`/admin`):** Entered Read-Only Demonstration Mode (`GOV_REVIEWER`), confirmed `LIVE WS` connection and live `Z1`–`Z4` zone cards, stepped through Guided Demo Tour, and confirmed Recharts charts and audit log rows rendered cleanly with HTTP `200` responses.
- **Devotee Portal (`/devotee`):** Submitted demo token registration (`Elderly Group`, accessibility requested), confirmed HTTP `201` creation (`DEMO-8179`) with bilingual English & Tamil instructions, and verified full Tamil UI toggle.
- **Simulation Lab (`/simulation`):** Verified Pournami Crowd comparison rendering and re-ran `Sanctum Queue Stoppage` (`POST /api/v1/simulation/run` HTTP `200`), confirming comparison metrics and Recharts chart updated cleanly.
