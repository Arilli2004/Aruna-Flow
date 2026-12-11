# ARUNA FLOW — Girivalam Multi-Checkpoint QR Verification

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Configurable Logical Checkpoints (`G1`–`G5`)
Physical checkpoint coordinates along the 14-km Girivalam route are not invented; the prototype defines five configurable logical checkpoints (`girivalam_checkpoints`):
- `G1` — Journey Commencement
- `G2` — Route Progress
- `G3` — Intermediate Verification
- `G4` — Final Route Verification
- `G5` — Completion Confirmation

---

## 2. Privacy & Verification Semantics
- **Zero Continuous GPS Tracking:** Checkpoints record discrete, staff-assisted QR scan timestamps only.
- **Evidentiary Meaning:** A checkpoint scan records a verified checkpoint visit, not absolute proof of uninterrupted walking across the full 14 km.
- **Dynamic Window Recalculation:** When `G5` completion is scanned (`POST /api/girivalam/complete` or `G5` checkpoint scan), if `completion + rest_duration_min` falls past the devotee's originally assigned slot, the scheduler automatically attempts to reallocate the booking to the next feasible same-day window.

---

## 3. Offline Checkpoint Queue & Idempotent Synchronization
- When connectivity drops at a checkpoint, authorized `GIRIVALAM_OFFICER` staff can toggle **Offline Mode** in `/admin/verification`, storing scans locally with unique `clientScanId` identifiers.
- On reconnection, `POST /api/girivalam/sync-offline` replays queued scans safely:
  - Duplicate `client_scan_id` or duplicate `(booking_id, checkpoint_id)` scans are skipped/rejected cleanly without corrupting state.
  - Every scan and rejection writes to `audit_logs`.
