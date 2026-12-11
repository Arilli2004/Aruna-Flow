import type { PipelineStage, ResearchSource } from '../types/public';

export const DISCLAIMER_TEXT = {
  en: 'Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.',
  ta: 'தொடர்புடைய அதிகாரிகளின் மதிப்பீட்டிற்காக முன்மொழியப்பட்ட சுயாதீன கண்டுபிடிப்பு முன்மாதிரி. இது அதிகாரப்பூர்வ அரசு சேவை அல்ல.',
};

export const NAV_LINKS = [
  { to: '/', label: { en: 'Home', ta: 'முகப்பு' } },
  { to: '/problem', label: { en: 'Problem', ta: 'சிக்கல்' } },
  { to: '/innovation', label: { en: 'Innovation', ta: 'புதுமை' } },
  { to: '/how-it-works', label: { en: 'How It Works', ta: 'செயல்முறை' } },
  { to: '/technology', label: { en: 'Technology', ta: 'தொழில்நுட்பம்' } },
  { to: '/safety', label: { en: 'Safety', ta: 'பாதுகாப்பு' } },
  { to: '/roadmap', label: { en: 'Roadmap', ta: 'வரைபடம்' } },
  { to: '/proposal', label: { en: 'Proposal', ta: 'முன்மொழிவு' } },
  { to: '/research', label: { en: 'Research', ta: 'ஆய்வுகள்' } },
  { to: '/contact', label: { en: 'Contact', ta: 'தொடர்பு' } },
] as const;

export const HERO_CONTENT = {
  eyebrow: {
    en: 'ARUNA FLOW • Public-Sector Crowd Intelligence Proposal for TN HR&CE',
    ta: 'அருணா ஃப்ளோ • தமிழ்நாடு இந்து சமய அறநிலையத்துறைக்கான முன்மொழிவு',
  },
  title: {
    en: 'Safer Darshan. Smarter Crowd Flow.',
    ta: 'பாதுகாப்பான தரிசனம். சீரான கூட்ட மேலாண்மை.',
  },
  subtitle: {
    en: 'An intelligent crowd-management and devotee-safety platform designed to support a more peaceful and dignified temple experience.',
    ta: 'பக்தர்களின் பாதுகாப்பையும் அமைதியான, கண்ணியமான தரிசன அனுபவத்தையும் மேம்படுத்த வடிவமைக்கப்பட்ட அறிவார்ந்த கூட்ட மேலாண்மை தளம்.',
  },
  primaryCta: { en: 'Explore the Platform', ta: 'தளத்தை ஆராய்க' },
  secondaryCta: { en: 'View Live Demonstration', ta: 'நேரடி செயல் விளக்கம்' },
};

export const FOUR_CAPABILITIES = [
  {
    id: 'monitoring',
    title: { en: 'Intelligent Crowd Monitoring', ta: 'அறிவார்ந்த கூட்ட கண்காணிப்பு' },
    tag: 'PROPOSED_FEATURE' as const,
    summary: {
      en: 'Aggregated zone-level occupancy, entry/exit counts, and movement speed across four sequential enclosures without facial recognition or individual tracking.',
      ta: 'முக அடையாளம் அல்லது தனிநபர் கண்காணிப்பு இன்றி, நான்கு வரிசை மண்டலங்களில் மொத்த கூட்ட அளவு மற்றும் நகர்வு வேகத்தை கண்காணித்தல்.',
    },
  },
  {
    id: 'bottleneck',
    title: { en: 'Sanctum Bottleneck Intelligence', ta: 'கருவறை நெரிசல் பகுப்பாய்வு' },
    tag: 'PROPOSED_FEATURE' as const,
    summary: {
      en: 'Distinguishes normal flow, slowdowns, unexpected sanctum stoppages, planned ritual pauses (abhishekam/deeparadhana), and sensor faults.',
      ta: 'சாதாரண நகர்வு, மெதுவான நகர்வு, எதிர்பாராத தாமதம், திட்டமிட்ட பூஜை இடைவேளை மற்றும் சென்சார் கோளாறு ஆகியவற்றை வேறுபடுத்தி அறிதல்.',
    },
  },
  {
    id: 'adaptive',
    title: { en: 'Adaptive Queue Management', ta: 'தகவமைப்பு வரிசை மேலாண்மை' },
    tag: 'PROPOSED_FEATURE' as const,
    summary: {
      en: 'Links downstream sanctum capacity directly to upstream holding recommendations (CONTINUE, REDUCE, PAUSE) with mandatory human operator approval.',
      ta: 'கருவறை அணுகல் திறனுக்கு ஏற்ப வெளிப்புற வரிசை அனுமதியை மனித மேற்பார்வையுடன் சீரமைக்கும் பரிந்துரைகள்.',
    },
  },
  {
    id: 'devotee',
    title: { en: 'Devotee-Centric Waiting', ta: 'பக்தர் நலன் சார்ந்த காத்திருப்பு' },
    tag: 'PROPOSED_FEATURE' as const,
    summary: {
      en: 'Girivalam-aware reporting windows, Tamil and English guidance, dedicated senior/accessibility support, and full offline counter/board parity.',
      ta: 'கிரிவலம் முடிக்கும் நேரத்திற்கு ஏற்ப தகவல், தமிழ்-ஆங்கில வழிகாட்டுதல், முதியோர்/மாற்றுத்திறனாளி முன்னுரிமை மற்றும் இணையமில்லா கவுண்டர் வசதி.',
    },
  },
];

export const INNOVATION_MODULES = [
  {
    number: '01',
    name: 'Sanctum Flow Guardian',
    nameTa: 'கருவறை ஓட்டக் காவலன்',
    purpose: 'Downstream Bottleneck & Density Protection',
    description:
      'Monitors zone occupancy ratios, net accumulation (Entries - Exits), and flow velocity inside inner mandapam corridors (Z3–Z4) before density approaches NDMA caution thresholds (4–5 persons/m²).',
    mechanism:
      'Continuously computes rolling flow ratio and occupancy saturation across sequential zones, flagging upstream accumulation before compression waves form.',
  },
  {
    number: '02',
    name: 'Queue Stoppage Diagnosis',
    nameTa: 'வரிசை நிறுத்தக் காரணப் பகுப்பாய்வு',
    purpose: 'Context-Aware Alerting Without False Alarms',
    description:
      'Not every stopped queue is an emergency. Temple darshan routinely pauses for sanctioned rituals such as abhishekam, alankaram, or deeparadhana.',
    mechanism:
      'Classifies stationary queues across configurable detection windows into NORMAL, SLOW, STOPPED (unexpected), PLANNED_RITUAL_PAUSE, or SENSOR_FAILURE—preventing alarm fatigue.',
  },
  {
    number: '03',
    name: 'Adaptive Admission Control',
    nameTa: 'மனித மேற்பார்வை அனுமதி கட்டுப்பாடு',
    purpose: 'From Crowd Detection to Coordinated Action',
    description:
      'Translates downstream saturation into clear, auditable operator recommendations: CONTINUE, REDUCE, PAUSE, or MANUAL_REVIEW.',
    mechanism:
      'Enforces a strict human-in-the-loop boundary: software never actuates gates autonomously; authorized HR&CE/temple operators review and log every operational decision.',
  },
  {
    number: '04',
    name: 'Girivalam-Aware Waiting',
    nameTa: 'கிரிவல நேர ஒருங்கிணைப்பு',
    purpose: 'Coordinating 14-km Circumambulation & Darshan Entry',
    description:
      'Built around the field hypothesis that devotees completing the 14-km Girivalam walk often converge simultaneously on temple queues without visibility into inner wait times.',
    mechanism:
      'Provides optional Girivalam-completion reporting windows and shaded outer-zone staging guidance to reduce standing crush inside enclosed inner prakarams.',
  },
  {
    number: '05',
    name: 'Offline Devotee Access',
    nameTa: 'இணையம் மற்றும் கைபேசி இல்லாத அணுகல்',
    purpose: 'Inclusive Design Under Temple Mobile-Phone Restrictions',
    description:
      'Recognizes verified HR&CE policy prohibiting mobile phones inside Arunachaleswarar Temple premises and serves elderly or non-smartphone devotees equally.',
    mechanism:
      'Pairs optional digital lookup with physical token counters, printed slip windows, public Tamil/English LED display boards, and volunteer-assisted accessibility desks.',
  },
];

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 1,
    code: 'STAGE_01',
    title: { en: 'Physical Queue Observations', ta: 'நேரடி வரிசை அவதானிப்பு' },
    subtitle: {
      en: 'Zone crossings across Z1 (Outer) through Z4 (Sanctum Approach)',
      ta: 'Z1 முதல் Z4 வரையிலான மண்டல நுழைவு மற்றும் வெளியேற்றம்',
    },
    inputs: ['Overhead ToF / thermal crossing pulses (non-visual)', 'Volunteer manual gate tallies'],
    processing: 'Captures directional pedestrian flux without optical face capture or biometric storage.',
    outputs: ['Anonymous interval Entry (E) and Exit (X) counts'],
    safetyGuard: 'No facial recognition, no Aadhaar/device tracking in queue telemetry.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Z4 Inflow / Outflow', metricValue: '24 / 23 per min', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'Steady flow; outer holding balanced.' },
      pournami: { metricLabel: 'Z1 Inflow / Z4 Outflow', metricValue: '68 / 26 per min', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Pournami surge filling Z1–Z2 faster than sanctum clearance.' },
      ritual_pause: { metricLabel: 'Z4 Exit Rate', metricValue: '0 per min (Ritual Schedule)', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Authorized Abhishekam pause active; holding devotees comfortably in Z1.' },
      sensor_fault: { metricLabel: 'Z3 Counter Heartbeat', metricValue: 'TIMEOUT (>45s)', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Counter Z3-B offline; switched to volunteer clicker fallback.' },
    },
  },
  {
    id: 2,
    code: 'STAGE_02',
    title: { en: 'Sensor & Manual Inputs', ta: 'சென்சார் மற்றும் பணியாளர் உள்ளீடு' },
    subtitle: {
      en: 'Dual-channel ingestion with manual override parity',
      ta: 'தானியங்கி மற்றும் பணியாளர் கையொப்ப உள்ளீடு',
    },
    inputs: ['Edge counter packets (simulated in prototype)', 'Supervisor ritual-pause toggle'],
    processing: 'Validates payload bounds, checks sensor heartbeat freshness, and tags source_mode.',
    outputs: ['Validated CrowdReading record (UTC timestamp)'],
    safetyGuard: 'Manual tally mode seamlessly replaces missing sensor streams during outages.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Telemetry Source', metricValue: 'SIMULATED + VERIFIED', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'All 4 zone heartbeats active.' },
      pournami: { metricLabel: 'Telemetry Source', metricValue: 'HIGH-LOAD STREAM', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Peak arrival cadence logged across Z1/Z2.' },
      ritual_pause: { metricLabel: 'Ritual Flag', metricValue: 'AUTH_PAUSE = TRUE', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Temple office logged 20-min scheduled ritual window.' },
      sensor_fault: { metricLabel: 'Health Status', metricValue: 'DEGRADED (Z3 OFFLINE)', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Alert raised as SENSOR_FAILURE, not crowd panic.' },
    },
  },
  {
    id: 3,
    code: 'STAGE_03',
    title: { en: 'Edge & Boundary Aggregation', ta: 'தரவு ஒருங்கிணைப்பு' },
    subtitle: {
      en: 'Privacy-preserving aggregation before persistence',
      ta: 'தனிநபர் விவரம் இல்லாத மண்டல சுருக்கம்',
    },
    inputs: ['Validated zone counts', 'Configured prototype zone capacities'],
    processing: 'Computes Net Accumulation (E - X), Flow Ratio (X / E), and Zone Occupancy %.',
    outputs: ['Aggregated zone state vector (zero PII)'],
    safetyGuard: 'Safe division handling when E = 0; preserves data integrity under bursts.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Net Accumulation (Z3)', metricValue: '+1 / min (42% full)', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'Within Fruin LoS B/C comfort band.' },
      pournami: { metricLabel: 'Net Accumulation (Z2)', metricValue: '+28 / min (81% full)', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Positive accumulation detected upstream of sanctum.' },
      ritual_pause: { metricLabel: 'Z4 Occupancy', metricValue: '64% (Held steady)', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Inner corridor kept below saturation during ritual.' },
      sensor_fault: { metricLabel: 'Z3 Occupancy', metricValue: 'STALE (Last: 58%)', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Stale count flagged visually so operators never trust blind numbers.' },
    },
  },
  {
    id: 4,
    code: 'STAGE_04',
    title: { en: 'Crowd Flow Intelligence', ta: 'கூட்ட நகர்வு பகுப்பாய்வு' },
    subtitle: {
      en: 'Deterministic stoppage classification & bottleneck diagnosis',
      ta: 'நெரிசல் மற்றும் வரிசை நிறுத்த வகைப்பாடு',
    },
    inputs: ['Rolling 90s observation window', 'Downstream zone states Z1 -> Z4'],
    processing: 'Distinguishes NORMAL, SLOW, unexpected STOPPED, PLANNED_RITUAL_PAUSE, and SENSOR_FAILURE.',
    outputs: ['ZoneQueueEvent & bottleneck severity'],
    safetyGuard: 'Deterministic, auditable rule thresholds—no opaque black-box overrides.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Sanctum Guardian State', metricValue: 'NORMAL across Z1–Z4', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'No bottlenecks detected.' },
      pournami: { metricLabel: 'Bottleneck Diagnosis', metricValue: 'Z3–Z4 Funnel Slowdown', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Downstream flow ratio dropped to 0.54.' },
      ritual_pause: { metricLabel: 'Diagnosis', metricValue: 'Sanctioned Ritual Hold', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Wait estimate updated transparently without false emergency.' },
      sensor_fault: { metricLabel: 'Diagnosis', metricValue: 'Telemetry Gap in Z3', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Human verification requested at North Prakaram gate.' },
    },
  },
  {
    id: 5,
    code: 'STAGE_05',
    title: { en: 'Admission Recommendations', ta: 'அனுமதி பரிந்துரை இயந்திரம்' },
    subtitle: {
      en: 'Downstream-aware pacing guidance (CONTINUE / REDUCE / PAUSE)',
      ta: 'கீழ்நிலை கொள்ளளவிற்கு ஏற்ப பரிந்துரைகள்',
    },
    inputs: ['Target zone state', 'All downstream zones (Zi+1 .. Z4)', 'Active safety incidents'],
    processing: 'Evaluates safety priority: never pushes devotees into an already saturated downstream zone.',
    outputs: ['Timestamped AdmissionRecommendation + rationale'],
    safetyGuard: 'Strictly advisory; cannot trigger physical barriers or turnstiles.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Recommendation', metricValue: 'CONTINUE (100% gate cadence)', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'Downstream occupancy < 75%.' },
      pournami: { metricLabel: 'Recommendation', metricValue: 'REDUCE (Pace Z1->Z2 by 50%)', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Protects inner prakaram from exceeding safe threshold.' },
      ritual_pause: { metricLabel: 'Recommendation', metricValue: 'PAUSE Z2->Z3 Entry', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Prevents enclosed corridor crowding while sanctum is closed.' },
      sensor_fault: { metricLabel: 'Recommendation', metricValue: 'MANUAL_REVIEW Required', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Automated pacing paused until manual tally confirmed.' },
    },
  },
  {
    id: 6,
    code: 'STAGE_06',
    title: { en: 'Authorized Operator Response', ta: 'அதிகாரி ஒப்புதல் மற்றும் நடவடிக்கை' },
    subtitle: {
      en: 'Human-supervised execution & immutable audit logging',
      ta: 'மனித மேற்பார்வை ஒப்புதல் மற்றும் தணிக்கை பதிவு',
    },
    inputs: ['System recommendation', 'Authenticated HR&CE / Temple Operator decision'],
    processing: 'Records APPROVED / OVERRIDDEN / DEFERRED decision with operator ID, note, and UTC time.',
    outputs: ['Immutable OperatorAction audit trail'],
    safetyGuard: 'Role-Based Access Control (RBAC); Government Reviewer role stays read-only.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Operator Action', metricValue: 'Routine Monitoring', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'No gate throttling required.' },
      pournami: { metricLabel: 'Operator Action', metricValue: 'Approved 50% Pacing', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Z1 shaded holding volunteers notified via radio/board.' },
      ritual_pause: { metricLabel: 'Operator Action', metricValue: 'Approved Temporary Hold', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Bilingual PA & display boards announce 20-min pause.' },
      sensor_fault: { metricLabel: 'Operator Action', metricValue: 'Manual Tally Active', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Supervisor logged manual count 150/260 for Z3.' },
    },
  },
  {
    id: 7,
    code: 'STAGE_07',
    title: { en: 'Queue Monitoring & Evaluation', ta: 'தொடர் கண்காணிப்பு மற்றும் தகவல்' },
    subtitle: {
      en: 'Devotee wait transparency & post-event operational analytics',
      ta: 'பக்தர் அறிவிப்பு மற்றும் செயல்பாட்டு ஆய்வு',
    },
    inputs: ['Confirmed zone states', 'Operator actions', 'Incident resolution records'],
    processing: 'Updates public wait windows, bilingual announcements, and CSV/audit reports.',
    outputs: ['Devotee board updates & baseline comparison analytics'],
    safetyGuard: 'All demonstration outputs visibly watermarked SIMULATED / DEMO.',
    sampleScenarioValue: {
      normal: { metricLabel: 'Est. Wait Window (Demo)', metricValue: '30–45 min (Simulated)', status: 'NORMAL', recommendation: 'CONTINUE', operatorNote: 'Matches smooth weekday flow target.' },
      pournami: { metricLabel: 'Est. Wait Window (Demo)', metricValue: 'Updated every 2 min', status: 'SLOW', recommendation: 'REDUCE', operatorNote: 'Devotees informed before joining crowded outer line.' },
      ritual_pause: { metricLabel: 'Public Board Notice', metricValue: 'Abhishekam Pause • Resume ~15m', status: 'RITUAL_PAUSE', recommendation: 'PAUSE', operatorNote: 'Eliminates rumor-driven pushing in waiting lines.' },
      sensor_fault: { metricLabel: 'System Health Log', metricValue: 'Degraded Mode Documented', status: 'SENSOR_FAILURE', recommendation: 'MANUAL_REVIEW', operatorNote: 'Operations continue safely without single-point failure.' },
    },
  },
];

export const ROADMAP_PHASES = [
  {
    weeks: 'Weeks 1–2',
    stage: 'Software Prototype (Current Build)',
    status: 'In Progress — Public Site Complete',
    deliverables: [
      'Domain research, architecture & Annamalaiyar-inspired design system',
      'Public Government Presentation Website (10 routes, bilingual EN/TA, print proposal)',
      'Deterministic crowd/queue/admission/alert engines & SQLite schema',
    ],
    separationNote: 'Zero-budget local software only; all data explicitly simulated.',
  },
  {
    weeks: 'Weeks 3–4',
    stage: 'Operations, Devotee Portal & Simulation Lab',
    status: 'Scheduled Controlled Phases',
    deliverables: [
      'Temple Operations Control Room (/admin) with RBAC & Manual Fallback Mode',
      'Mobile-first English/Tamil Devotee Portal (/devotee) + offline board sync',
      '10-scenario Simulation Lab (/simulation) with Baseline vs. ARUNA FLOW comparison',
    ],
    separationNote: 'Still purely software-simulated; no field hardware attached.',
  },
  {
    weeks: 'Weeks 5–6',
    stage: 'Hardware Validation & Calibration (Post-Permission)',
    status: 'Requires Authority Authorization',
    deliverables: [
      'Bench validation of privacy-preserving ToF / IR / thermal overhead counters',
      'On-site measurement of prakaram widths, corridor capacities & ritual pause durations',
      'Offline/low-connectivity stress testing with volunteer tablet tallies',
    ],
    separationNote: 'Hardware procurement & temple site access subject to HR&CE approval.',
  },
  {
    weeks: 'Weeks 7–8',
    stage: 'Controlled Single-Zone Pilot & Government Evaluation',
    status: 'Requires HR&CE & District Police Sign-Off',
    deliverables: [
      'Shadow-mode trial on one non-intrusive holding zone alongside existing SOPs',
      'Independent usability audit with elderly devotees & temple staff',
      'STQC/GIGW 3.0 & DPDP Act 2023 security review before any wider deployment decision',
    ],
    separationNote: 'No operational authority until formal government evaluation passes.',
  },
];

export const RESEARCH_SOURCES: ResearchSource[] = [
  {
    id: 'SRC-01',
    institution: 'Tamil Nadu HR&CE — Arulmigu Arunachaleswarar Temple',
    title: 'Official Temple Administration & Booking Portal',
    domain: 'annamalaiyar.hrce.tn.gov.in',
    url: 'https://annamalaiyar.hrce.tn.gov.in',
    dateNote: 'Accessed 2026-12-11',
    classification: 'VERIFIED_FACT',
    summary:
      'Confirms administration under Tamil Nadu HR&CE Department, official online darshan/seva portals, and official temple schedules.',
  },
  {
    id: 'SRC-02',
    institution: 'Tamil Nadu HR&CE Department',
    title: 'State Temple Administration & Accessibility Provisions',
    domain: 'tnhrce.gov.in',
    url: 'https://tnhrce.gov.in',
    dateNote: 'Accessed 2026-12-11',
    classification: 'VERIFIED_FACT',
    summary:
      'Documents state-wide HR&CE e-services, senior citizen (60+) priority queue policies with government photo ID, and differently-abled facilitation across major temples.',
  },
  {
    id: 'SRC-03',
    institution: 'National Disaster Management Authority (NDMA), India',
    title: 'Managing Crowds at Events and Venues of Mass Gathering',
    domain: 'ndma.gov.in',
    url: 'https://www.ndma.gov.in',
    dateNote: 'Accessed 2026-12-11',
    classification: 'RESEARCH_FINDING',
    summary:
      'Establishes critical pedestrian density thresholds (1–2 persons/m² safe; 4–5 caution alerts; 6–7+ fluid compression hazard), four-tier spatial zoning, holding areas, and segregated ingress/egress.',
  },
  {
    id: 'SRC-04',
    institution: 'Chan, A. B., Liang, Z. S. J., & Vasconcelos, N. (IEEE CVPR)',
    title: 'Privacy-Preserving Crowd Monitoring: Counting People without People Models or Tracking',
    domain: 'svcl.ucsd.edu',
    url: 'https://svcl.ucsd.edu/projects/peoplecnt/',
    dateNote: 'Published 2008; Accessed 2026-12-11',
    classification: 'RESEARCH_FINDING',
    summary:
      'Demonstrates crowd-size estimation via holistic low-level motion/texture features and regression without facial recognition, individual detection, or personal tracking.',
  },
  {
    id: 'SRC-05',
    institution: 'Fruin, J. J. (Pedestrian Dynamics Standard)',
    title: 'Pedestrian Planning and Design — Level of Service (LoS A–F)',
    domain: 'Pedestrian Traffic Engineering Literature',
    url: 'https://trid.trb.org',
    dateNote: 'Published 1971; Accessed 2026-12-11',
    classification: 'RESEARCH_FINDING',
    summary:
      'Establishes the fundamental speed-density-flow relationship showing total throughput collapses when downstream density enters Level of Service E/F.',
  },
  {
    id: 'SRC-06',
    institution: 'MeitY / NIC / STQC / CERT-In, Government of India',
    title: 'DPDP Act 2023 & Guidelines for Indian Government Websites and Apps (GIGW 3.0)',
    domain: 'guidelines.india.gov.in',
    url: 'https://guidelines.india.gov.in',
    dateNote: 'DPDP 2023 / GIGW 3.0; Accessed 2026-12-11',
    classification: 'VERIFIED_FACT',
    summary:
      'Mandates data minimization, bilingual privacy notices, WCAG 2.1 Level AA (IS 17802) accessibility under the RPwD Act, and CERT-In OWASP Top 10 cybersecurity baselines.',
  },
];
