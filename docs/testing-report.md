# ARUNA FLOW — Automated Testing & Verification Report

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Date:** December 11, 2026  
**Verification Scope:** Complete backend (`pytest`), frontend (`tsc --noEmit`, `vitest run`, `vite build`), and live full-stack browser QA across dual authentication, 5-step Girivalam wizard, opaque QR generation/verification, checkpoint sync, and administration control room.

---

## 1. Backend Test Suite (`pytest`)

**Command Executed:**
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

**Observed Result:** **34 passed** in `47.08s` (exit code `0`, 0 failures, 0 skipped).

| Suite | File | Cases Covered | Status |
|---|---|---|---|
| **Unit — Crowd/Queue/Admission/Alerts** | `backend/tests/unit/test_engines.py` | Accumulation, zero-entry flow ratio, occupancy %, wait-time estimation, `NORMAL`/`SLOW`/`STOPPED`/`PLANNED_RITUAL_PAUSE`/`SENSOR_FAILURE`, downstream-aware admission, ritual-pause alert suppression, sensor/network failure alerts | **15 / 15 Passed** |
| **Unit — Scheduling & Opaque QR** | `backend/tests/unit/test_scheduling_and_qr.py` | Midnight Girivalam completion + rest allocation, rush-spreading to uncongested slot, ritual-pause exclusion, capacity exhaustion blocking overbooking, HMAC QR tamper detection & zero-PII payload | **5 / 5 Passed** |
| **Unit — Security & RBAC** | `backend/tests/unit/test_security.py` | PBKDF2-SHA256 password hashing/verification, HS256 JWT expiry & secret validation, read-only reviewer RBAC, sliding-window rate limiter | **4 / 4 Passed** |
| **Integration — Core Operations & Simulation** | `backend/tests/integration/test_api.py` | `/health`, `/ready`, security headers, RBAC guards, zone config, ritual pause, incident lifecycle, network/sensor Manual Fallback Mode, demo tokens, 10 simulation presets + Baseline comparison, CSV export, `/ws/live` WebSocket | **6 / 6 Passed** |
| **Integration — Dual Auth, Bookings, Girivalam & Gate QR** | `backend/tests/integration/test_advanced_flows.py` | Devotee registration/login, individual Girivalam booking + `G1`–`G5` scans + duplicate scan rejection + gate QR verify/admit + duplicate admission rejection, 5-member family with senior (71) & children + `SPECIAL_50` ₹50 demo category, offline `sync-offline` idempotency + Police PII redaction/settings block, concurrent `ThreadPoolExecutor` bookings + capacity exhaustion | **4 / 4 Passed** |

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
- `npm test` (`vitest run`): **14 passed** across 3 test files (`3` test files passed, 0 failures, 0 skipped):
  - `src/test/PublicSite.test.tsx` (9 tests)
  - `src/test/PlatformApps.test.tsx` (3 tests)
  - `src/test/AdvancedFlows.test.tsx` (2 tests): `/devotee/login` -> 5-step Girivalam wizard -> scannable QR (`AF1.AF...`), and `/admin/login` 8-role sign-in -> `/admin/verification` assisted senior QR check.
- `npm run build` (`tsc -b && vite build`): **Passed** (exit code `0`), producing `dist/index.html` (`1.07 kB`), CSS (`28.56 kB`), and JS (`911.37 kB`).

---

## 3. Live Full-Stack Browser Verification

**Environment:** FastAPI (`uvicorn app.main:app --host 127.0.0.1 --port 8000`) + Vite Preview (`http://127.0.0.1:4173`)

- **Public Site (`/`):** Verified zero console errors, EN/Tamil toggle, and responsive zero-overflow layouts at `1280×800` and `390×844`.
- **Devotee Auth & 5-Step Girivalam Wizard (`/devotee/login` -> `/devotee`):** Registered `Lakshmi Devi` (age `64`), completed 5-step `GENERAL` + `Girivalam` + `FAMILY` booking (`AF-CD456C`), verified scannable SVG QR (`AF1.AF2EB75373B7A3.AB7460857F1A26B5`), assigned slot `06:30–07:30`, and explainable allocation reason.
- **Staff Gate Verification (`/admin/login` -> `/admin/verification`):** Signed in as `gate_verifier`, validated QR (`POST /api/qr/verify` HTTP `200`), confirmed Senior Assisted Admission Indicator, and approved gate admission (`POST /api/admission/approve` HTTP `200`, `ADMITTED`).
- **Temple Admin Control Room (`/admin`):** Signed in as `temple_admin`, confirmed Overview booking metrics, Live Schedule (`06:30–07:30` allocated count updated), Assisted Accessibility queue (`AF-CD456C`), 8-staff directory, and full 6-event audit log trail with zero console errors.
