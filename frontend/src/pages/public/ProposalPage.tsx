import { Printer } from 'lucide-react';
import { DISCLAIMER_TEXT } from '../../data/publicContent';
import { useLanguage } from '../../context/LanguageContext';

export function ProposalPage() {
  const { language, t } = useLanguage();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
      {/* Screen-only Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-stonebg-300 bg-stonebg-200 p-4">
        <div>
          <h2 className="text-sm font-bold text-maroon-900">Government Evaluation Brief (Print / PDF Ready)</h2>
          <p className="text-xs text-ink-700">
            Formatted for A4 printing or saving as PDF for Tamil Nadu HR&amp;CE &amp; temple administration review.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-md bg-maroon-700 px-4 py-2 text-sm font-semibold text-white hover:bg-maroon-800 transition-colors"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* Formal Document Sheet */}
      <article className="print-card rounded-lg border border-stonebg-300 bg-white p-6 sm:p-10 shadow-stone space-y-8">
        <header className="border-b-2 border-maroon-700 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-700">
            Innovation Proposal • Public-Sector Temple Crowd Safety
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-maroon-900">
            ARUNA FLOW: Adaptive Real-time Understanding, Navigation and Admission Flow for Temples
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            Proposed Evaluation Stakeholder: Tamil Nadu Hindu Religious &amp; Charitable Endowments (HR&amp;CE) Department &amp; Arulmigu Arunachaleswarar Temple Administration (Tiruvannamalai)
          </p>
          <div className="mt-4 rounded border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-950">
            <strong>Status Disclaimer:</strong> {t(DISCLAIMER_TEXT)}
          </div>
        </header>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">1. Executive Summary</h2>
          <p className="mt-2 text-sm text-ink-700 leading-relaxed">
            ARUNA FLOW is an open-source, privacy-preserving crowd-flow intelligence prototype designed to assist temple authorities in preventing inner-corridor congestion, distinguishing sanctioned ritual pauses from unexpected queue stoppages, coordinating outer holding capacity, and providing transparent bilingual (Tamil/English) waiting guidance to devotees—without facial recognition, biometric tracking, or autonomous gate actuation.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">2. Problem Statement &amp; Field Hypothesis</h2>
          <p className="mt-2 text-sm text-ink-700 leading-relaxed">
            Arulmigu Arunachaleswarar Temple spans ~25 acres across five concentric <em>prakarams</em> that progressively narrow toward the inner sanctum. During peak Pournami Girivalam surges—and per user-reported observations even on regular weekdays after devotees complete the ~4-hour, 14-km Girivalam walk—uncoordinated arrival pulses can produce multi-hour queue stagnation, heat/standing fatigue for elderly pilgrims, and sudden pressure near inner entry thresholds. This weekday observation is flagged explicitly for empirical baseline measurement during pilot evaluation.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">3. Proposed Innovation</h2>
          <ul className="mt-2 space-y-2 text-sm text-ink-700 list-disc pl-5">
            <li><strong>Sanctum Flow Guardian:</strong> Zone-by-zone net accumulation, flow ratio, and bottleneck detection across four logical enclosures (`Z1`–`Z4`).</li>
            <li><strong>Context-Aware Stoppage Diagnosis:</strong> Separates `PLANNED_RITUAL_PAUSE` and `SENSOR_FAILURE` from unexpected `STOPPED` bottlenecks.</li>
            <li><strong>Human-Supervised Admission Control:</strong> Recommends `CONTINUE`, `REDUCE`, or `PAUSE` based on downstream capacity; human operators retain 100% execution authority.</li>
            <li><strong>Inclusive Phone-Free &amp; Bilingual Parity:</strong> Respects HR&amp;CE’s mobile-phone ban inside temple premises through printed tokens, physical counters, LED display boards, and volunteer workflows.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">4. System Architecture Summary</h2>
          <p className="mt-2 text-sm text-ink-700 leading-relaxed">
            Zero-budget modular architecture using React + TypeScript + Tailwind CSS on the client, FastAPI + deterministic Python engines + SQLite (PostgreSQL-ready) on the server, WebSockets for live control-room updates, strict 5-role RBAC, immutable audit logging, and manual tally fallback during sensor/network outages.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">5. Proposed Non-Intrusive Pilot Scope</h2>
          <p className="mt-2 text-sm text-ink-700 leading-relaxed">
            Phase-gated shadow-mode evaluation in a single designated holding/approach zone (e.g., outer 5th prakaram buffer) using non-visual overhead counters or volunteer tablet tallies alongside existing temple SOPs—zero disruption to darshan rituals or physical barriers.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">6. Evaluation Metrics &amp; Intended Outcomes (To Be Measured in Pilot)</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse border border-stonebg-300">
              <thead className="bg-stonebg-200 text-maroon-900">
                <tr>
                  <th className="border border-stonebg-300 p-2.5 font-bold">Evaluation Dimension</th>
                  <th className="border border-stonebg-300 p-2.5 font-bold">Measurement Method</th>
                  <th className="border border-stonebg-300 p-2.5 font-bold">Target Safety / Service Question</th>
                </tr>
              </thead>
              <tbody className="text-ink-700">
                <tr>
                  <td className="border border-stonebg-300 p-2.5 font-semibold">Inner Corridor Density</td>
                  <td className="border border-stonebg-300 p-2.5">Aggregated zone occupancy vs. measured m² area</td>
                  <td className="border border-stonebg-300 p-2.5">Does upstream pacing keep Z3–Z4 below NDMA 4 persons/m² caution?</td>
                </tr>
                <tr>
                  <td className="border border-stonebg-300 p-2.5 font-semibold">Stoppage False-Alarm Rate</td>
                  <td className="border border-stonebg-300 p-2.5">Audit log review of ritual pauses vs. alerts</td>
                  <td className="border border-stonebg-300 p-2.5">Are scheduled abhishekam pauses classified cleanly without false alarms?</td>
                </tr>
                <tr>
                  <td className="border border-stonebg-300 p-2.5 font-semibold">Wait Estimate Accuracy</td>
                  <td className="border border-stonebg-300 p-2.5">Sampled non-identifying entry/exit timing</td>
                  <td className="border border-stonebg-300 p-2.5">Do public board estimates match observed darshan wait windows?</td>
                </tr>
                <tr>
                  <td className="border border-stonebg-300 p-2.5 font-semibold">Accessibility &amp; Usability</td>
                  <td className="border border-stonebg-300 p-2.5">Field review with elderly devotees &amp; staff</td>
                  <td className="border border-stonebg-300 p-2.5">Can non-smartphone devotees navigate seamlessly via counters/boards?</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold text-maroon-900">7. Government Collaboration Request</h2>
          <p className={`mt-2 text-sm text-ink-700 leading-relaxed ${language === 'ta' ? 'font-tamil' : ''}`}>
            We respectfully request an opportunity to present this working software prototype to HR&amp;CE engineering and temple administration officials, validate corridor geometry and baseline darshan service rates on-site, and define terms of reference for a zero-risk shadow-mode evaluation.
          </p>
        </section>
      </article>
    </div>
  );
}
