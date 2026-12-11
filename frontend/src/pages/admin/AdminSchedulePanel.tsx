import { useEffect, useState, type FormEvent } from 'react';
import { Accessibility, CalendarClock } from 'lucide-react';
import { advancedApi } from '../../services/advancedApi';
import { ApiError } from '../../services/api';
import type { BookingRecord, TempleScheduleSettings, TimeSlotInfo } from '../../types/advanced';

export function AdminSchedulePanel({
  token,
  canConfigureSchedule,
}: {
  token: string;
  canConfigureSchedule: boolean;
}) {
  const [slots, setSlots] = useState<TimeSlotInfo[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [accessQueue, setAccessQueue] = useState<BookingRecord[]>([]);
  const [settings, setSettings] = useState<TempleScheduleSettings | null>(null);

  const [catFilter, setCatFilter] = useState<string>('');
  const [giriFilter, setGiriFilter] = useState<'ALL' | 'GIRIVALAM' | 'DIRECT'>('ALL');
  const [seniorOnly, setSeniorOnly] = useState(false);
  const [groupOnly, setGroupOnly] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [sched, cfg] = await Promise.all([
        advancedApi.getAdminSchedule(
          {
            categoryId: catFilter || undefined,
            girivalamOnly: giriFilter === 'ALL' ? undefined : giriFilter === 'GIRIVALAM',
            seniorOnly,
            groupOnly,
          },
          token
        ),
        advancedApi.getScheduleSettings(),
      ]);
      setSlots(sched.slots);
      setBookings(sched.bookings);
      setSettings(cfg);
      const aq = await advancedApi.getAccessibilityQueue(token).catch(() => []);
      setAccessQueue(aq);
    } catch {
      // handled cleanly
    }
  };

  useEffect(() => {
    void loadData();
  }, [catFilter, giriFilter, seniorOnly, groupOnly]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setMsg(null);
    try {
      await advancedApi.updateScheduleSettings(settings, token);
      setMsg('Temple operating hours and capacity settings updated.');
      await loadData();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Unable to save schedule settings');
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="rounded-lg border border-stonebg-300 bg-white p-4 shadow-stone flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold text-maroon-900 flex items-center gap-1.5">
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
          <span>Filter Live Schedule:</span>
        </span>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded border border-stonebg-300 px-2.5 py-1.5">
          <option value="">All Categories</option>
          <option value="GENERAL">General (Free)</option>
          <option value="SPECIAL_50">Special ₹50 (Demo)</option>
        </select>
        <select value={giriFilter} onChange={(e) => setGiriFilter(e.target.value as 'ALL' | 'GIRIVALAM' | 'DIRECT')} className="rounded border border-stonebg-300 px-2.5 py-1.5">
          <option value="ALL">All Journeys</option>
          <option value="GIRIVALAM">Girivalam Only</option>
          <option value="DIRECT">Direct Darshan Only</option>
        </select>
        <label className="flex items-center gap-1.5 font-semibold">
          <input type="checkbox" checked={seniorOnly} onChange={(e) => setSeniorOnly(e.target.checked)} />
          <span>Senior / Accessibility</span>
        </label>
        <label className="flex items-center gap-1.5 font-semibold">
          <input type="checkbox" checked={groupOnly} onChange={(e) => setGroupOnly(e.target.checked)} />
          <span>Group Bookings</span>
        </label>
      </div>

      {/* Hourly Slots Table */}
      <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone overflow-x-auto">
        <h2 className="text-base font-bold text-maroon-900 mb-3">
          Hourly Darshan Slot Capacity Monitor (DEMO CONFIGURATION)
        </h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
              <th className="p-2 font-bold">Window</th>
              <th className="p-2 font-bold">Category</th>
              <th className="p-2 font-bold">Usable Cap</th>
              <th className="p-2 font-bold">Allocated</th>
              <th className="p-2 font-bold">Remaining</th>
              <th className="p-2 font-bold">Girivalam / Direct</th>
              <th className="p-2 font-bold">Senior Assist</th>
              <th className="p-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stonebg-200 text-ink-800">
            {slots.map((s) => (
              <tr key={s.id}>
                <td className="p-2 font-semibold tabular-nums">{s.startTimeHm}–{s.endTimeHm}</td>
                <td className="p-2">{s.categoryId}</td>
                <td className="p-2 tabular-nums">{s.usableCapacity}</td>
                <td className="p-2 tabular-nums font-semibold">{s.allocatedCount}</td>
                <td className="p-2 tabular-nums">{s.remainingSeats}</td>
                <td className="p-2 tabular-nums">{s.girivalamAllocated} / {s.directAllocated}</td>
                <td className="p-2 tabular-nums">{s.seniorAssistanceCount}</td>
                <td className="p-2 font-bold">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Senior & Accessibility Assisted Admission Queue */}
      <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
        <h3 className="text-base font-bold text-maroon-900 flex items-center gap-2 mb-3">
          <Accessibility className="h-4 w-4 text-maroon-700" aria-hidden="true" />
          <span>Assisted Accessibility &amp; Senior-Citizen Queue ({accessQueue.length})</span>
        </h3>
        {accessQueue.length === 0 ? (
          <p className="text-xs text-ink-500">No active accessibility assistance bookings recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {accessQueue.slice(0, 8).map((b) => (
              <div key={b.id} className="rounded border border-stonebg-300 bg-ivory-50 p-3">
                <div className="font-bold text-maroon-900">
                  {b.bookingRef} • {b.assignedWindowLabel || b.allocationStatus}
                </div>
                <div className="mt-1 text-ink-700">
                  Party: {b.partySize} {b.group?.caregiverLinked ? '(Caregiver linked)' : ''} • {b.accessibilityDetails || 'Senior / Ramp Assistance'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Configurable Operating Hours */}
      {settings && (
        <form onSubmit={handleSaveSettings} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-3">
          <h3 className="text-base font-bold text-maroon-900">
            Temple Operating Hours &amp; Slot Policy (Demo Settings)
          </h3>
          {msg && <p className="text-xs font-semibold text-maroon-800">{msg}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label htmlFor="set-open" className="block font-semibold">Open (HH:MM)</label>
              <input id="set-open" value={settings.templeOpenHm} onChange={(e) => setSettings({ ...settings, templeOpenHm: e.target.value })} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label htmlFor="set-close" className="block font-semibold">Close (HH:MM)</label>
              <input id="set-close" value={settings.templeCloseHm} onChange={(e) => setSettings({ ...settings, templeCloseHm: e.target.value })} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label htmlFor="set-cap" className="block font-semibold">Default Slot Capacity</label>
              <input id="set-cap" type="number" value={settings.defaultSlotCapacity} onChange={(e) => setSettings({ ...settings, defaultSlotCapacity: Number(e.target.value) })} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label htmlFor="set-age" className="block font-semibold">Senior Min Age</label>
              <input id="set-age" type="number" value={settings.seniorCitizenMinAge} onChange={(e) => setSettings({ ...settings, seniorCitizenMinAge: Number(e.target.value) })} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5" />
            </div>
          </div>
          <button
            type="submit"
            disabled={!canConfigureSchedule}
            className="rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            {canConfigureSchedule ? 'Update Schedule Configuration' : 'Supervisor / Admin Required'}
          </button>
        </form>
      )}

      {/* Filtered Bookings List */}
      <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
        <h3 className="text-sm font-bold text-maroon-900 mb-2">Matching Bookings ({bookings.length})</h3>
        <div className="space-y-2 text-xs">
          {bookings.slice(0, 12).map((b) => (
            <div key={b.id} className="rounded border border-stonebg-200 bg-ivory-50 p-2.5 flex flex-wrap justify-between gap-2">
              <span>
                <strong className="font-mono">{b.bookingRef}</strong> • {b.categoryId} • {b.partySize} pax •{' '}
                {b.isGirivalam ? `Girivalam (${b.girivalamStatus})` : 'Direct'}
              </span>
              <span className="font-semibold text-maroon-900">{b.assignedWindowLabel || b.allocationStatus}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
