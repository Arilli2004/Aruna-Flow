import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';
import { ROADMAP_PHASES } from '../../data/publicContent';

export function RoadmapPage() {
  const { language } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          8-Week Implementation &amp; Evaluation Roadmap
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          The roadmap strictly separates zero-budget software prototyping from hardware validation, controlled temple piloting, formal government evaluation, and any future deployment decision.
        </p>
      </div>

      {/* Stage Separation Legend */}
      <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-semibold">
        {[
          '1. Software Prototype',
          '2. Hardware Validation',
          '3. Controlled Pilot',
          '4. Govt Evaluation',
          '5. Potential Deployment',
        ].map((step) => (
          <div
            key={step}
            className="rounded-md border border-stonebg-300 bg-stonebg-100 px-3 py-2.5 text-center text-maroon-900"
          >
            {step}
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-6">
        {ROADMAP_PHASES.map((phase) => (
          <article key={phase.weeks} className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stonebg-200">
              <div className="flex items-center gap-3">
                <span className="rounded bg-maroon-700 px-3 py-1 text-xs font-bold text-gold-200">
                  {phase.weeks}
                </span>
                <h2 className="text-xl font-bold text-maroon-900">{phase.stage}</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded border border-stonebg-300 bg-ivory-50 px-3 py-1 text-xs font-semibold text-ink-900">
                <Clock className="h-3.5 w-3.5 text-maroon-700" aria-hidden="true" />
                <span>{phase.status}</span>
              </span>
            </div>

            <ul className="mt-4 space-y-2 text-sm text-ink-700">
              {phase.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-maroon-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 inline-flex items-center gap-2 rounded bg-stonebg-100 px-3 py-1.5 text-xs font-medium text-ink-700">
              <ShieldCheck className="h-3.5 w-3.5 text-maroon-700 shrink-0" aria-hidden="true" />
              <span><strong>Governance Boundary:</strong> {phase.separationNote}</span>
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
