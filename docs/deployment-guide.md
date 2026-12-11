# ARUNA FLOW — Local Deployment, Backup & Migration Guide

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Zero-Budget Local Setup

### Prerequisites
- Python `3.12+` (verified on Python `3.14.0`)
- Node.js `20+` and `npm` (verified on Node `v24.16.0`, npm `11.13.0`)

### Step 1: Start Backend (FastAPI + SQLite)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```
- API Docs (Swagger / OpenAPI): `http://127.0.0.1:8000/docs`
- Health / Readiness: `http://127.0.0.1:8000/health`, `http://127.0.0.1:8000/ready`

*(Note for Windows environments with stale global `SSL_CERT_FILE` / `REQUESTS_CA_BUNDLE` variables pointing to missing CA files: clear those variables in the shell before running `pip install`.)*

### Step 2: Start Frontend (React + TypeScript + Vite)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
- Open `http://127.0.0.1:5173`

---

## 2. Production Build & Static Hosting
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```
Serve `frontend/dist/` behind Nginx or Caddy with TLS (`https://` and `wss://`) and reverse-proxy `/api` and `/ws` to `uvicorn` running behind a process supervisor (systemd / NSSM).

---

## 3. SQLite Database Backup & Restore

SQLite runs in WAL mode (`PRAGMA journal_mode=WAL;`). Always use SQLite's safe online backup API or CLI `.backup` rather than copying raw files mid-write:

```powershell
# Safe online backup
sqlite3 backend/aruna_flow.db ".backup 'backups/aruna_flow_backup_YYYYMMDD.db'"

# Restore (stop uvicorn first)
Copy-Item backups/aruna_flow_backup_YYYYMMDD.db backend/aruna_flow.db -Force
```

---

## 4. Migrating from SQLite to PostgreSQL (Post-Approval)

1. Install PostgreSQL driver in `backend/.venv`: `pip install psycopg[binary]`.
2. Create an empty database and least-privilege role in PostgreSQL.
3. Set `ARUNA_DATABASE_URL=postgresql+psycopg://<user>:<password>@<host>:5432/aruna_flow` in `backend/.env`.
4. Set `ARUNA_ENV=production`, generate a strong random 64-char `ARUNA_JWT_SECRET`, and disable `ARUNA_ENABLE_DEMO_SEED=false` once real accounts are provisioned.
5. Restart FastAPI; SQLAlchemy creates standard ANSI relational tables and indexes automatically.
