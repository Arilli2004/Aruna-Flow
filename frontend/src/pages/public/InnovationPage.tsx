import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';
import { INNOVATION_MODULES } from '../../data/publicContent';

export function InnovationPage() {
  const { language } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          Our Innovation: Five Connected Queue-Intelligence Modules
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Conventional temple software stops at issuing advance darshan tickets or displaying raw CCTV feeds. ARUNA FLOW introduces five integrated modules designed specifically around South Indian temple queue physics and ritual operations.
        </p>
      </div>

      {/* Comparison vs Ticket Booking Apps */}
      <div className="mt-8 rounded-lg border border-stonebg-300 bg-stonebg-100 p-6">
        <h2 className="text-lg font-bold text-maroon-900">
          Why ARUNA FLOW Is Not a Generic Ticket-Booking App
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="rounded-md border border-stonebg-300 bg-white p-4">
            <div className="font-bold text-ink-600 uppercase text-xs tracking-wider">Conventional Token Apps</div>
            <ul className="mt-2 space-y-1.5 text-ink-700">
              <li>• Issue fixed time slots without reading inner sanctum delays</li>
              <li>• Assume every devotee carries a smartphone inside the queue</li>
              <li>• Treat all pauses identically or ignore ritual schedules</li>
            </ul>
          </div>
          <div className="rounded-md border border-maroon-200 bg-maroon-50/40 p-4">
            <div className="font-bold text-maroon-800 uppercase text-xs tracking-wider">ARUNA FLOW Approach</div>
            <ul className="mt-2 space-y-1.5 text-ink-900">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-maroon-700 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Links downstream sanctum flow directly to upstream admission pacing</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-maroon-700 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Pairs optional mobile check-in with physical counters &amp; public boards</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-maroon-700 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Distinguishes planned rituals from obstructions with human sign-off</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Five Modules */}
      <div className="mt-10 space-y-6">
        {INNOVATION_MODULES.map((mod) => (
          <article
            key={mod.number}
            className="rounded-lg border border-stonebg-300 bg-white p-6 sm:p-7 shadow-stone"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-maroon-700 text-gold-200 font-bold text-base tabular-nums">
                  {mod.number}
                </span>
                <div>
                  <h2 className="text-xl font-bold text-maroon-900">{mod.name}</h2>
                  <p className="font-tamil text-sm font-medium text-gold-700">{mod.nameTa}</p>
                  <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-ink-600">
                    {mod.purpose}
                  </p>
                </div>
              </div>
              <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-stonebg-200 text-sm">
              <div>
                <h3 className="font-semibold text-maroon-900">Operational Challenge Addressed</h3>
                <p className="mt-1 text-ink-700 leading-relaxed">{mod.description}</p>
              </div>
              <div>
                <h3 className="font-semibold text-maroon-900">Proposed Mechanism</h3>
                <p className="mt-1 text-ink-700 leading-relaxed">{mod.mechanism}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-maroon-900 text-ivory-50 p-6">
        <div>
          <h2 className="text-lg font-bold text-gold-200">Inspect the 7-Stage Pipeline Interactively</h2>
          <p className="text-sm text-ivory-100/85">
            Walk through how physical observations translate into human-supervised admission decisions.
          </p>
        </div>
        <Link
          to="/how-it-works"
          className="focus-on-dark inline-flex items-center gap-2 rounded-md bg-gold-500 px-4 py-2.5 text-sm font-bold text-maroon-950 hover:bg-gold-400 transition-colors"
        >
          <span>Open Interactive Architecture</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
