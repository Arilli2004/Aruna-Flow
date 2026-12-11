import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Footprints,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { advancedApi } from '../../services/advancedApi';
import { ApiError } from '../../services/api';
import type { BookingRecord, DarshanCategoryInfo } from '../../types/advanced';

interface MemberDraft {
  memberName: string;
  age: number;
  needsAccessibility: boolean;
  guardianName: string;
}

export function DevoteeBookingWizard() {
  const { devoteeSession } = useAuth();
  const { language } = useLanguage();
  const isTa = language === 'ta';

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [categories, setCategories] = useState<DarshanCategoryInfo[]>([]);
  const [history, setHistory] = useState<BookingRecord[]>([]);
  const [activeBooking, setActiveBooking] = useState<BookingRecord | null>(null);

  // Step 1-4 Drafts
  const [accompanyingCount, setAccompanyingCount] = useState(0);
  const [accessibilityAssistance, setAccessibilityAssistance] = useState(
    devoteeSession?.devotee.needsAccessibility ?? false
  );
  const [accessibilityDetails, setAccessibilityDetails] = useState('');
  const [categoryId, setCategoryId] = useState<'GENERAL' | 'SPECIAL_50'>('GENERAL');
  const [isGirivalam, setIsGirivalam] = useState(true);
  const [girivalamStartTime, setGirivalamStartTime] = useState(() => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    return now.toISOString().slice(0, 16);
  });
  const [girivalamEstDurationMin, setGirivalamEstDurationMin] = useState(240);
  const [restDurationMin, setRestDurationMin] = useState(60);

  const [groupType, setGroupType] = useState<'INDIVIDUAL' | 'FAMILY' | 'GROUP'>('INDIVIDUAL');
  const [members, setMembers] = useState<MemberDraft[]>([]);
  const [issueIndividualMemberQrs, setIssueIndividualMemberQrs] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void advancedApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (devoteeSession?.accessToken) {
      void advancedApi
        .getMyBookings(devoteeSession.accessToken)
        .then((list) => {
          setHistory(list);
          if (list.length > 0 && !activeBooking) {
            setActiveBooking(list[0]);
          }
        })
        .catch(() => {});
    }
  }, [devoteeSession]);

  if (!devoteeSession) {
    return (
      <section className="rounded-lg border-2 border-maroon-700 bg-white p-6 shadow-stone">
        <h2 className="text-lg font-bold text-maroon-900">
          {isTa
            ? 'படிநிலை தரிசன & கிரிவல முன்பதிவு (உள்நுழைவு தேவை)'
            : 'Girivalam-Aware 5-Step Darshan Registration'}
        </h2>
        <p className="mt-2 text-sm text-ink-700">
          {isTa
            ? 'தனிநபர், குடும்பம் அல்லது குழு தரிசன முன்பதிவு மற்றும் குறியிடப்பட்ட QR டோக்கன் பெற பக்தர் கணக்கில் உள்நுழையவும்.'
            : 'Sign in or create a minimal devotee account to schedule dynamic same-day darshan, link family/senior members, and receive a signed opaque QR token.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/devotee/login"
            className="min-h-[48px] inline-flex items-center rounded-md bg-maroon-700 px-5 py-3 text-sm font-bold text-white hover:bg-maroon-800"
          >
            {isTa ? 'பக்தர் கணக்கு பதிவு / உள்நுழைவு →' : 'Register / Sign In as Devotee →'}
          </Link>
        </div>
      </section>
    );
  }

  const estimatedCompletionLabel = (() => {
    const start = new Date(girivalamStartTime);
    if (Number.isNaN(start.getTime())) return '—';
    const comp = new Date(start.getTime() + girivalamEstDurationMin * 60_000);
    const ready = new Date(comp.getTime() + restDurationMin * 60_000);
    return `Completion ~${comp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Ready for Darshan ~${ready.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  })();

  const handleAddMember = () => {
    setMembers((prev) => [
      ...prev,
      {
        memberName: '',
        age: 35,
        needsAccessibility: false,
        guardianName: devoteeSession.devotee.name,
      },
    ]);
  };

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const partySize =
        groupType === 'INDIVIDUAL'
          ? 1 + accompanyingCount
          : Math.max(1, members.length);
      const created = await advancedApi.createBooking(
        {
          categoryId,
          groupType,
          partySize,
          preferredLanguage: language,
          isGirivalam,
          girivalamStartTime: isGirivalam ? new Date(girivalamStartTime).toISOString() : undefined,
          girivalamEstDurationMin: isGirivalam ? girivalamEstDurationMin : undefined,
          restDurationMin: isGirivalam ? restDurationMin : 0,
          accessibilityAssistance,
          accessibilityDetails: accessibilityDetails.trim() || undefined,
          members: groupType === 'INDIVIDUAL' ? [] : members,
          issueIndividualMemberQrs,
        },
        devoteeSession.accessToken
      );
      setActiveBooking(created);
      setHistory((prev) => [created, ...prev]);
      setStep(5);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stonebg-200">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-maroon-700">
              {isTa ? 'படிநிலை தரிசன முன்பதிவு' : '5-Step Dynamic Darshan Wizard'}
            </span>
            <h2 className="text-lg font-bold text-maroon-900">
              {devoteeSession.devotee.name} • {devoteeSession.devotee.mobileNumber}
            </h2>
          </div>
          <div className="flex gap-1.5" role="tablist" aria-label="Registration wizard steps">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n)}
                className={`h-8 w-8 rounded text-xs font-bold border ${
                  step === n
                    ? 'bg-maroon-700 text-white border-maroon-700'
                    : 'bg-ivory-50 text-ink-700 border-stonebg-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </div>
        )}

        {/* STEP 1: DEVOTEE DETAILS */}
        {step === 1 && (
          <div className="mt-5 space-y-4">
            <h3 className="text-base font-bold text-maroon-900">Step 1 — Devotee &amp; Assistance Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm rounded bg-ivory-50 p-4 border border-stonebg-200">
              <div><strong>Name:</strong> {devoteeSession.devotee.name}</div>
              <div><strong>Age:</strong> {devoteeSession.devotee.age}</div>
              <div><strong>Mobile:</strong> {devoteeSession.devotee.mobileNumber}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wiz-accompany" className="block text-sm font-semibold">
                  Accompanying Devotees (for Individual/Small Party)
                </label>
                <input
                  id="wiz-accompany"
                  type="number"
                  min={0}
                  max={10}
                  value={accompanyingCount}
                  onChange={(e) => setAccompanyingCount(Number(e.target.value))}
                  className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="wiz-acc-det" className="block text-sm font-semibold">
                  Accessibility / Mobility Note (Optional)
                </label>
                <input
                  id="wiz-acc-det"
                  value={accessibilityDetails}
                  onChange={(e) => setAccessibilityDetails(e.target.value)}
                  placeholder="Wheelchair ramp or seated rest preference"
                  className="mt-1 w-full min-h-[44px] rounded border border-stonebg-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 min-h-[48px] rounded border border-stonebg-300 bg-ivory-50 px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibilityAssistance}
                onChange={(e) => setAccessibilityAssistance(e.target.checked)}
                className="h-5 w-5 accent-maroon-700"
              />
              <span className="text-sm font-semibold flex items-center gap-1.5">
                <Accessibility className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                <span>Require Senior-Citizen (60+) or Disability Assistance</span>
              </span>
            </label>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[44px] rounded-md bg-maroon-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-maroon-800"
            >
              Next: Select Darshan Category →
            </button>
          </div>
        )}

        {/* STEP 2: DARSHAN CATEGORY */}
        {step === 2 && (
          <div className="mt-5 space-y-4">
            <h3 className="text-base font-bold text-maroon-900">Step 2 — Darshan Category</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(categories.length > 0
                ? categories
                : [
                    {
                      id: 'GENERAL',
                      name: 'General Darshan (Free)',
                      nameTa: 'பொது தரிசனம் (இலவசம்)',
                      feeInr: 0,
                      description: 'Free capacity-based allocation with dynamic reporting window.',
                    },
                    {
                      id: 'SPECIAL_50',
                      name: 'Special Entry Darshan (₹50 Category — Demo)',
                      nameTa: 'சிறப்பு தரிசனம் (₹50 பிரிவு — மாதிரி)',
                      feeInr: 50,
                      description: 'Separate demo classification; subject to verified official temple ticketing.',
                    },
                  ]
              ).map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id as 'GENERAL' | 'SPECIAL_50')}
                    className={`text-left rounded-lg border-2 p-4 transition-colors ${
                      selected
                        ? 'border-maroon-700 bg-maroon-50/50'
                        : 'border-stonebg-300 bg-white hover:bg-ivory-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-maroon-900">{cat.name}</span>
                      <span className="rounded bg-maroon-700 px-2 py-0.5 text-xs font-bold text-gold-200">
                        {cat.feeInr === 0 ? 'FREE' : `₹${cat.feeInr} (DEMO)`}
                      </span>
                    </div>
                    <p className="font-tamil text-xs text-gold-700 mt-1">{cat.nameTa}</p>
                    <p className="mt-2 text-xs text-ink-700">{cat.description}</p>
                  </button>
                );
              })}
            </div>

            {categoryId === 'SPECIAL_50' && (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                <strong>Payment Notice:</strong> Live payments are intentionally disabled in this prototype. ARUNA FLOW is not connected to the temple’s official ₹50 ticketing payment gateway.
              </div>
            )}

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="rounded border border-stonebg-300 px-4 py-2 text-sm font-semibold">
                ← Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="rounded-md bg-maroon-700 px-5 py-2 text-sm font-bold text-white hover:bg-maroon-800">
                Next: Girivalam Selection →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: GIRIVALAM SELECTION */}
        {step === 3 && (
          <div className="mt-5 space-y-4">
            <h3 className="text-base font-bold text-maroon-900">
              Step 3 — Are you planning to complete Girivalam?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsGirivalam(true)}
                className={`rounded-md border-2 p-4 text-left ${
                  isGirivalam ? 'border-maroon-700 bg-maroon-50/50' : 'border-stonebg-300 bg-white'
                }`}
              >
                <div className="font-bold text-maroon-900 flex items-center gap-2">
                  <Footprints className="h-4 w-4" aria-hidden="true" />
                  <span>YES — Girivalam + Darshan</span>
                </div>
                <p className="mt-1 text-xs text-ink-600">
                  Schedules your darshan window after expected Girivalam completion &amp; recovery rest.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIsGirivalam(false)}
                className={`rounded-md border-2 p-4 text-left ${
                  !isGirivalam ? 'border-maroon-700 bg-maroon-50/50' : 'border-stonebg-300 bg-white'
                }`}
              >
                <div className="font-bold text-maroon-900">NO — Direct Darshan</div>
                <p className="mt-1 text-xs text-ink-600">
                  Assigns the next fair, uncongested direct-darshan window based on temple capacity.
                </p>
              </button>
            </div>

            {isGirivalam && (
              <div className="rounded-md border border-stonebg-300 bg-ivory-50 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="g-start" className="block text-xs font-semibold">Expected Start Time</label>
                    <input
                      id="g-start"
                      type="datetime-local"
                      value={girivalamStartTime}
                      onChange={(e) => setGirivalamStartTime(e.target.value)}
                      className="mt-1 w-full rounded border border-stonebg-300 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="g-dur" className="block text-xs font-semibold">Est. Walk Duration (min)</label>
                    <input
                      id="g-dur"
                      type="number"
                      min={120}
                      max={600}
                      step={15}
                      value={girivalamEstDurationMin}
                      onChange={(e) => setGirivalamEstDurationMin(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-stonebg-300 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="g-rest" className="block text-xs font-semibold">Recovery / Freshen-up (min)</label>
                    <input
                      id="g-rest"
                      type="number"
                      min={0}
                      max={180}
                      step={15}
                      value={restDurationMin}
                      onChange={(e) => setRestDurationMin(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-stonebg-300 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>
                <p className="text-xs font-semibold text-maroon-900 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Estimated Journey Plan: {estimatedCompletionLabel}</span>
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(2)} className="rounded border border-stonebg-300 px-4 py-2 text-sm font-semibold">
                ← Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="rounded-md bg-maroon-700 px-5 py-2 text-sm font-bold text-white hover:bg-maroon-800">
                Next: Individual / Family / Group →
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: GROUP REGISTRATION */}
        {step === 4 && (
          <div className="mt-5 space-y-4">
            <h3 className="text-base font-bold text-maroon-900">Step 4 — Individual, Family or Group</h3>
            <div className="grid grid-cols-3 gap-2">
              {(['INDIVIDUAL', 'FAMILY', 'GROUP'] as const).map((gt) => (
                <button
                  key={gt}
                  type="button"
                  onClick={() => {
                    setGroupType(gt);
                    if (gt !== 'INDIVIDUAL' && members.length === 0) {
                      setMembers([
                        {
                          memberName: devoteeSession.devotee.name,
                          age: devoteeSession.devotee.age,
                          needsAccessibility: accessibilityAssistance,
                          guardianName: devoteeSession.devotee.name,
                        },
                      ]);
                    }
                  }}
                  className={`min-h-[44px] rounded border text-xs font-bold ${
                    groupType === gt
                      ? 'bg-maroon-700 text-white border-maroon-700'
                      : 'bg-ivory-50 text-ink-900 border-stonebg-300'
                  }`}
                >
                  {gt}
                </button>
              ))}
            </div>

            {groupType !== 'INDIVIDUAL' && (
              <div className="space-y-3 rounded-md border border-stonebg-300 bg-ivory-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-maroon-900 flex items-center gap-1.5">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Group Members (Caregivers &amp; Seniors Kept Together)</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="inline-flex items-center gap-1 rounded bg-maroon-700 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Member
                  </button>
                </div>

                {members.map((m, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded border border-stonebg-200">
                    <input
                      placeholder="Member name"
                      value={m.memberName}
                      onChange={(e) => {
                        const copy = [...members];
                        copy[idx].memberName = e.target.value;
                        setMembers(copy);
                      }}
                      className="sm:col-span-4 rounded border border-stonebg-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={m.age}
                      onChange={(e) => {
                        const copy = [...members];
                        copy[idx].age = Number(e.target.value);
                        setMembers(copy);
                      }}
                      className="sm:col-span-2 rounded border border-stonebg-300 px-2 py-1.5 text-xs"
                      aria-label={`Member ${idx + 1} age`}
                    />
                    <span className="sm:col-span-2 text-[11px] font-bold text-maroon-800">
                      {m.age < 14 ? 'CHILD (Guardian)' : m.age >= 60 ? 'SENIOR (60+)' : 'ADULT'}
                    </span>
                    <label className="sm:col-span-3 flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={m.needsAccessibility || m.age >= 60}
                        onChange={(e) => {
                          const copy = [...members];
                          copy[idx].needsAccessibility = e.target.checked;
                          setMembers(copy);
                        }}
                      />
                      <span>Assist</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setMembers((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove member"
                      className="sm:col-span-1 text-red-700 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={issueIndividualMemberQrs}
                    onChange={(e) => setIssueIndividualMemberQrs(e.target.checked)}
                  />
                  <span>Also generate optional individual member QR tokens linked to this group</span>
                </label>
              </div>
            )}

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(3)} className="rounded border border-stonebg-300 px-4 py-2 text-sm font-semibold">
                ← Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="min-h-[44px] rounded-md bg-maroon-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-maroon-800 disabled:opacity-50"
              >
                {submitting ? 'Allocating Reporting Window...' : 'Confirm & Generate Opaque QR Token'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: CONFIRMATION & SCANNABLE OPAQUE QR */}
        {step === 5 && activeBooking && (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-maroon-900 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                <span>Booking Confirmation &amp; Opaque QR Token</span>
              </h3>
              <span className="rounded bg-maroon-700 px-3 py-1 text-xs font-bold text-gold-200">
                {activeBooking.bookingRef}
              </span>
            </div>

            {activeBooking.allocationStatus === 'CAPACITY_SHORTAGE_PENDING' && (
              <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Same-Day Safe Capacity Limit Reached:</strong> Overbooking is blocked. Please review next available operational guidance with temple authorities.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 rounded-lg border border-stonebg-300 bg-ivory-50 p-5">
              <div className="md:col-span-5 flex flex-col items-center justify-center rounded-md bg-white p-4 border border-stonebg-200">
                {activeBooking.qrToken ? (
                  <>
                    <QRCodeSVG value={activeBooking.qrToken.opaquePayload} size={172} level="M" />
                    <p className="mt-3 font-mono text-xs font-bold text-maroon-900">
                      {activeBooking.qrToken.opaquePayload}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-600 text-center">
                      Opaque HMAC-signed reference • Zero PII encoded inside QR
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-ink-600">No QR generated</p>
                )}
              </div>

              <div className="md:col-span-7 space-y-2.5 text-sm">
                <div>
                  <strong>Darshan Category:</strong> {activeBooking.categoryId} ({activeBooking.paymentVerificationStatus})
                </div>
                <div>
                  <strong>Journey Type:</strong> {activeBooking.isGirivalam ? `Girivalam (${activeBooking.girivalamStatus})` : 'Direct Darshan'}
                </div>
                <div>
                  <strong>Assigned Reporting Window:</strong>{' '}
                  <span className="font-bold text-maroon-900">
                    {activeBooking.assignedWindowLabel || 'Pending Capacity Allocation'}
                  </span>
                </div>
                <div>
                  <strong>Party Size &amp; Accessibility:</strong> {activeBooking.partySize} devotee(s)
                  {activeBooking.seniorCitizenAssistance ? ' • Senior Citizen Assistance' : ''}
                  {activeBooking.accessibilityAssistance ? ' • Accessibility Ramp' : ''}
                </div>
                <div className="rounded border border-stonebg-300 bg-white p-3 text-xs text-ink-700">
                  <strong>Transparent Allocation Explanation:</strong> {activeBooking.allocationReason}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Registration & Darshan History */}
      {history.length > 0 && (
        <section className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
          <h3 className="text-base font-bold text-maroon-900 mb-3">
            My Registrations &amp; Darshan History
          </h3>
          <div className="space-y-2">
            {history.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setActiveBooking(b);
                  setStep(5);
                }}
                className="w-full text-left rounded border border-stonebg-300 bg-ivory-50 hover:bg-stonebg-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-maroon-900">{b.bookingRef}</span> •{' '}
                  <span>{b.categoryId}</span> •{' '}
                  <span>{b.isGirivalam ? `Girivalam (${b.girivalamStatus})` : 'Direct Darshan'}</span>
                </div>
                <div className="font-semibold text-maroon-800">
                  {b.assignedWindowLabel || b.allocationStatus} • {b.tokenStatus}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
