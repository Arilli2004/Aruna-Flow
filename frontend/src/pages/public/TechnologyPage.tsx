import { Cpu, Database, Lock, Radio, Server, Wifi } from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';

const TECH_STACK = [
  {
    icon: Cpu,
    layer: 'Frontend Presentation & Control UI',
    items: ['React 18 + TypeScript (Strict)', 'Vite + Tailwind CSS', 'Lucide React + Recharts', 'React Router + Bilingual EN/TA'],
    rationale: 'Accessible, responsive, high-contrast public-sector interfaces with tabular telemetry numbers and print-ready proposal views.',
  },
  {
    icon: Server,
    layer: 'Backend API & Deterministic Engines',
    items: ['Python 3 + FastAPI', 'Pydantic v2 Schema Validation', 'Pure Deterministic Flow Engines', 'OpenAPI 3.x Contract'],
    rationale: 'Auditable, unit-testable queue math (net accumulation, flow ratio, stoppage window, downstream-aware admission) without black-box opacity.',
  },
  {
    icon: Database,
    layer: 'Relational Persistence',
    items: ['SQLite (Zero-Budget Local)', 'SQLAlchemy 2.0 ORM', 'PostgreSQL-Ready DDL & Indexes', 'UTC Timestamp Storage'],
    rationale: 'Starts zero-cost on a single local server while maintaining clean repository seams for PostgreSQL deployment after pilot approval.',
  },
  {
    icon: Wifi,
    layer: 'Live Telemetry & Simulation',
    items: ['WebSockets (/ws/live)', 'Background Simulation Worker', 'Baseline vs. ARUNA FLOW Comparator', 'CSV Analytics Export'],
    rationale: 'Streams live simulated zone updates to operations screens while allowing graceful REST polling fallback on unstable networks.',
  },
  {
    icon: Radio,
    layer: 'Future Hardware & Edge Integration Seams',
    items: ['Overhead Time-of-Flight / Thermal Counters', 'Bidirectional IR Gates', 'Volunteer Manual Tally Tablets', 'Public LED Display Adapters'],
    rationale: 'Hardware-agnostic ingestion interface allows starting with manual/simulated tallies and connecting approved non-visual sensors later.',
  },
  {
    icon: Lock,
    layer: 'Privacy-Preserving Analytics & Security',
    items: ['Zero Facial Recognition', 'Zero Biometric Storage', 'Role-Based Access Control (5 Roles)', 'Immutable Operator Audit Log'],
    rationale: 'Aligned with Chan et al. (CVPR 2008) aggregate counting principles, India DPDP Act 2023 minimization, and CERT-In OWASP baselines.',
  },
];

export function TechnologyPage() {
  const { language } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          Technology Stack &amp; Zero-Budget Open-Source Architecture
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Every component in ARUNA FLOW uses proven open-source software with zero licensing fees, zero paid cloud APIs, and clean boundaries for future government infrastructure integration.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TECH_STACK.map((block) => {
          const Icon = block.icon;
          return (
            <article key={block.layer} className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone flex flex-col justify-between">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-maroon-50 text-maroon-700 border border-maroon-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-maroon-900">{block.layer}</h2>
                <ul className="mt-3 space-y-1.5 text-sm font-medium text-ink-900">
                  {block.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-600 shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 pt-3 border-t border-stonebg-200 text-xs text-ink-600 leading-relaxed">
                {block.rationale}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
