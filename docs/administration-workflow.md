# ARUNA FLOW — Temple Administration & Role-Based Operational Workflow

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Dual Authentication Architecture
- **Devotee Portal Login (`/devotee/login`):** Separate mobile-number + password account flow (`DEVOTEE` role) supporting individual, family, and group bookings.
- **Staff Administration Login (`/admin/login`):** Separate staff authentication supporting eight least-privilege roles stored in `staff_users` and `roles`:

| Role | Primary Responsibilities | Restricted Boundaries |
|---|---|---|
| `TEMPLE_ADMIN` | Full platform configuration, staff management, schedules, zones, audit logs | Cannot bypass audit logging |
| `REGISTRATION_CLERK` | Assisted walk-in registration & accessibility intake | Cannot change global capacities or override emergency gates |
| `GATE_VERIFIER` | Darshan gate QR validation & admission (`/admin/verification`) | Cannot edit global schedule capacities or manage staff |
| `GIRIVALAM_OFFICER` | `G1`–`G5` Girivalam checkpoint scans & offline sync | Cannot admit at sanctum gates or read devotee contact PII |
| `QUEUE_SUPERVISOR` | Zone capacities, ritual pause toggles, admission oversight | Cannot create/deactivate staff accounts |
| `POLICE_SAFETY_OFFICER` | Crowd safety overview, incidents, gate pacing decisions | **No access** to devotee contact/mobile PII or global capacity settings |
| `EMERGENCY_SUPERVISOR` | Emergency incidents, ritual holds, emergency overrides | Cannot provision staff accounts |
| `GOV_REVIEWER` | Read-only evaluation across dashboards, schedules & audit logs | **Strictly read-only** (`403` on all operational mutations) |

---

## 2. Control Room Workflows (`/admin`)
- **Overview & Live Monitor:** Combined registrations (`GENERAL`, `SPECIAL_50`, Girivalam, Direct, Senior Assist, Groups, Capacity Shortages) + live `Z1`–`Z4` WebSocket telemetry.
- **Live Schedule & Accessibility:** Hourly slot monitor (`05:30`–`20:30`) with filters, configurable operating hours, and assisted-admission queue.
- **Staff & Security Logs:** Staff account lifecycle management + unified security audit trail (`audit_logs`).
