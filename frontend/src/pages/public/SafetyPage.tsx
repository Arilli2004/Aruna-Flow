import {
  Accessibility,
  AlertOctagon,
  Clock,
  EyeOff,
  FileCheck2,
  Hand,
  WifiOff,
} from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';

const SAFEGUARDS = [
  {
    icon: EyeOff,
    title: 'Zero Facial Recognition & Zero Biometrics',
    detail:
      'Queue telemetry operates strictly on aggregated zone entry/exit counts and movement speed—aligned with privacy-preserving crowd counting literature (Chan et al., CVPR 2008). No faces, Aadhaar numbers, or biometric templates are captured or processed.',
  },
  {
    icon: FileCheck2,
    title: 'Minimal Data Collection (DPDP Act 2023 Aligned)',
    detail:
      'Optional demonstration tokens store only a non-identifying label, party size, language preference, and accessibility flag. No mobile numbers, home addresses, or persistent identity tracking are required.',
  },
  {
    icon: Hand,
    title: 'Strictly Human-Supervised Admission',
    detail:
      'ARUNA FLOW issues advisory recommendations (CONTINUE, REDUCE, PAUSE, MANUAL_REVIEW). Software cannot lock or unlock physical temple gates; every operational action requires an authorized human operator decision.',
  },
  {
    icon: WifiOff,
    title: 'Manual Fallback & Network Outage Resilience',
    detail:
      'If simulated sensors drop or local network links fail, affected zones immediately display SENSOR_FAILURE and switch to volunteer manual tally entry so operators are never left blind or locked out.',
  },
  {
    icon: Clock,
    title: 'Ritual-Aware Operations',
    detail:
      'Authorized temple rituals (abhishekam, alankaram, deeparadhana) are explicitly modeled as PLANNED_RITUAL_PAUSE so routine worship schedules do not trigger false emergency alarms.',
  },
  {
    icon: Accessibility,
    title: 'Accessible & Phone-Free Queue Parity',
    detail:
      'Supports GIGW 3.0 / WCAG 2.1 Level AA accessibility, bilingual Tamil/English messaging, senior citizen & disability queue coordination, and full offline parity (printed slips, counters, public boards) given temple mobile-phone bans.',
  },
  {
    icon: AlertOctagon,
    title: 'Emergency Access & Sterile Corridor Priority',
    detail:
      'Medical or person-fall incidents immediately elevate zone status for human supervisor response and reserve outer holding buffers so emergency teams can reach inner enclosures.',
  },
];

export function SafetyPage() {
  const { language } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="VERIFIED_FACT" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          Safety, Privacy &amp; Fail-Safe Operational Guarantees
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Public-sector crowd safety software must fail gracefully, respect devotee dignity, and comply with India’s Digital Personal Data Protection (DPDP) Act 2023, NDMA crowd-safety principles, and GIGW 3.0 accessibility standards.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {SAFEGUARDS.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
              <div className="flex items-start gap-4">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-maroon-50 text-maroon-700 border border-maroon-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-maroon-900">{item.title}</h2>
                  <p className="mt-2 text-sm text-ink-700 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
