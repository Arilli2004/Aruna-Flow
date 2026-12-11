import { useState, type FormEvent } from 'react';
import { CheckCircle2, Info, Mail } from 'lucide-react';
import { DISCLAIMER_TEXT } from '../../data/publicContent';
import { useLanguage } from '../../context/LanguageContext';

export function ContactPage() {
  const { t } = useLanguage();
  const [proposerName, setProposerName] = useState('[Editable Project Lead / Team Name]');
  const [affiliation, setAffiliation] = useState('[Editable Institution / Innovation Team]');
  const [emailPlaceholder, setEmailPlaceholder] = useState('[Editable Official Contact Email]');
  const [reviewerOrg, setReviewerOrg] = useState('');
  const [reviewTopic, setReviewTopic] = useState('Shadow-Mode Pilot Feasibility');
  const [notes, setNotes] = useState('');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedNote(
      `Evaluation brief prepared locally for ${reviewerOrg || 'HR&CE / Temple Authority Reviewer'} on topic "${reviewTopic}". (Prototype presentation mode — no external email server is connected.)`
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded border border-stonebg-300 bg-stonebg-100 px-2.5 py-0.5 text-xs font-semibold text-maroon-900">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Editable Presentation Placeholder Details</span>
        </span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          Project Information &amp; Authority Evaluation Contact
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Update the editable presenter fields below before delivering a live presentation or printed proposal. No unverified phone numbers, emails, or official government addresses are fabricated here.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Editable Project Card */}
        <section className="lg:col-span-5 rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone space-y-4">
          <h2 className="text-lg font-bold text-maroon-900">Presenter &amp; Project Details (Editable)</h2>
          <p className="text-xs text-ink-600">
            Customize these fields locally during presentation setup:
          </p>

          <div>
            <label htmlFor="proposer-name" className="block text-xs font-semibold text-ink-700">
              Project Lead / Team
            </label>
            <input
              id="proposer-name"
              type="text"
              value={proposerName}
              onChange={(e) => setProposerName(e.target.value)}
              className="mt-1 w-full rounded-md border border-stonebg-300 bg-ivory-50 px-3 py-2 text-sm text-ink-900"
            />
          </div>

          <div>
            <label htmlFor="proposer-affiliation" className="block text-xs font-semibold text-ink-700">
              Organization / Academic / Civic Affiliation
            </label>
            <input
              id="proposer-affiliation"
              type="text"
              value={affiliation}
              onChange={(e) => setAffiliation(e.target.value)}
              className="mt-1 w-full rounded-md border border-stonebg-300 bg-ivory-50 px-3 py-2 text-sm text-ink-900"
            />
          </div>

          <div>
            <label htmlFor="proposer-email" className="block text-xs font-semibold text-ink-700">
              Contact Email / Channel
            </label>
            <input
              id="proposer-email"
              type="text"
              value={emailPlaceholder}
              onChange={(e) => setEmailPlaceholder(e.target.value)}
              className="mt-1 w-full rounded-md border border-stonebg-300 bg-ivory-50 px-3 py-2 text-sm text-ink-900"
            />
          </div>

          <div className="rounded-md border border-stonebg-300 bg-stonebg-100 p-4 text-xs text-ink-700 space-y-1.5">
            <div className="font-bold text-maroon-900">Current Presenter Card Preview</div>
            <div>{proposerName}</div>
            <div>{affiliation}</div>
            <div className="font-mono">{emailPlaceholder}</div>
            <div className="pt-2 text-[11px] text-maroon-800 border-t border-stonebg-300">
              {t(DISCLAIMER_TEXT)}
            </div>
          </div>
        </section>

        {/* Evaluation Feedback Draft Form */}
        <section className="lg:col-span-7 rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
          <h2 className="text-lg font-bold text-maroon-900 flex items-center gap-2">
            <Mail className="h-5 w-5 text-maroon-700" aria-hidden="true" />
            <span>Draft Authority Evaluation Note (Local Session)</span>
          </h2>
          <p className="mt-1 text-xs text-ink-600">
            Zero-budget local prototype: generates a formatted evaluation request summary locally without sending external data.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reviewer-org" className="block text-sm font-semibold text-ink-900">
                Reviewer Department / Office (Optional)
              </label>
              <input
                id="reviewer-org"
                type="text"
                placeholder="e.g., Joint Commissioner Office / Temple Administration"
                value={reviewerOrg}
                onChange={(e) => setReviewerOrg(e.target.value)}
                className="mt-1 w-full rounded-md border border-stonebg-300 bg-white px-3 py-2 text-sm text-ink-900"
              />
            </div>

            <div>
              <label htmlFor="review-topic" className="block text-sm font-semibold text-ink-900">
                Discussion Focus
              </label>
              <select
                id="review-topic"
                value={reviewTopic}
                onChange={(e) => setReviewTopic(e.target.value)}
                className="mt-1 w-full rounded-md border border-stonebg-300 bg-white px-3 py-2 text-sm text-ink-900"
              >
                <option>Shadow-Mode Pilot Feasibility</option>
                <option>On-Site Prakaram Capacity &amp; Ritual Calibration</option>
                <option>Privacy &amp; DPDP Act 2023 Security Review</option>
                <option>Accessibility &amp; Offline Board Integration</option>
              </select>
            </div>

            <div>
              <label htmlFor="review-notes" className="block text-sm font-semibold text-ink-900">
                Comments or Field Conditions to Incorporate
              </label>
              <textarea
                id="review-notes"
                rows={4}
                placeholder="Enter feedback, festival constraints, or calibration notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-md border border-stonebg-300 bg-white px-3 py-2 text-sm text-ink-900"
              />
            </div>

            <button
              type="submit"
              className="rounded-md bg-maroon-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-maroon-800 transition-colors"
            >
              Generate Local Evaluation Summary
            </button>
          </form>

          {submittedNote && (
            <div
              role="status"
              className="mt-5 rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950 flex items-start gap-2.5"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">{submittedNote}</p>
                {notes && <p className="mt-1 text-xs text-emerald-900">Notes captured: {notes}</p>}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
