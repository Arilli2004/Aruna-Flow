import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Compass,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  DISCLAIMER_TEXT,
  FOUR_CAPABILITIES,
  HERO_CONTENT,
} from '../../data/publicContent';
import { EpistemicBadge } from '../../components/ui/Badges';
import { RajagopuramElevationSvg } from '../../components/ui/TempleArchitectureSvg';

const CAPABILITY_ICONS = {
  monitoring: Activity,
  bottleneck: ShieldCheck,
  adaptive: Sliders,
  devotee: Users,
};

export function HomePage() {
  const { language, t } = useLanguage();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-maroon-950 via-maroon-900 to-maroon-700 text-ivory-50 border-b-4 border-gold-500">
        <div className="stone-lattice-bg absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p
                className={`inline-flex items-center gap-2 rounded border border-gold-500/40 bg-maroon-950/60 px-3 py-1 text-xs font-semibold tracking-wide text-gold-200 ${
                  language === 'ta' ? 'font-tamil' : ''
                }`}
              >
                <Compass className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                <span>{t(HERO_CONTENT.eyebrow)}</span>
              </p>

              <h1
                className={`mt-5 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight ${
                  language === 'ta' ? 'font-tamil' : ''
                }`}
              >
                {t(HERO_CONTENT.title)}
              </h1>

              <p
                className={`mt-5 text-base sm:text-lg text-ivory-100/90 max-w-2xl leading-relaxed ${
                  language === 'ta' ? 'font-tamil' : ''
                }`}
              >
                {t(HERO_CONTENT.subtitle)}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/innovation"
                  className="focus-on-dark inline-flex items-center gap-2 rounded-md bg-gold-500 px-5 py-3 text-sm font-bold text-maroon-950 hover:bg-gold-400 transition-colors shadow-stone"
                >
                  <span className={language === 'ta' ? 'font-tamil' : ''}>{t(HERO_CONTENT.primaryCta)}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/how-it-works"
                  className="focus-on-dark inline-flex items-center gap-2 rounded-md border border-gold-200/50 bg-maroon-950/50 px-5 py-3 text-sm font-semibold text-ivory-50 hover:bg-maroon-800 transition-colors"
                >
                  <span className={language === 'ta' ? 'font-tamil' : ''}>{t(HERO_CONTENT.secondaryCta)}</span>
                </Link>
              </div>

              {/* Project Status Disclaimer inside Hero */}
              <div className="mt-8 rounded-md border border-gold-500/35 bg-maroon-950/60 p-3.5 text-xs text-gold-200/95 max-w-2xl">
                <strong className="uppercase tracking-wider text-gold-400">Notice: </strong>
                <span className={language === 'ta' ? 'font-tamil' : ''}>{t(DISCLAIMER_TEXT)}</span>
              </div>
            </div>

            {/* Genuine Architectural Vector Reference */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-sm rounded-lg border border-gold-500/35 bg-maroon-950/55 p-6 shadow-panel">
                <RajagopuramElevationSvg className="w-full h-auto" />
                <div className="mt-3 pt-3 border-t border-gold-500/25 text-center">
                  <p className="text-xs font-semibold text-gold-200">
                    Architectural Context: Arunachaleswarar Temple
                  </p>
                  <p className="mt-1 text-[11px] text-ivory-100/75">
                    ~25-acre complex • 5 concentric prakarams • 9 gopurams • 14-km Girivalam
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Differentiator Banner */}
      <section className="bg-stonebg-200 border-b border-stonebg-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-maroon-700">
              {language === 'ta' ? 'முக்கிய மாற்றம்' : 'Core Paradigm Shift'}
            </p>
            <h2 className={`mt-1 text-xl sm:text-2xl font-bold text-maroon-900 ${language === 'ta' ? 'font-tamil' : ''}`}>
              {language === 'ta'
                ? 'கூட்ட எண்ணிக்கையிலிருந்து அறிவார்ந்த வரிசை ஓட்ட மேலாண்மைக்கு'
                : 'From Crowd Detection to Crowd Flow Intelligence'}
            </h2>
          </div>
          <p className={`text-sm text-ink-700 max-w-xl ${language === 'ta' ? 'font-tamil' : ''}`}>
            {language === 'ta'
              ? 'அருணா ஃப்ளோ என்பது வெறும் டிக்கெட் முன்பதிவு தளம் அல்ல. இது கருவறை வரிசை நகர்வை வெளிப்புற காத்திருப்பு பகுதிகளுடன் மனித மேற்பார்வையில் இணைக்கும் பாதுகாப்பு கட்டமைப்பாகும்.'
              : 'ARUNA FLOW is not an online ticket-selling portal. It proposes a closed-loop safety coordination layer connecting inner sanctum flow velocity to outer holding gates—under strict human operator oversight.'}
          </p>
        </div>
      </section>

      {/* Four Key Capabilities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl">
          <h2 className={`text-2xl sm:text-3xl font-bold text-maroon-900 ${language === 'ta' ? 'font-tamil' : ''}`}>
            {language === 'ta' ? 'நான்கு முக்கிய தளத் திறன்கள்' : 'Four Core Platform Capabilities'}
          </h2>
          <p className={`mt-2 text-sm sm:text-base text-ink-600 ${language === 'ta' ? 'font-tamil' : ''}`}>
            {language === 'ta'
              ? 'தமிழ்நாடு இந்து சமய அறநிலையத்துறை தரிசன அமைப்புகளுக்குத் துணையாக, தொடர்ச்சியான வரிசை ஓட்ட ஒருங்கிணைப்பிற்காக வடிவமைக்கப்பட்டது.'
              : 'Designed to complement existing HR&CE darshan portals and Tamil Nadu Police festival monitoring with continuous queue-flow coordination.'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {FOUR_CAPABILITIES.map((cap) => {
            const Icon = CAPABILITY_ICONS[cap.id as keyof typeof CAPABILITY_ICONS];
            return (
              <article
                key={cap.id}
                className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-maroon-50 text-maroon-700 border border-maroon-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <EpistemicBadge tag={cap.tag} language={language} />
                  </div>
                  <h3 className={`mt-4 text-lg font-bold text-maroon-900 ${language === 'ta' ? 'font-tamil' : ''}`}>
                    {t(cap.title)}
                  </h3>
                  <p className={`mt-2 text-sm text-ink-700 leading-relaxed ${language === 'ta' ? 'font-tamil' : ''}`}>
                    {t(cap.summary)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Verified Context vs Prototype Scope */}
      <section className="bg-stonebg-100 border-t border-stonebg-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-maroon-900">Grounded Temple &amp; Administrative Context</h2>
                <EpistemicBadge tag="VERIFIED_FACT" language={language} />
              </div>
              <ul className="mt-4 space-y-3 text-sm text-ink-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-1 shrink-0" aria-hidden="true" />
                  <span>
                    Administered under Tamil Nadu HR&amp;CE (<code className="text-xs bg-ivory-50 px-1 py-0.5 rounded border border-stonebg-300">annamalaiyar.hrce.tn.gov.in</code>), covering ~25 acres with five concentric <em>prakarams</em> and nine <em>gopurams</em>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-1 shrink-0" aria-hidden="true" />
                  <span>
                    Mobile phones are banned inside temple premises; therefore devotee coordination must support physical counters, printed tokens, display boards, and volunteers.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-1 shrink-0" aria-hidden="true" />
                  <span>
                    Monthly Pournami and Karthigai Deepam attract large pilgrim surges along the open 14-km Girivalam route and into sequential temple queues.
                  </span>
                </li>
              </ul>
              <div className="mt-5">
                <Link to="/research" className="text-sm font-semibold text-maroon-700 hover:underline">
                  View full Source Register &amp; Citations →
                </Link>
              </div>
            </div>

            <div className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-maroon-900">Executive Proposal &amp; Evaluation Readiness</h2>
                <EpistemicBadge tag="PROPOSED_FEATURE" language={language} />
              </div>
              <p className="mt-4 text-sm text-ink-700 leading-relaxed">
                This prototype is prepared under a zero-budget open-source model for technical evaluation by Tamil Nadu HR&amp;CE officials and temple administrators. No temple capacity limits, wait-time baselines, or government approvals are fabricated.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/proposal"
                  className="inline-flex items-center gap-2 rounded-md bg-maroon-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-maroon-800 transition-colors"
                >
                  Read Government Proposal
                </Link>
                <Link
                  to="/safety"
                  className="inline-flex items-center gap-2 rounded-md border border-stonebg-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-maroon-900 hover:bg-stonebg-200 transition-colors"
                >
                  Review Privacy &amp; Safety Guarantees
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
