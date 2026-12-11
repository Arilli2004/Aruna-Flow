# ARUNA FLOW — Intelligent Temple Crowd Management, Darshan Coordination & Devotee Safety Platform

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**ARUNA FLOW** (*Adaptive Real-time Understanding, Navigation and Admission Flow for Temples*) is a zero-budget, open-source public-sector innovation prototype contextualized for Arulmigu Arunachaleswarar Temple (Tiruvannamalai) and proposed for evaluation by the Tamil Nadu Hindu Religious and Charitable Endowments (HR&CE) Department.

---

## Connected Platform Interfaces

1. **Public Government Presentation Website (`/`)** — 10 responsive pages covering the problem, 5 innovation modules, interactive 7-stage architecture walkthrough (`/how-it-works`), technology stack, safety/privacy, 8-week roadmap, print-ready Government Proposal (`/proposal`), sourced research register (`/research`), and presenter contact card (`/contact`).
2. **Temple Operations Dashboard (`/admin`)** — Live WebSocket + REST control room with Read-Only Government Reviewer Demonstration Mode, Guided Demo Tour, `Z1`–`Z4` zone telemetry, Sanctum Guardian stoppage classification (separating `PLANNED_RITUAL_PAUSE` and `SENSOR_FAILURE` from unexpected `STOPPED`), human-supervised Admission Control, incident workflow, Recharts analytics, CSV export, Manual Fallback Mode, and immutable audit logs.
3. **Bilingual Devotee Portal (`/devotee`)** — Mobile-first English and Tamil (`Noto Sans Tamil`) portal for zero-PII demo token registration, equitable accessibility guidance, and mandatory offline counter/display-board parity.
4. **Crowd Simulation Lab (`/simulation`)** — 10-scenario virtual queue simulator with manual parameter sliders and identical-arrival `BASELINE` vs. `ARUNA FLOW` side-by-side comparison.

---

## Quick Start

### 1. Start Backend (`http://127.0.0.1:8000`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

### 2. Start Frontend (`http://127.0.0.1:5173`)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

### 3. Run Automated Tests
```powershell
# Backend (25 unit & integration tests)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend (typecheck, 12 Vitest tests, production build)
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Documentation Index

- [Domain Research & Source Register](docs/research.md)
- [Technical Architecture Specification](docs/architecture.md)
- [Design System & Accessibility Contract](docs/design-system.md)
- [Phased Implementation Plan](docs/implementation-plan.md)
- [Automated Testing & Verification Report](docs/testing-report.md)
- [User & Demonstration Guide](docs/user-guide.md)
- [Deployment, Backup & PostgreSQL Migration Guide](docs/deployment-guide.md)
- [Security & Privacy Architecture](docs/security-and-privacy.md)
- [Build Progress Log](docs/BUILD_PROGRESS.md)
