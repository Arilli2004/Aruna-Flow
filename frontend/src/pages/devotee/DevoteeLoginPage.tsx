import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Accessibility, ArrowRight, Globe, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ApiError } from '../../services/api';

export function DevoteeLoginPage() {
  const { language, toggleLanguage } = useLanguage();
  const { devoteeSession, registerDevotee, loginDevotee, logoutDevotee } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [age, setAge] = useState(28);
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [needsAccessibility, setNeedsAccessibility] = useState(false);
  const [accessibilityNotes, setAccessibilityNotes] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTa = language === 'ta';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'register') {
        await registerDevotee({
          name: name.trim(),
          age: Number(age),
          mobileNumber: mobileNumber.trim(),
          password,
          preferredLanguage: language,
          needsAccessibility: needsAccessibility || Number(age) >= 60,
          accessibilityNotes: accessibilityNotes.trim() || undefined,
          emergencyContact: emergencyContact.trim() || undefined,
        });
      } else {
        await loginDevotee(mobileNumber.trim(), password);
      }
      navigate('/devotee');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to authenticate devotee account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-6 ${isTa ? 'font-tamil' : ''}`}>
      <header className="rounded-lg bg-maroon-900 text-ivory-50 p-6 border-b-4 border-gold-500 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-maroon-950 border border-gold-500/40 px-2.5 py-0.5 text-xs font-bold text-gold-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isTa ? 'பக்தர் கணக்கு நுழைவு (DEMO)' : 'DEVOTEE ACCOUNT PORTAL (DEMO)'}</span>
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">
            {isTa ? 'பக்தர் பதிவு மற்றும் உள்நுழைவு' : 'Devotee Registration & Sign In'}
          </h1>
          <p className="mt-1 text-xs text-ivory-100/85">
            {isTa
              ? 'ஆதார் அல்லது பயோமெட்ரிக் தரவு தேவையில்லை.'
              : 'Minimal personal data only — no Aadhaar numbers, biometrics, or identity documents requested.'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleLanguage}
          className="focus-on-dark min-h-[44px] inline-flex items-center gap-1.5 rounded bg-gold-500 px-3.5 py-2 text-xs font-bold text-maroon-950 hover:bg-gold-400"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span>{isTa ? 'English' : 'தமிழ்'}</span>
        </button>
      </header>

      {devoteeSession && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-emerald-950">
            <UserCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <span>
              Signed in as <strong>{devoteeSession.devotee.name}</strong> ({devoteeSession.devotee.mobileNumber})
            </span>
          </div>
          <div className="flex gap-2">
            <Link to="/devotee" className="rounded bg-maroon-700 px-3 py-1.5 text-xs font-bold text-white">
              Open Registration Wizard →
            </Link>
            <button
              type="button"
              onClick={logoutDevotee}
              className="rounded border border-stonebg-300 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone">
        <div className="grid grid-cols-2 gap-2 mb-6">
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`min-h-[44px] rounded-md text-sm font-bold border ${
              mode === 'register'
                ? 'bg-maroon-700 text-white border-maroon-700'
                : 'bg-ivory-50 text-ink-900 border-stonebg-300'
            }`}
          >
            {isTa ? 'புதிய பக்தர் பதிவு' : 'Create Devotee Account'}
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`min-h-[44px] rounded-md text-sm font-bold border ${
              mode === 'login'
                ? 'bg-maroon-700 text-white border-maroon-700'
                : 'bg-ivory-50 text-ink-900 border-stonebg-300'
            }`}
          >
            {isTa ? 'உள்நுழைவு' : 'Existing Devotee Login'}
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dl-name" className="block text-sm font-semibold">
                  {isTa ? 'பெயர்' : 'Full Name'}
                </label>
                <input
                  id="dl-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Arjun Kumar"
                  className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="dl-age" className="block text-sm font-semibold">
                  {isTa ? 'வயது' : 'Age (for Senior/Child Care)'}
                </label>
                <input
                  id="dl-age"
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="dl-mobile" className="block text-sm font-semibold">
              {isTa ? 'கைபேசி எண்' : 'Mobile Number'}
            </label>
            <input
              id="dl-mobile"
              required
              minLength={8}
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="10-digit demo mobile number"
              className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="dl-pass" className="block text-sm font-semibold">
              {isTa ? 'கடவுச்சொல்' : 'Password (min 6 characters)'}
            </label>
            <input
              id="dl-pass"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="dl-emerg" className="block text-sm font-semibold">
                  {isTa ? 'அவசர தொடர்பு எண் (விருப்பம்)' : 'Optional Emergency Contact'}
                </label>
                <input
                  id="dl-emerg"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Optional family contact"
                  className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-3 min-h-[48px] rounded border border-stonebg-300 bg-ivory-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={needsAccessibility || age >= 60}
                  onChange={(e) => setNeedsAccessibility(e.target.checked)}
                  className="h-5 w-5 accent-maroon-700"
                />
                <span className="text-sm font-semibold flex items-center gap-1.5">
                  <Accessibility className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                  <span>
                    {isTa
                      ? 'முதியோர் (60+) / சக்கர நாற்காலி / மாற்றுத்திறனாளி உதவி'
                      : 'Request Senior-Citizen / Mobility / Wheelchair Assistance'}
                  </span>
                </span>
              </label>

              {(needsAccessibility || age >= 60) && (
                <div>
                  <label htmlFor="dl-acc-notes" className="block text-xs font-semibold">
                    Accessibility Notes (Optional)
                  </label>
                  <input
                    id="dl-acc-notes"
                    value={accessibilityNotes}
                    onChange={(e) => setAccessibilityNotes(e.target.value)}
                    placeholder="e.g., Wheelchair ramp needed at East Rajagopuram"
                    className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-md bg-maroon-700 px-4 py-3 text-base font-bold text-white hover:bg-maroon-800 disabled:opacity-50"
          >
            <span>
              {submitting
                ? 'Processing...'
                : mode === 'register'
                ? isTa
                  ? 'பதிவு செய்து தரிசன முன்பதிவுக்குச் செல்லவும்'
                  : 'Register & Continue to Darshan Booking'
                : isTa
                ? 'உள்நுழைக'
                : 'Sign In to Devotee Portal'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
