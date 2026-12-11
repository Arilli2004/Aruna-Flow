# ARUNA FLOW — QR Token Cryptographic Design & Gate Verification Security

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Zero-PII Opaque QR Payload (`backend/app/security/qr_signer.py`)
- Format: `AF1.<token_uid>.<sig16>` (e.g., `AF1.AF2EB75373B7A3.AB7460857F1A26B5`).
- Contains **zero personal information**—no devotee name, age, mobile number, Aadhaar, or health data is encoded in the QR code.
- Signed with HMAC-SHA256 using `ARUNA_JWT_SECRET` and verified in constant time (`hmac.compare_digest`).

---

## 2. Gate Verification & Anti-Abuse Controls (`/admin/verification`)
1. **Signature Validation:** Tampered or fabricated QR payloads fail immediately (`400 INVALID_QR_SIGNATURE`).
2. **Expiration Enforcement:** Expired tokens are marked `EXPIRED`, logged, and rejected (`409 QR_EXPIRED`).
3. **Single-Admission Enforcement:** `admissions.booking_id` carries a `UNIQUE` database constraint and transactional check; scanning an already-admitted QR returns `409 DUPLICATE_ADMISSION` and records `QR_DUPLICATE_ADMISSION_BLOCKED` in `audit_logs`.
4. **Role-Scoped Overrides:** `GATE_VERIFIER` staff can verify and admit valid bookings; overriding a `CAPACITY_SHORTAGE_PENDING` booking requires `Permission.ADMISSION_OVERRIDE` (`SUPERVISOR`, `TEMPLE_ADMIN`, `EMERGENCY_SUPERVISOR`) and logs `ADMISSION_OVERRIDDEN`.
5. **Manual Reference Fallback:** Staff can verify and admit using the opaque `bookingRef` (`AF-xxxxxx`) if a devotee's printed QR is damaged or camera hardware is unavailable.
