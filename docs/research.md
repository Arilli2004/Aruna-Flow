# ARUNA FLOW — Domain Research & Source Register

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Document Type:** Research Report & Evidence Register  
**Prepared:** December 11, 2026  
**Scope:** Physical, administrative, regulatory, crowd-safety, and technological context for **ARUNA FLOW** (*Adaptive Real-time Understanding, Navigation and Admission Flow for Temples*), contextualized for Arulmigu Arunachaleswarar Temple (Tiruvannamalai, Tamil Nadu) and the Tamil Nadu Hindu Religious and Charitable Endowments (HR&CE) Department.

---

## 1. Epistemic Classification Standard

To maintain strict factual integrity for government and engineering review, every statement in this project is classified into one of five categories:

| Classification | Definition | Examples in ARUNA FLOW |
|---|---|---|
| **Verified Fact** | Publicly documented architectural, legal, or administrative fact observed in official portals, statutory texts, or reputable primary sources. | Arunachaleswarar Temple spans ~25 acres with 5 prakarams and 9 gopurams; HR&CE manages the official portal `annamalaiyar.hrce.tn.gov.in`. |
| **Research Finding** | Peer-reviewed scientific, disaster-management, or engineering standard from literature or government guidelines. | Fruin's Level of Service (1971); NDMA critical crowd-density thresholds (4–5 persons/m² warning; 6–7+ fluid transition); Chan et al. (CVPR 2008) privacy-preserving regression counting. |
| **Engineering Assumption** | Explicit, configurable parameter or hypothesis used to design and test the software prototype prior to field calibration. | Zone capacities (Z1–Z4), stoppage detection windows (e.g., 90 s threshold), Girivalam completion-to-darshan arrival curves. |
| **Proposed Feature** | Software or operational workflow proposed by ARUNA FLOW for authority evaluation; not currently deployed. | Sanctum Flow Guardian stoppage classifier, Adaptive Admission Control recommendations (`CONTINUE`/`REDUCE`/`PAUSE`), human-in-the-loop audit log. |
| **Simulated Demonstration Data** | Synthetic time-series, incident feeds, and devotee tokens generated locally for demonstration and scenario testing. | All metrics, occupancy numbers, wait-time estimates, and Baseline vs. ARUNA FLOW comparisons shown in `/admin`, `/devotee`, and `/simulation`. |

**User-Reported Observation (Hypothesis Requiring Field Validation):**  
A core motivating observation for this proposal is that a devotee can complete the 14-km Girivalam circumambulation in approximately four hours and subsequently face several additional hours of darshan waiting inside or approaching the temple, even on a normal weekday. This is recorded strictly as a **user-reported observation / field hypothesis**, not an independently measured temple-wide statistic.

---

## 2. Detailed Research Findings by Topic

### 2.1 Arunachaleswarar Temple Physical & Architectural Context *(Verified Facts)*
- **Location & Significance:** Arulmigu Arunachaleswarar Temple (Annamalaiyar Temple) is situated at the foothills of Annamalai Hill in Tiruvannamalai, Tamil Nadu, administered under the Tamil Nadu HR&CE Department (`annamalaiyar.hrce.tn.gov.in`).
- **Complex Footprint:** The temple complex covers approximately **25 acres** (~10 hectares). Its outer compound walls measure roughly 700 ft (east and west), 1,479 ft (south), and 1,590 ft (north).
- **Concentric Prakarams (Five Enclosures):**
  1. **First & Second Prakarams:** Innermost sanctum precincts housing the main shrine of Arunachaleswarar (Agni Lingam) and Unnamulai Amman, along with the 63 Nayanmar corridors.
  2. **Third Prakaram:** Features carved stone pillared mandapams; connects inward toward the sanctum core.
  3. **Fourth Prakaram:** Houses major halls and shrines including Hoysala King Veera Ballala III's statue.
  4. **Fifth (Outermost) Prakaram:** Large open courtyards, sacred tanks (*Sivaganga Theertham* and *Brahma Theertham*), and the Thousand-Pillared Hall.
- **Nine Gopurams:** Including the 11-tier Eastern *Rajagopuram* (~217 ft / 66 m), Northern *Ammani Amman Gopuram*, Southern *Thirumanjana Gopuram*, Western *Pei Gopuram*, and inner *Kili* and *Vallala Maharaja Gopurams*.
- **Architectural Implication for Crowd Flow:** Movement from the outer fifth prakaram inward to the first/second prakaram passes through sequential stone thresholds and narrower inner mandapam corridors. Downstream capacity naturally narrows near the sanctum approach, creating structural choke points when upstream entry is unthrottled.

### 2.2 Existing Darshan, Queue & Girivalam Context *(Verified Facts + Reported Ranges)*
- **Official HR&CE Booking:** The temple's official portal (`annamalaiyar.hrce.tn.gov.in`) provides online booking for special entry darshan (e.g., ₹50 special entry tickets), *sevas*, and *abhishekam*, as well as restricted festival passes (such as ~3,000 Aadhaar-verified free passes split between Bharani Deepam and Maha Deepam during Karthigai Deepam).
- **Standard vs. Peak Timings:** General temple timings typically run from ~5:30 AM to 8:00/9:00 PM with an afternoon closure window (~12:30 PM to 3:30 PM), adjusted during Pournami and major festivals.
- **Mobile Phone Prohibition & Dress Code:** HR&CE enforces a strict ban on mobile phones inside temple premises and requires traditional dress. **Design implication:** Any devotee portal cannot assume devotees carry smartphones inside inner temple queues; physical token counters, printed slips, public display boards, and volunteer assistance are mandatory first-class channels.
- **Girivalam & Pournami Surge:** The 14-km Girivalam circumambulation path around Annamalai Hill is an open public road requiring no ticket. On monthly **Pournami (Full Moon)** days, hundreds of thousands of pilgrims undertake Girivalam and seek temple darshan; reported general-queue waits on Pournami range from 3 to 7+ hours (compared with ~30–45 minutes reported on non-peak weekdays by pilgrim guides). During **Karthigai Deepam**, total town footfall is reported at 35 to 50 lakh (3.5–5 million) pilgrims.

### 2.3 Tamil Nadu HR&CE & Publicly Documented Crowd Initiatives *(Verified Facts)*
- **HR&CE Modernization & Accessibility:** Across major Tamil Nadu temples (e.g., Tiruchendur, Palani, Tiruttani, Tiruvannamalai), HR&CE operates:
  - Dedicated online portals (`tnhrce.gov.in` and temple subdomains) for darshan slots and *annadhanam*.
  - Separate priority queues for senior citizens (typically 60+ with original government photo ID), pregnant women, and persons with disabilities, alongside assistive infrastructure (ramps, wheelchairs, battery vehicles at select complexes, rope-cars/winches at hill shrines).
- **Police & District Administration Crowd Tech (Karthigai Deepam):** Public news reporting (*The Hindu*, *DT Next*, *ANI News*) documents that Tamil Nadu Police and District Administration deploy CCTV networks across the temple, *mada* streets, and 14-km Girivalam route, watchtowers, zig-zag barricading, peripheral shuttle bus stands, child-safety ID wristbands, and AI-assisted crowd-density alert systems calibrated to 4–5 persons/m² thresholds during mega-festivals.
- **Identified Operational Gap Addressed by ARUNA FLOW:** Existing mega-event CCTV surveillance focuses primarily on *macro density detection* during peak festivals (like Karthigai Deepam) or *advance online ticket booking* for special slots. There is a clear opportunity for an **everyday and Pournami-ready, zone-linked queue-flow intelligence layer** that connects *sanctum approach stoppage diagnosis* directly to *upstream admission pacing* and *Girivalam-aware waiting communication*—without requiring facial recognition or biometric tracking.

### 2.4 Crowd Safety Science & Bottleneck Engineering *(Research Findings)*
- **NDMA Guidelines (*Managing Crowds at Events and Venues of Mass Gathering*):**
  - Classifies crowd disasters as preventable man-made emergencies where fatalities primarily result from **compressive/positional asphyxia** in high-density crushes rather than trampling.
  - Defines key density regimes:
    - **1–2 persons/m²:** Free-flow safe movement.
    - **4–5 persons/m²:** Warning/caution threshold; constant physical contact, loss of personal autonomy; automated alerts and entry hold-backs required.
    - **6–7+ persons/m²:** Critical fluid-transition phase; shockwaves propagate uncontrollably; lateral forces can exceed 4,000 N.
  - Mandates **four-tier spatial zoning** (buffer/holding areas, core venue, sterile emergency corridors, wide egress), **serpentine/zig-zag barricades** to break forward pressure, and **physically separated ingress and egress**.
- **Fruin's Level of Service (LoS, 1971) & Pedestrian Fundamental Diagram:**
  - Relates **Density ($D$, ped/m²)**, **Speed ($V$, m/s)**, and **Flow ($Q = D \times V$, ped/m·s)**.
  - Above critical density (Fruin LoS E/F), flow *drops* sharply as speed collapses—meaning **admitting more people into a saturated downstream zone reduces total darshan throughput while elevating crush risk**. This physical law underpins ARUNA FLOW's core principle: *safety-first adaptive admission throttling protects both devotee dignity and steady long-term throughput.*

### 2.5 Privacy-Preserving Crowd Monitoring *(Research Findings)*
- **Non-Biometric Counting:** Chan, Liang, and Vasconcelos (*"Privacy-Preserving Crowd Monitoring: Counting People without People Models or Tracking"*, IEEE CVPR 2008) demonstrated accurate crowd size estimation via holistic low-level motion/texture features and regression, explicitly avoiding individual detection, facial recognition, or persistent identity tracking.
- **Privacy-Preserving IoT Modalities:**
  - Overhead **Time-of-Flight (ToF) / depth sensors** and **low-resolution thermal arrays** count directional crossings without capturing facial imagery.
  - **Bidirectional IR beam / turnstile counters** or **manual volunteer tablet tallies** provide zero-PII zone entry/exit counts.
  - **Randomized/hashed BLE or Wi-Fi probing** (via Bloom filters) estimates coarse dwell times without storing device MAC addresses.
- **ARUNA FLOW Architectural Commitment:** Zero facial recognition, zero biometric identification, zero persistent individual tracking, and strict preference for aggregated zone-level occupancy telemetry.

### 2.6 Indian Data Protection, Accessibility & Cybersecurity Requirements *(Verified Statutory & Guideline Frameworks)*
- **Digital Personal Data Protection (DPDP) Act, 2023:**
  - Requires Data Fiduciaries to minimize personal data collection, provide transparent notices in English and regional languages (Schedule VIII languages including Tamil), enforce purpose limitation and configurable retention, and implement "reasonable security safeguards" against breaches.
  - ARUNA FLOW aligns by minimizing PII (demo tokens require no Aadhaar, phone, or email; optional display label + party size + accessibility flag only) and expiring/anonymizing transient queue tokens.
- **GIGW 3.0 (Guidelines for Indian Government Websites and Apps) & IS 17802 / RPwD Act, 2016:**
  - Mandates **WCAG 2.1 Level AA** compliance across web and mobile surfaces: keyboard navigability, visible focus rings, minimum 4.5:1 text contrast, screen-reader semantics, bilingual regional-language support (English + Tamil), and accessible document/print views.
  - Incorporates CERT-In cybersecurity controls: OWASP Top 10 defenses, parameterized queries, strict RBAC, audit logging, input validation, rate limiting, and secure HTTP headers.

---

## 3. Source Register

| # | Source / Institution | Reference / Domain | Date / Accessed | Key Verified Findings Used |
|---|---|---|---|---|
| 1 | Tamil Nadu HR&CE — Arulmigu Arunachaleswarar Temple Official Portal | `https://annamalaiyar.hrce.tn.gov.in` | Accessed 2026-12-11 | Official administration under TN HR&CE; online darshan/seva booking; official temple timings and rules. |
| 2 | Tamil Nadu HR&CE Department Portal | `https://tnhrce.gov.in` | Accessed 2026-12-11 | State-wide temple administration, senior citizen/differently-abled facilitation policies, online token frameworks. |
| 3 | Architectural & Historical References on Arunachaleswarar Temple | `tiruvannamalaiguide.com`, `arunachalamtemple.org`, `wikipedia.org` | Accessed 2026-12-11 | ~25-acre footprint; 5 concentric prakarams; 9 gopurams including ~217-ft 11-tier Rajagopuram; 14-km Girivalam route. |
| 4 | Press Reports on Karthigai Deepam & Pournami Crowd Operations | *The Hindu*, *DT Next*, *ANI News*, *Deccan Chronicle* (via web search) | Accessed 2026-12-11 | ~3,000 Aadhaar-linked festival passes; 35–50 lakh Karthigai Deepam pilgrims; CCTV density monitoring (4–5/m²); mobile phone ban inside temple; zig-zag barricades & peripheral shuttles. |
| 5 | National Disaster Management Authority (NDMA), India | *Managing Crowds at Events and Venues of Mass Gathering* | Accessed 2026-12-11 | Density regimes (1–2 safe, 4–5 caution, 6–7+ fluid phase); compressive asphyxia risk; 4-tier spatial zoning; holding areas; segregated ingress/egress. |
| 6 | Chan, A. B., Liang, Z. S. J., & Vasconcelos, N. | *"Privacy-Preserving Crowd Monitoring: Counting People without People Models or Tracking"*, IEEE CVPR 2008 (`svcl.ucsd.edu`) | Published 2008; Accessed 2026-12-11 | Holistic feature regression for crowd counting without individual detection, face recognition, or personal tracking. |
| 7 | Fruin, J. J. & Pedestrian Dynamics Literature | *Pedestrian Planning and Design* (1971) / Fundamental Diagram | Accessed 2026-12-11 | Level of Service (A–F); speed-density-flow collapse above critical density (LoS E/F). |
| 8 | MeitY / NIC / STQC / CERT-In | **DPDP Act, 2023** & **GIGW 3.0** (`india.gov.in`, `s3waas.gov.in`, `vikaspedia.in`) | Enacted 2023; Accessed 2026-12-11 | Data minimization, bilingual privacy notices, WCAG 2.1 Level AA (IS 17802), RPwD Act alignment, CERT-In OWASP security baseline. |

---

## 4. Explicit Gaps & Field Validation Requirements

Before any physical pilot at Arunachaleswarar Temple, the following parameters **must** be measured on-site with HR&CE and district authorities rather than assumed:
1. Exact usable floor area (m²) and structural bottleneck widths of each prakaram/mandapam corridor (Z1–Z4).
2. Measured baseline darshan service rate (devotees/minute) during normal weekdays, weekends, and Pournami days, and during planned ritual pauses (*abhishekam* / *deeparadhana*).
3. Measured arrival-time distribution of Girivalam walkers transitioning to temple darshan queues.
4. Authorized SOP thresholds for `REDUCE` and `PAUSE` admission triggers under temple and police command protocols.
