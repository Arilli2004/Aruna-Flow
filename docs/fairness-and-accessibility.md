# ARUNA FLOW — Fairness, Accessibility & Ethical Crowd Safety Principles

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

---

## 1. Scheduling Fairness Guarantees
1. **No Discriminatory Ranking:** Scheduling never prioritizes devotees by income, caste, religion, or social status.
2. **No Unfair Direct-Darshan Jumping:** Direct-darshan devotees are not automatically pushed ahead of Girivalam pilgrims when doing so would saturate downstream capacity.
3. **Zero Paid Priority:** The prototype never sells expedited darshan. The existing ₹50 `SPECIAL_50` option is modeled strictly as a separate category configuration with live payment disabled.
4. **Explainable Allocation:** Every booking records a plain-language `allocationReason` explaining the window, journey timing, capacity, and accessibility factors used.

---

## 2. Senior Citizen, Disability & Family Caregiver Safeguards
- **Configurable Policy:** `senior_citizen_min_age` defaults to `60` and is configurable by Temple Administrators (`PUT /api/scheduling/settings`).
- **Group & Caregiver Unity:** Family and group bookings reserve all member seats atomically in a single transaction (`seats_reserved == party_size`), preventing vulnerable seniors or children (`<14`, guardian-linked) from being split across different slots.
- **Safe Assisted Admission:** Staff verification screens highlight an **Assisted Admission Indicator** so elderly and mobility-impaired devotees are routed to physically accessible, staffed ramps—never crammed into an unsafe overcrowded lane.

---

## 3. Mandatory Offline & Phone-Free Parity
Given HR&CE rules prohibiting mobile phones inside Arunachaleswarar Temple premises, all registration, QR verification, and Girivalam checkpoint features support physical counter assistance, manual booking reference lookup, and public display board announcements.
