import { useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { EpistemicBadge } from '../../components/ui/Badges';
import { useLanguage } from '../../context/LanguageContext';
import { RESEARCH_SOURCES } from '../../data/publicContent';
import type { EpistemicTag } from '../../types/public';

export function ResearchPage() {
  const { language } = useLanguage();
  const [filter, setFilter] = useState<'ALL' | EpistemicTag>('ALL');

  const visibleSources =
    filter === 'ALL' ? RESEARCH_SOURCES : RESEARCH_SOURCES.filter((s) => s.classification === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl">
        <EpistemicBadge tag="VERIFIED_FACT" language={language} />
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-maroon-900">
          Research Basis &amp; Verified Source Register
        </h1>
        <p className="mt-4 text-base text-ink-700 leading-relaxed">
          Every architectural and safety principle in ARUNA FLOW traces to official Tamil Nadu HR&amp;CE portals, Indian disaster management standards (NDMA), Government of India accessibility/privacy frameworks (DPDP 2023, GIGW 3.0), or peer-reviewed crowd-engineering literature. No citations, capacity limits, or empirical baselines have been fabricated.
        </p>
      </div>

      {/* Filter Controls */}
      <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter research sources by classification">
        {(
          [
            { key: 'ALL', label: 'All Sources' },
            { key: 'VERIFIED_FACT', label: 'Verified Facts & Frameworks' },
            { key: 'RESEARCH_FINDING', label: 'Research & Engineering Standards' },
          ] as const
        ).map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => setFilter(btn.key)}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold border transition-colors ${
              filter === btn.key
                ? 'bg-maroon-700 text-white border-maroon-700'
                : 'bg-white text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleSources.map((src) => (
          <article key={src.id} className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-maroon-700">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{src.id}</span>
                </span>
                <EpistemicBadge tag={src.classification} language={language} />
              </div>

              <h2 className="mt-3 text-lg font-bold text-maroon-900">{src.title}</h2>
              <p className="mt-1 text-xs font-semibold text-ink-600">
                {src.institution} • {src.dateNote}
              </p>
              <p className="mt-3 text-sm text-ink-700 leading-relaxed">{src.summary}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-stonebg-200 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-ink-600">{src.domain}</span>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-maroon-700 hover:underline"
              >
                <span>Reference Portal</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
