# ARUNA FLOW — Intelligent Temple Crowd Management, Darshan Coordination & Devotee Safety Platform

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**ARUNA FLOW** (*Adaptive Real-time Understanding, Navigation and Admission Flow for Temples*) is a zero-budget, open-source public-sector innovation prototype contextualized for Arulmigu Arunachaleswarar Temple (Tiruvannamalai) and proposed for evaluation by the Tamil Nadu Hindu Religious and Charitable Endowments (HR&CE) Department.

---

## Connected Platform Interfaces

1. **Public Government Presentation Website (`/`)** — 10 responsive pages covering the problem, 5 innovation modules, interactive 7-stage architecture walkthrough (`/how-it-works`), technology stack, safety/privacy, 8-week roadmap, print-ready Government Proposal (`/proposal`), sourced research register (`/research`), and presenter contact card (`/contact`).
2. **Devotee Portal & 5-Step Girivalam Wizard (`/devotee/login`, `/devotee`)** — Separate devotee account login/registration, 5-step wizard for Individual/Family/Group darshan, Free General vs. ₹50 Special (demo-only) categories, Girivalam journey scheduling + rest buffer, scannable HMAC-signed opaque QR token (zero PII), senior/accessibility support, bilingual English/Tamil (`Noto Sans Tamil`), and mandatory offline counter parity.
3. **Temple Administration Control Room & Gate Scanner (`/admin/login`, `/admin`, `/admin/verification`)** — 8 least-privilege staff roles, Read-Only Government Reviewer Demonstration Mode, hourly Live Schedule Monitor (`05:30`–`20:30` configurable), `Z1`–`Z4` WebSocket telemetry, Sanctum Guardian stoppage diagnosis, human-supervised Admission Control, `G1`–`G5` Girivalam checkpoint & offline sync, camera/manual Darshan Gate QR verification, Staff Management, Recharts analytics, CSV export, and immutable audit logs.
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
# Backend (34 unit & integration tests)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend (typecheck, 14 Vitest tests, production build)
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
- [Girivalam-Aware Dynamic Darshan Scheduling](docs/darshan-scheduling.md)
- [Girivalam Multi-Checkpoint Verification](docs/girivalam-verification.md)
- [QR Security & Gate Verification](docs/qr-security.md)
- [Administration & RBAC Workflow](docs/administration-workflow.md)
- [Fairness & Accessibility Principles](docs/fairness-and-accessibility.md)
- [Automated Testing & Verification Report](docs/testing-report.md)
- [User & Demonstration Guide](docs/user-guide.md)
- [Deployment, Backup & PostgreSQL Migration Guide](docs/deployment-guide.md)
- [Security & Privacy Architecture](docs/security-and-privacy.md)
- [Build Progress Log](docs/BUILD_PROGRESS.md)
