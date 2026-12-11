# ARUNA FLOW — User & Demonstration Guide

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Quick Overview of the Four Interfaces

| Interface | Route | Primary Audience | Purpose |
|---|---|---|---|
| **Public Presentation** | `/` | HR&CE Officials, Government Reviewers | Problem context, 5 innovation modules, 7-stage interactive architecture, safety/privacy, 8-week roadmap, print-ready proposal, research register |
| **Temple Operations Dashboard** | `/admin` | Temple Administrators, Operators, Supervisors, Reviewers | Live simulated `Z1`–`Z4` control room, Sanctum Guardian stoppage diagnosis, human-supervised admission control, incident workflow, analytics & CSV export |
| **Devotee Portal** | `/devotee` | Devotees, Elderly Pilgrims, Volunteers | Mobile-first bilingual (EN / தமிழ்) demo token registration, live wait window & announcements, offline counter/board instructions |
| **Crowd Simulation Lab** | `/simulation` | Crowd Engineers, Evaluators | 10-scenario virtual queue lab with manual sliders and identical-arrival `BASELINE` vs. `ARUNA FLOW` comparison |

---

## 2. Government Reviewer Demonstration Tour

1. Open `/` and review the **Homepage**, **The Problem** (`/problem` interactive prakaram schematic), **How It Works** (`/how-it-works` 7-stage walkthrough), and **Govt Proposal** (`/proposal` with **Print / Save as PDF**).
2. Switch to **Operations (`/admin`)** using the top platform bar and click **Enter Read-Only Demonstration Mode**.
   - Click **Guided Demo Tour** in the header to step through Overview, Zone Configuration, Sanctum Guardian, Admission Control, and Analytics.
   - Because you are signed in as `GOV_REVIEWER`, backend RBAC guarantees you cannot accidentally mutate configuration or operational state.
3. Switch to **Simulation Lab (`/simulation`)** to compare `BASELINE` (unthrottled) vs. `ARUNA FLOW` (adaptive pacing) under **Pournami Crowd**, **Sanctum Queue Stoppage**, **Planned Ritual Pause**, and **Sensor Failure**.
4. Switch to **Devotee Portal (`/devotee`)** to generate a non-identifying demo token and toggle **தமிழ் / English**.

---

## 3. Authorized Operator Workflows (`/admin`)

Local demonstration accounts are seeded from `backend/.env` / `backend/.env.example` (never for production use):
- `operator_demo` (`OPERATOR`): Approve/override/defer admission recommendations, toggle planned ritual pauses, submit manual counts, create/acknowledge/resolve incidents.
- `supervisor_demo` (`SUPERVISOR`): All operator actions plus configuring zone demo capacities and triggering/restoring simulated sensor/network outage drills.
- `admin_demo` (`ADMIN`): Full administrative access including audit log review.

### Using Manual Fallback Mode
When a sensor or network failure occurs (or is simulated in **Sanctum Guardian & Resilience**), `/admin` displays an amber **MANUAL FALLBACK MODE ACTIVE** banner and switches affected recommendations to `MANUAL_REVIEW`. Operators can enter direct volunteer clicker tallies under **Queue Zones & Manual Tally** (`Submit Manual Count`) so operations continue safely.
