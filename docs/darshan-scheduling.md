# ARUNA FLOW — Girivalam-Aware Dynamic Darshan Scheduling Specification

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Core Innovation
ARUNA FLOW introduces **same-day dynamic darshan reporting allocation** driven by:
1. Whether the devotee is completing the 14-km **Girivalam** circumambulation or seeking **Direct Darshan**.
2. Expected Girivalam completion time + optional rest/freshening-up recovery window.
3. Real-time inner corridor occupancy (`Z3`–`Z4` rush levels), configurable slot capacities, safety buffers, and ritual pauses (`RitualSchedule`).
4. Group size, senior-citizen assistance (`>=60` configurable), and accessibility requirements.

---

## 2. Configurable Temple Operating Parameters
All schedules and capacities are stored in `system_settings`, `ritual_schedules`, and `darshan_categories`—never hardcoded in business logic:
- **Demonstration Opening / Closing Hours:** `05:30` to `20:30` (configurable via `PUT /api/scheduling/settings`).
- **Demonstration Ritual Pause:** `12:30` to `15:30` midday closure/pooja break (excluded automatically from `OPEN` slots).
- **Darshan Categories:**
  - `GENERAL`: Free registration, dynamic reporting window, opaque QR verification.
  - `SPECIAL_50`: Existing ₹50 category modeled as a separate quota/classification with live payment collection intentionally disabled until official temple integration is authorized.

---

## 3. Deterministic Allocation Algorithm (`backend/app/engines/scheduling_engine.py`)
1. **Earliest Ready Timestamp:**
   - **Girivalam:** `max(temple_open, expected_completion + rest_duration_min)`.
   - **Direct Darshan:** `max(temple_open, registration_time + 15 min)`.
2. **Capacity & Safety Buffer Check:**
   - For each non-paused slot matching the devotee's category: `usable_capacity = configured_capacity - safety_buffer_seats`.
   - `remaining_seats = usable_capacity - allocated_count`. Slots with `remaining_seats < party_size` are never selected.
3. **Rush Load-Spreading Score:**
   - Evaluates `wait_delay_hours + rush_penalty + utilization_weight` so high-rush periods distribute arrivals across adjacent windows rather than overloading a single hour.
4. **No Overbooking & Transparent Explanation:**
   - Slot reservation executes inside an immediate SQLite write transaction (`BEGIN IMMEDIATE`) so concurrent requests cannot exceed `usable_capacity`.
   - When no feasible slot remains on the same day, the engine returns `CAPACITY_SHORTAGE_PENDING` with an explicit explanation and requests supervisor review—never promising guaranteed darshan when capacity is exhausted.
