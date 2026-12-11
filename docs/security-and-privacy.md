# ARUNA FLOW — Security & Privacy Architecture

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Privacy-by-Design Commitments (DPDP Act 2023 Aligned)

1. **No Facial Recognition or Biometrics:** Crowd counters operate strictly on aggregated zone-level entry/exit counts (`crowd_readings`) and movement speed.
2. **No Persistent Identity Tracking:** No Aadhaar numbers, phone numbers, email addresses, or device MAC addresses are collected in queue telemetry or devotee demo tokens.
3. **Minimal Token Schema:** `devotee_tokens` stores only an opaque demo token number (`DEMO-xxxx`), optional non-identifying label, party size, language (`en`/`ta`), accessibility flag, and optional Girivalam window.
4. **Transparency:** Bilingual English and Tamil privacy/fairness notices are displayed prominently on `/devotee` and `/safety`.

---

## 2. STRIDE Threat Model & Implemented Controls

| Threat Category | Attack Surface | Implemented Defense |
|---|---|---|
| **Spoofing** | Control-room authentication & JWT | Salted PBKDF2-SHA256 password hashing (310,000 iterations); HS256 JWT with explicit algorithm check (rejects `alg: none`), `exp`, `iss`, `aud` validation. |
| **Tampering** | Telemetry, zone capacities, token forms | Strict Pydantic v2 boundary validation (type, bounds, enums); parameterized SQLAlchemy ORM queries only. |
| **Repudiation** | Gate pacing or incident changes | Immutable `operator_actions` audit table logging actor, role, action, target, summary, IP, and UTC timestamp on logins, denials, decisions, and config changes. |
| **Information Disclosure** | Error traces, browser storage, headers | Generic HTTP 500 JSON envelope (no stack traces); `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; CORS whitelist. |
| **Denial of Service** | Login brute force & token flooding | Sliding-window rate limiter (`SlidingWindowRateLimiter`) on `/api/v1/auth/login` and `POST /api/v1/tokens` returning HTTP `429` + `Retry-After`. |
| **Elevation of Privilege** | Read-only reviewer or devotee attempting mutations | Server-side RBAC enforcement (`require_permission(...)`); `GOV_REVIEWER` holds read-only permissions and receives HTTP `403` + audit log entry on mutation attempts. |

---

## 3. Human-in-the-Loop Safety Boundary

- `admission_engine.py` outputs **advisory recommendations** (`CONTINUE`, `REDUCE`, `PAUSE`, `MANUAL_REVIEW`).
- No backend endpoint or background worker can actuate physical turnstiles, gates, or barricades.
- Sensor/network outages automatically elevate system status to `DEGRADED` / `MANUAL_REVIEW` and enable volunteer manual headcount entry (`source_mode="MANUAL"`).
