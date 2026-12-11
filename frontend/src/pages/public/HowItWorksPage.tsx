import { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { EpistemicBadge, StatusIndicatorBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';
import { PIPELINE_STAGES } from '../../data/publicContent';

type ScenarioKey = 'normal' | 'pournami' | 'ritual_pause' | 'sensor_fault';

const SCENARIOS: Array<{ key: ScenarioKey; label: string; summary: string }> = [
  { key: 'normal', label: 'Normal Weekday', summary: 'Balanced inflow and steady sanctum clearance.' },
  { key: 'pournami', label: 'Pournami Surge', summary: 'Outer Girivalam inflow exceeds inner corridor rate.' },
  { key: 'ritual_pause', label: 'Planned Ritual Pause', summary: 'Authorized Abhishekam pause inside sanctum.' },
  { key: 'sensor_fault', label: 'Sensor Outage Fallback', summary: 'Zone counter offline; safe manual tally takeover.' },
];

export function HowItWorksPage() {
  const { language, t } = useLanguage();
  const [scenario, setScenario] = useState<ScenarioKey>('normal');
  const [activeStageId, setActiveStageId] = useState<number>(1);

  const activeStage = PIPELINE_STAGES.find((s) => s.id === activeStageId) ?? PIPELINE_STAGES[0];
  const sample = activeStage.sampleScenarioValue[scenario];

  return (
    <div id="interactive-flow" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          How It Works: Interactive System Architecture Walkthrough
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Select an operational scenario and inspect any of the seven closed-loop stages below. All sample values shown here are <strong>illustrative demonstration states</strong> showing how deterministic logic behaves safely under each condition.
        </p>
      </div>

      {/* Scenario Selector */}
      <section className="mt-8 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-maroon-800">
            1. Select Demonstration Scenario
          </h2>
          <span className="rounded bg-stonebg-200 px-2.5 py-0.5 text-xs font-semibold text-ink-900">
            ILLUSTRATIVE FLOW WALKTHROUGH
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="radiogroup" aria-label="Architecture walkthrough scenario">
          {SCENARIOS.map((sc) => {
            const selected = scenario === sc.key;
            return (
              <button
                key={sc.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setScenario(sc.key)}
                className={`text-left rounded-md border p-3.5 transition-colors ${
                  selected
                    ? 'bg-maroon-700 text-white border-maroon-700'
                    : 'bg-ivory-50 text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
                }`}
              >
                <div className="text-sm font-bold">{sc.label}</div>
                <div className={`mt-1 text-xs ${selected ? 'text-gold-200' : 'text-ink-600'}`}>
                  {sc.summary}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7-Stage Pipeline Stepper */}
      <section className="mt-6 rounded-lg border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
        <h2 className="text-sm font-bold uppercase tracking-wider text-maroon-800">
          2. Inspect Any Pipeline Stage (1 → 7)
        </h2>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {PIPELINE_STAGES.map((stage) => {
            const active = stage.id === activeStageId;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStageId(stage.id)}
                className={`flex flex-col justify-between rounded-md border p-3 text-left transition-colors ${
                  active
                    ? 'bg-maroon-900 text-white border-maroon-900'
                    : 'bg-ivory-50 text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
                }`}
              >
                <span className={`text-[11px] font-bold ${active ? 'text-gold-400' : 'text-maroon-700'}`}>
                  Step {stage.id}
                </span>
                <span className={`mt-1 text-xs font-semibold leading-snug ${language === 'ta' ? 'font-tamil' : ''}`}>
                  {t(stage.title)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Stage Inspector Panel */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-lg border border-stonebg-300 bg-ivory-50 p-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded bg-maroon-700 px-2.5 py-1 text-xs font-bold text-gold-200">
                {activeStage.code}
              </span>
              <h3 className={`text-xl font-bold text-maroon-900 ${language === 'ta' ? 'font-tamil' : ''}`}>
                {t(activeStage.title)}
              </h3>
            </div>
            <p className={`text-sm text-ink-700 ${language === 'ta' ? 'font-tamil' : ''}`}>
              {t(activeStage.subtitle)}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-md border border-stonebg-300 bg-white p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-600">Stage Inputs</h4>
                <ul className="mt-2 space-y-1.5 text-sm text-ink-900">
                  {activeStage.inputs.map((inp) => (
                    <li key={inp} className="flex items-start gap-2">
                      <ArrowRight className="h-3.5 w-3.5 text-maroon-700 mt-1 shrink-0" aria-hidden="true" />
                      <span>{inp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-md border border-stonebg-300 bg-white p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-600">Stage Outputs</h4>
                <ul className="mt-2 space-y-1.5 text-sm text-ink-900">
                  {activeStage.outputs.map((out) => (
                    <li key={out} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 mt-1 shrink-0" aria-hidden="true" />
                      <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-md border border-maroon-200 bg-white p-4 text-sm">
              <strong className="text-maroon-900">Processing Rule:</strong>{' '}
              <span className="text-ink-700">{activeStage.processing}</span>
              <div className="mt-2 flex items-start gap-2 text-xs text-maroon-800 bg-maroon-50/70 p-2.5 rounded">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span><strong>Safety &amp; Privacy Guard:</strong> {activeStage.safetyGuard}</span>
              </div>
            </div>
          </div>

          {/* Live Scenario State Preview */}
          <div className="lg:col-span-5 rounded-lg border border-stonebg-300 bg-white p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stonebg-200">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-600">
                  Scenario Output (Demo)
                </span>
                <StatusIndicatorBadge status={sample.status} />
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium text-ink-600">{sample.metricLabel}</div>
                <div className="mt-1 text-2xl font-bold text-maroon-900 tabular-nums">{sample.metricValue}</div>
              </div>

              <div className="mt-5 rounded-md border border-stonebg-300 bg-stonebg-100 p-3.5">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-600">
                  Advisory Admission Recommendation
                </div>
                <div className="mt-1 text-base font-bold text-maroon-900">{sample.recommendation}</div>
                <p className="mt-1 text-xs text-ink-700">{sample.operatorNote}</p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-stonebg-200 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={activeStageId <= 1}
                onClick={() => setActiveStageId((id) => Math.max(1, id - 1))}
                className="rounded border border-stonebg-300 px-3 py-1.5 text-xs font-semibold text-ink-900 disabled:opacity-40 hover:bg-ivory-50"
              >
                ← Previous Stage
              </button>
              <button
                type="button"
                disabled={activeStageId >= PIPELINE_STAGES.length}
                onClick={() => setActiveStageId((id) => Math.min(PIPELINE_STAGES.length, id + 1))}
                className="rounded bg-maroon-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-maroon-800"
              >
                Next Stage →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
