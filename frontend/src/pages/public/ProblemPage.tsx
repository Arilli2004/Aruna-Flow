import { useState } from 'react';
import { AlertTriangle, Accessibility, Clock, Compass, Layers, Users } from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { PrakaramZoneDiagramSvg } from '../../components/ui/TempleArchitectureSvg';
import { useLanguage } from '../../context/LanguageContext';

const ZONE_NOTES: Record<'Z1' | 'Z2' | 'Z3' | 'Z4', { title: string; risk: string; action: string }> = {
  Z1: {
    title: 'Z1 — Outer Queue (5th Prakaram / Rajagopuram Holding)',
    risk: 'External surges from Girivalam walkers and shuttle drop-offs arrive here simultaneously.',
    action: 'Use shaded outdoor holding buffers and clear Tamil/English wait windows before devotees enter inner corridors.',
  },
  Z2: {
    title: 'Z2 — Intermediate Queue (4th Prakaram / Mandapam)',
    risk: 'Prolonged stationary standing in humid or warm enclosures increases fatigue for elderly devotees.',
    action: 'Throttle entry into Z2 when Z3–Z4 slow down, maintaining breathable spacing and hydration access.',
  },
  Z3: {
    title: 'Z3 — Inner Approach (3rd & 2nd Prakarams)',
    risk: 'Stone doorways and converging queue streams narrow corridor width significantly.',
    action: 'Monitor net accumulation (Entries - Exits) continuously to catch upstream compression early.',
  },
  Z4: {
    title: 'Z4 — Sanctum Approach (1st Prakaram / Garbhagriha Funnel)',
    risk: 'Sanctioned ritual pauses (abhishekam/deeparadhana) or sudden stoppages halt outflow immediately.',
    action: 'Differentiate authorized ritual pauses from unexpected obstructions and pause upstream release.',
  },
};

const PROBLEM_CARDS = [
  {
    icon: Clock,
    title: 'Prolonged & Unpredictable Waiting',
    tag: 'USER_OBSERVATION' as const,
    text: 'Without visibility into inner corridor movement, devotees entering outer queues cannot judge whether darshan will take 45 minutes or several hours.',
  },
  {
    icon: Layers,
    title: 'Sanctum Bottleneck & Compression',
    tag: 'RESEARCH_FINDING' as const,
    text: 'Per Fruin’s Fundamental Diagram, pushing more people into a saturated downstream bottleneck reduces total throughput and elevates crush risk.',
  },
  {
    icon: AlertTriangle,
    title: 'Unexplained Queue Stoppages',
    tag: 'PROPOSED_FEATURE' as const,
    text: 'When inner lines halt without announcements—whether for a ritual or an obstruction—rumors and pushing/pulling can develop near entry gates.',
  },
  {
    icon: Accessibility,
    title: 'Elderly & Accessibility Strain',
    tag: 'VERIFIED_FACT' as const,
    text: 'Elderly devotees, children, and persons with disabilities face disproportionate fatigue in stationary queues; mobile-phone bans limit app-only solutions.',
  },
];

export function ProblemPage() {
  const { language } = useLanguage();
  const [selectedZone, setSelectedZone] = useState<'Z1' | 'Z2' | 'Z3' | 'Z4'>('Z4');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="USER_OBSERVATION" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          The Problem: Uncoordinated Queue Pressure &amp; Wait Uncertainty
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Large South Indian heritage temples balance two sacred imperatives: welcoming lakhs of devotees across concentric stone <em>prakarams</em> while protecting physical dignity and crowd safety near narrow inner thresholds.
        </p>
      </div>

      {/* Explicit Motivating Field Hypothesis */}
      <div className="mt-8 rounded-lg border-l-4 border-amber-600 bg-amber-50/70 border border-amber-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
            <Compass className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>Motivating Observation Requiring Field Validation</span>
          </h2>
          <EpistemicBadge tag="USER_OBSERVATION" language={language} />
        </div>
        <p className="mt-2 text-sm text-amber-950/90 leading-relaxed">
          A key observation motivating ARUNA FLOW is that a devotee can complete the 14-km Girivalam walk in approximately four hours and subsequently face several additional hours of darshan waiting, even on a normal weekday. This is recorded strictly as a <strong>user-reported observation / field hypothesis</strong>—not an independently measured temple-wide statistic—and must be benchmarked on-site with HR&amp;CE authorities.
        </p>
      </div>

      {/* 4 Problem Dimensions */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {PROBLEM_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.title} className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-maroon-50 text-maroon-700 border border-maroon-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <EpistemicBadge tag={card.tag} language={language} />
              </div>
              <h2 className="mt-4 text-lg font-bold text-maroon-900">{card.title}</h2>
              <p className="mt-2 text-sm text-ink-700 leading-relaxed">{card.text}</p>
            </article>
          );
        })}
      </div>

      {/* Interactive Concentric Enclosure Diagram */}
      <section className="mt-12 rounded-lg border border-stonebg-300 bg-white p-6 sm:p-8 shadow-stone">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-maroon-900">
              Architectural Bottleneck Funnel (Interactive Zone Explorer)
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              Click any proposed zone (`Z1`–`Z4`) in the schematic or selector below to inspect how narrowing <em>prakaram</em> geometry affects queue pressure.
            </p>
          </div>
          <EpistemicBadge tag="DESIGN_ASSUMPTION" language={language} />
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <PrakaramZoneDiagramSvg activeZone={selectedZone} onSelectZone={setSelectedZone} />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Queue zone selector">
              {(['Z1', 'Z2', 'Z3', 'Z4'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  role="tab"
                  aria-selected={selectedZone === z}
                  onClick={() => setSelectedZone(z)}
                  className={`rounded-md px-3.5 py-2 text-xs font-bold border transition-colors ${
                    selectedZone === z
                      ? 'bg-maroon-700 text-white border-maroon-700'
                      : 'bg-ivory-50 text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
                  }`}
                >
                  Zone {z}
                </button>
              ))}
            </div>

            <div className="rounded-md border border-stonebg-300 bg-ivory-50 p-5">
              <h3 className="text-base font-bold text-maroon-900">{ZONE_NOTES[selectedZone].title}</h3>
              <p className="mt-3 text-sm text-ink-700">
                <strong className="text-maroon-800">Primary Bottleneck Risk:</strong> {ZONE_NOTES[selectedZone].risk}
              </p>
              <p className="mt-2 text-sm text-ink-700">
                <strong className="text-maroon-800">ARUNA FLOW Mitigation:</strong> {ZONE_NOTES[selectedZone].action}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NDMA Crowd Density Reference Band */}
      <section className="mt-10 rounded-lg border border-stonebg-300 bg-stonebg-100 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-maroon-900 flex items-center gap-2">
            <Users className="h-5 w-5 text-maroon-700" aria-hidden="true" />
            <span>NDMA Pedestrian Density Regimes (Research Basis)</span>
          </h2>
          <EpistemicBadge tag="RESEARCH_FINDING" language={language} />
        </div>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-md border border-emerald-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">1–2 persons / m²</div>
            <div className="mt-1 text-base font-bold text-ink-900">Safe Free-Flow Zone</div>
            <p className="mt-1 text-xs text-ink-600">Personal space preserved; devotees walk and pause comfortably.</p>
          </div>
          <div className="rounded-md border border-amber-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800">4–5 persons / m²</div>
            <div className="mt-1 text-base font-bold text-ink-900">Warning / Caution Threshold</div>
            <p className="mt-1 text-xs text-ink-600">Constant physical contact; NDMA guidance requires immediate entry throttling and alerts.</p>
          </div>
          <div className="rounded-md border border-red-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-red-800">6–7+ persons / m²</div>
            <div className="mt-1 text-base font-bold text-ink-900">Critical Fluid-Transition Hazard</div>
            <p className="mt-1 text-xs text-ink-600">Shockwaves propagate uncontrollably; high risk of compressive asphyxia.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
