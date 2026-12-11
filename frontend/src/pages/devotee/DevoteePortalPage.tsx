import { useEffect, useState, type FormEvent } from 'react';
import { Accessibility, CheckCircle2, Clock, Globe, Info, Search, Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { api, ApiError } from '../../services/api';
import { DevoteeBookingWizard } from './DevoteeBookingWizard';
import { humanizeTokenStatus } from '../../utils/labels';
import type { DevoteeToken } from '../../types/platform';

const TOKEN_STATES: DevoteeToken['status'][] = [
  'REGISTERED',
  'WAITING',
  'REPORT_NOW',
  'ADMITTED',
  'COMPLETED',
  'CANCELLED',
];

export function DevoteePortalPage() {
  const { language, toggleLanguage } = useLanguage();
  const [displayLabel, setDisplayLabel] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [needsAccessibility, setNeedsAccessibility] = useState(false);
  const [girivalamWindow, setGirivalamWindow] = useState('Completed ~15 min ago');

  const [lookupInput, setLookupInput] = useState('');
  const [activeToken, setActiveToken] = useState<DevoteeToken | null>(null);
  const [recentTokens, setRecentTokens] = useState<DevoteeToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .getDemoTokens()
      .then((list) => {
        setRecentTokens(list);
        if (list.length > 0 && !activeToken) {
          setActiveToken(list[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const created = await api.createDemoToken({
        displayLabel: displayLabel.trim() || 'Devotee Party',
        partySize,
        preferredLanguage: language,
        needsAccessibility,
        girivalamCompletedWindow: girivalamWindow,
      });
      setActiveToken(created);
      setRecentTokens((prev) => [created, ...prev]);
      setDisplayLabel('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register demo token');
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const found = await api.lookupDemoToken(lookupInput.trim());
      setActiveToken(found);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Token lookup failed');
    } finally {
      setLoading(false);
    }
  };

  const isTa = language === 'ta';

  return (
    <div className={`mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6 ${isTa ? 'font-tamil' : ''}`}>
      {/* Mobile-First Accessible Header */}
      <header className="rounded-lg bg-maroon-900 text-ivory-50 p-5 sm:p-6 border-b-4 border-gold-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded bg-maroon-950 border border-gold-500/40 px-2.5 py-0.5 text-xs font-bold text-gold-200">
            {isTa ? 'மாதிரி பக்தர் வழிகாட்டி தளம் (DEMO ONLY)' : 'DEMONSTRATION DEVOTEE PORTAL (NO REAL BOOKING)'}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
            {isTa ? 'பக்தர் தரிசன டோக்கன் மற்றும் காத்திருப்பு தகவல்' : 'Devotee Demo Token & Waiting Information'}
          </h1>
          <p className="mt-1 text-sm text-ivory-100/90">
            {isTa
              ? 'கட்டணமில்லா சமமான தரிசன வழிகாட்டுதல் • தனிநபர் அடையாளத் தரவு சேகரிக்கப்படுவதில்லை'
              : 'Equal free darshan coordination • No paid priority darshan • Minimal non-identifying data'}
          </p>
        </div>

        <button
          type="button"
          onClick={toggleLanguage}
          className="focus-on-dark min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 rounded-md bg-gold-500 px-4 py-3 text-sm font-bold text-maroon-950 hover:bg-gold-400"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span>{isTa ? 'Switch to English' : 'தமிழில் பார்க்க'}</span>
        </button>
      </header>

      {/* Fairness & Zero-Fee Notice */}
      <div className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950 flex items-start gap-3">
        <Info className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong>{isTa ? 'சமத்துவக் கொள்கை:' : 'Equitable Access Guarantee:'}</strong>{' '}
          {isTa
            ? 'இந்த முன்மாதிரி சிறப்பு கட்டண தரிசனத்தை விற்பனை செய்யாது. முதியோர் மற்றும் மாற்றுத்திறனாளிகளுக்கு உதவ இலவச அணுகல் வழிகாட்டப்படுகிறது.'
            : 'This prototype never sells priority darshan. Accessibility requests coordinate wheelchair/ramp volunteers equitably at zero cost.'}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900">
          {error}
        </div>
      )}

      {/* 5-Step Girivalam-Aware Registration Wizard & Account Portal */}
      <DevoteeBookingWizard />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Registration Form (Large Touch Targets >= 48px) */}
        <section className="rounded-lg border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
          <h2 className="text-lg font-bold text-maroon-900">
            {isTa ? 'மாதிரி டோக்கன் பதிவு' : 'Register Demo Queue Token'}
          </h2>
          <p className="mt-1 text-xs text-ink-600">
            {isTa ? 'ஆதார் அல்லது கைபேசி எண் தேவையில்லை.' : 'No Aadhaar, phone number, or personal ID required.'}
          </p>

          <form onSubmit={handleRegister} className="mt-4 space-y-4">
            <div>
              <label htmlFor="dev-label" className="block text-sm font-semibold text-ink-900">
                {isTa ? 'குழு பெயர் (விருப்பம்)' : 'Optional Party / Display Label'}
              </label>
              <input
                id="dev-label"
                type="text"
                placeholder={isTa ? 'எ.கா., குடும்பக் குழு' : 'e.g., Family Group or Senior Citizen'}
                value={displayLabel}
                onChange={(e) => setDisplayLabel(e.target.value)}
                className="mt-1 w-full min-h-[48px] rounded-md border border-stonebg-300 px-3 py-2 text-base"
              />
            </div>

            <div>
              <label htmlFor="dev-size" className="block text-sm font-semibold text-ink-900">
                {isTa ? 'பக்தர்கள் எண்ணிக்கை' : 'Number of Devotees'}
              </label>
              <select
                id="dev-size"
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="mt-1 w-full min-h-[48px] rounded-md border border-stonebg-300 px-3 py-2 text-base"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dev-girivalam" className="block text-sm font-semibold text-ink-900">
                {isTa ? 'கிரிவலம் முடிக்கும் நேரம் (விருப்பம்)' : 'Optional Girivalam Completion Estimate'}
              </label>
              <select
                id="dev-girivalam"
                value={girivalamWindow}
                onChange={(e) => setGirivalamWindow(e.target.value)}
                className="mt-1 w-full min-h-[48px] rounded-md border border-stonebg-300 px-3 py-2 text-base"
              >
                <option value="Not walking Girivalam">Not walking Girivalam</option>
                <option value="Completed ~15 min ago">Completed ~15 min ago</option>
                <option value="Completing in ~30 min">Completing in ~30 min</option>
                <option value="Completing in ~1 hour">Completing in ~1 hour</option>
              </select>
            </div>

            <label className="flex items-center gap-3 min-h-[48px] rounded-md border border-stonebg-300 bg-ivory-50 px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={needsAccessibility}
                onChange={(e) => setNeedsAccessibility(e.target.checked)}
                className="h-5 w-5 accent-maroon-700"
              />
              <span className="text-sm font-semibold text-ink-900 flex items-center gap-1.5">
                <Accessibility className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                <span>{isTa ? 'முதியோர் / மாற்றுத்திறனாளி உதவி தேவை' : 'Request Elderly / Accessibility Assistance'}</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-md bg-maroon-700 px-4 py-3 text-base font-bold text-white hover:bg-maroon-800 disabled:opacity-50"
            >
              {loading ? '...' : isTa ? 'மாதிரி டோக்கன் பெறுக' : 'Generate Demo Token'}
            </button>
          </form>
        </section>

        {/* Live Token Status & Lookup */}
        <section className="space-y-4">
          <form onSubmit={handleLookup} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
            <label htmlFor="tok-lookup" className="block text-sm font-bold text-maroon-900">
              {isTa ? 'டோக்கன் நிலையை சரிபார்க்கவும்' : 'Check Demo Token Status'}
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="tok-lookup"
                type="text"
                placeholder="e.g., DEMO-0101"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                className="flex-1 min-h-[48px] rounded-md border border-stonebg-300 px-3 py-2 text-base"
              />
              <button
                type="submit"
                className="min-h-[48px] rounded-md bg-maroon-700 px-4 text-sm font-bold text-white hover:bg-maroon-800 inline-flex items-center gap-1.5"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{isTa ? 'தேடு' : 'Check'}</span>
              </button>
            </div>

            {recentTokens.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {recentTokens.slice(0, 4).map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => setActiveToken(rt)}
                    className="rounded border border-stonebg-300 bg-ivory-50 px-2.5 py-1 text-xs font-mono font-semibold text-maroon-900 hover:bg-stonebg-200"
                  >
                    {rt.tokenNumber}
                  </button>
                ))}
              </div>
            )}
          </form>

          {activeToken && (
            <article className="rounded-lg border-2 border-maroon-700 bg-white p-5 shadow-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stonebg-200">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-600">
                    DEMO TOKEN NUMBER
                  </div>
                  <div className="text-3xl font-bold text-maroon-900 tabular-nums">{activeToken.tokenNumber}</div>
                </div>
                <span className="rounded-md bg-maroon-700 px-3 py-1.5 text-xs font-bold text-gold-200">
                  {humanizeTokenStatus(activeToken.status)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded bg-ivory-50 p-3 border border-stonebg-200">
                  <div className="text-xs text-ink-600 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isTa ? 'தோராய காத்திருப்பு' : 'Est. Wait (Demo)'}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold text-maroon-900 tabular-nums">
                    ~{activeToken.estimatedWaitMinutes} min
                  </div>
                </div>
                <div className="rounded bg-ivory-50 p-3 border border-stonebg-200">
                  <div className="text-xs text-ink-600 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isTa ? 'மண்டலம் & நபர்கள்' : 'Zone & Party'}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold text-ink-900">
                    {activeToken.assignedZoneId} • {activeToken.partySize}
                  </div>
                </div>
              </div>

              {/* Bilingual Announcements */}
              <div className="space-y-2 text-sm">
                <div className="rounded-md border border-stonebg-300 bg-stonebg-100 p-3">
                  <div className="text-xs font-bold text-maroon-800">English Guidance</div>
                  <p className="mt-1 text-ink-900">{activeToken.instructionsEn}</p>
                </div>
                <div className="rounded-md border border-stonebg-300 bg-stonebg-100 p-3 font-tamil">
                  <div className="text-xs font-bold text-maroon-800">தமிழ் அறிவிப்பு</div>
                  <p className="mt-1 text-ink-900">{activeToken.instructionsTa}</p>
                </div>
              </div>

              {/* Token Lifecycle Strip */}
              <div>
                <div className="text-xs font-bold text-ink-600 mb-1.5">Token Lifecycle States</div>
                <div className="flex flex-wrap gap-1.5">
                  {TOKEN_STATES.map((st) => (
                    <span
                      key={st}
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                        activeToken.status === st
                          ? 'bg-maroon-700 text-white border-maroon-700'
                          : 'bg-ivory-50 text-ink-600 border-stonebg-300'
                      }`}
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          )}
        </section>
      </div>

      {/* Mandatory Offline & Phone-Free Alternative Instructions */}
      <section className="rounded-lg border border-stonebg-300 bg-stonebg-100 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-maroon-900 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-maroon-700" aria-hidden="true" />
          <span>{isTa ? 'கைபேசி மற்றும் இணையம் இல்லாத மாற்று வசதிகள்' : 'Offline & Phone-Free Temple Access (Mandatory Parity)'}</span>
        </h2>
        <p className="mt-2 text-sm text-ink-700">
          {isTa
            ? 'கோவிலுக்குள் கைபேசி அனுமதி இல்லை என்பதால் அனைத்து பக்தர்களுக்கும் கீழ்க்கண்ட நேரடி வசதிகள் முதன்மை வழியாகும்:'
            : 'Because mobile phones are prohibited inside Arunachaleswarar Temple premises, ARUNA FLOW treats offline access as a first-class channel:'}
        </p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { title: 'Physical Token Counters', desc: 'Zero-fee counter issuance outside East Rajagopuram holding area.' },
            { title: 'Printed Paper Slips', desc: 'Large-font Tamil & English slip showing Zone Z1 window and ramp access.' },
            { title: 'Public LED Display Boards', desc: 'Synchronized Tamil/English wait estimates & ritual pause notices at junctions.' },
            { title: 'Volunteer Assistance Desks', desc: 'Dedicated help desks for elderly, children, and differently-abled pilgrims.' },
          ].map((off) => (
            <div key={off.title} className="rounded border border-stonebg-300 bg-white p-3.5">
              <div className="font-bold text-maroon-900">{off.title}</div>
              <p className="mt-1 text-ink-600">{off.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
