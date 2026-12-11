import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  LogOut,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLiveOperationsData } from '../../hooks/useLiveZones';
import { api, ApiError } from '../../services/api';
import { advancedApi } from '../../services/advancedApi';
import { StatusIndicatorBadge, type OperationalStatus } from '../../components/ui/Badges';
import { humanizeRecommendation, humanizeRole } from '../../utils/labels';
import { AdminLoginGate } from './AdminLoginGate';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminSchedulePanel } from './AdminSchedulePanel';
import { AdminStaffPanel } from './AdminStaffPanel';
import type { AdvancedAdminDashboard } from '../../types/advanced';
import type { AuditLogEntry } from '../../types/platform';

type AdminTab = 'overview' | 'schedule' | 'zones' | 'guardian' | 'admission' | 'incidents' | 'staff' | 'analytics';

const GUIDED_TOUR_STEPS: Array<{ tab: AdminTab; title: string; detail: string }> = [
  {
    tab: 'overview',
    title: '1. Overview & Live Monitoring',
    detail: 'All metrics carry explicit SIMULATED badges. Observe live zone occupancy, estimated wait, and WebSocket stream status.',
  },
  {
    tab: 'zones',
    title: '2. Zone Configuration & Manual Fallback',
    detail: 'Review Z1–Z4 capacities (demo values) and verify volunteer manual headcount fallback when sensors are offline.',
  },
  {
    tab: 'guardian',
    title: '3. Sanctum Flow Guardian',
    detail: 'See how planned ritual pauses (abhishekam/deeparadhana) are separated from unexpected stoppages and sensor outages.',
  },
  {
    tab: 'admission',
    title: '4. Human-Supervised Admission Control',
    detail: 'Software only recommends CONTINUE / REDUCE / PAUSE / MANUAL_REVIEW. Authorized operators review and log every action.',
  },
  {
    tab: 'analytics',
    title: '5. Analytics, CSV Export & Audit Log',
    detail: 'Inspect simulated time-series charts, download CSV telemetry, and verify the immutable operator audit trail.',
  },
];

function mapQueueState(state: string): OperationalStatus {
  if (state === 'PLANNED_RITUAL_PAUSE') return 'RITUAL_PAUSE';
  if (state === 'SLOW' || state === 'STOPPED' || state === 'SENSOR_FAILURE') return state;
  return 'NORMAL';
}

export function AdminDashboardPage() {
  const {
    session,
    isReadOnlyReviewer,
    canOperate,
    canConfigureZones,
    canConfigureSchedule,
    canManageStaff,
    logout,
  } = useAuth();
  const { zones, summary, admissions, incidents, history, health, wsState, loading, error, refreshAll } =
    useLiveOperationsData();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [tourOpen, setTourOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [advDash, setAdvDash] = useState<AdvancedAdminDashboard | null>(null);

  // Forms state
  const [selectedZoneId, setSelectedZoneId] = useState('Z1');
  const [capInput, setCapInput] = useState('600');
  const [manualOcc, setManualOcc] = useState('140');
  const [manualIn, setManualIn] = useState('18');
  const [manualOut, setManualOut] = useState('18');

  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [incZone, setIncZone] = useState('Z3');
  const [incCategory, setIncCategory] = useState('OBSTRUCTION');
  const [incSeverity, setIncSeverity] = useState('HIGH');
  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');

  useEffect(() => {
    if (session?.accessToken) {
      void advancedApi.getAdminDashboard(session.accessToken).then(setAdvDash).catch(() => {});
      if (['ADMIN', 'TEMPLE_ADMIN', 'SUPERVISOR', 'QUEUE_SUPERVISOR', 'GOV_REVIEWER'].includes(session.user.role)) {
        void api.getAuditLogs(session.accessToken).then(setAuditLogs).catch(() => {});
      }
    }
  }, [session, zones]);

  if (!session) {
    return <AdminLoginGate />;
  }

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    setActionMsg(null);
    try {
      await fn();
      await refreshAll();
      setActionMsg({ type: 'ok', text: successMessage });
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Operational action failed',
      });
    }
  };

  const handleZoneConfigSubmit = (e: FormEvent) => {
    e.preventDefault();
    const zone = zones.find((z) => z.id === selectedZoneId);
    if (!zone) return;
    void runAction(async () => {
      await api.updateZoneConfig(
        selectedZoneId,
        {
          demoCapacity: Number(capInput),
          warningThresholdPct: zone.warningThresholdPct,
          criticalThresholdPct: zone.criticalThresholdPct,
          baseServiceRatePerMin: zone.baseServiceRatePerMin,
        },
        session.accessToken
      );
    }, `Updated demo capacity for ${selectedZoneId} to ${capInput}.`);
  };

  const handleManualTallySubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      await api.submitManualReading(
        selectedZoneId,
        {
          occupancy: Number(manualOcc),
          entryCount: Number(manualIn),
          exitCount: Number(manualOut),
          movementSpeedMps: 0.55,
          note: 'Control-room manual volunteer headcount',
        },
        session.accessToken
      );
    }, `Recorded manual volunteer headcount for ${selectedZoneId}.`);
  };

  const handleCreateIncident = (e: FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      await api.createIncident(
        {
          zoneId: incZone,
          category: incCategory,
          severity: incSeverity,
          title: incTitle,
          description: incDesc,
        },
        session.accessToken
      );
      setIncTitle('');
      setIncDesc('');
    }, `Logged incident in ${incZone}.`);
  };

  const openIncidents = incidents.filter((i) => i.status !== 'RESOLVED');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Control Room Header */}
      <header className="rounded-xl border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-maroon-700 px-2.5 py-0.5 text-[11px] font-bold text-gold-200">
              DEMONSTRATION CONTROL ROOM
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${
                wsState === 'connected'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              {wsState === 'connected' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span>{wsState === 'connected' ? 'Live Connected' : 'Standard Refresh'}</span>
            </span>
            <span className="rounded border border-stonebg-300 bg-ivory-50 px-2.5 py-0.5 text-[11px] font-semibold text-maroon-900">
              {humanizeRole(session.user.role)}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-maroon-900">
            Temple Crowd Operations Dashboard
          </h1>
          <p className="text-xs text-ink-600">
            Signed in as <strong>{session.user.displayName}</strong> • Demonstration figures shown below are simulated.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/verification"
            className="inline-flex items-center gap-1.5 rounded-md border border-maroon-700 bg-white px-3 py-2 text-xs font-bold text-maroon-900 hover:bg-maroon-50"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>QR &amp; Checkpoints</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setTourOpen((v) => !v);
              setActiveTab(GUIDED_TOUR_STEPS[tourIndex].tab);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-gold-500 bg-gold-100 px-3 py-2 text-xs font-bold text-maroon-950 hover:bg-gold-200"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tourOpen ? 'Hide Guided Tour' : 'Guided Demo Tour'}</span>
          </button>

          {canOperate && (
            <button
              type="button"
              onClick={() =>
                void runAction(async () => {
                  await api.triggerTick(session.accessToken);
                }, 'Simulated telemetry tick generated.')
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-maroon-700 px-3 py-2 text-xs font-semibold text-white hover:bg-maroon-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Step Telemetry</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-md border border-stonebg-300 bg-white px-3 py-2 text-xs font-semibold text-ink-900 hover:bg-stonebg-100"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Read-Only Reviewer Banner */}
      {isReadOnlyReviewer && (
        <div className="rounded-md border border-blue-300 bg-blue-50 px-4 py-3 text-xs text-blue-950 flex items-center justify-between gap-3">
          <span>
            <strong>Demonstration Mode (Read-Only Government Reviewer):</strong> You can inspect all live simulated screens, charts, and audit logs. Operational mutations are enforced as read-only by backend RBAC.
          </span>
        </div>
      )}

      {/* Manual Fallback / Degraded Health Alert */}
      {health?.manualFallbackActive && (
        <div role="alert" className="rounded-md border-2 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950 flex items-start gap-3">
          <Wrench className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>MANUAL FALLBACK MODE ACTIVE:</strong> {health.details} Automated gate recommendations are paused to <code className="font-mono text-xs">MANUAL_REVIEW</code>; use volunteer radio tallies in the Queue Zones tab.
          </div>
        </div>
      )}

      {/* Guided Tour Drawer */}
      {tourOpen && (
        <section aria-label="Guided dashboard tour" className="rounded-lg border-2 border-maroon-700 bg-maroon-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-maroon-900">{GUIDED_TOUR_STEPS[tourIndex].title}</h2>
              <p className="mt-1 text-xs text-ink-700">{GUIDED_TOUR_STEPS[tourIndex].detail}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={tourIndex === 0}
                onClick={() => {
                  const next = tourIndex - 1;
                  setTourIndex(next);
                  setActiveTab(GUIDED_TOUR_STEPS[next].tab);
                }}
                className="rounded border border-stonebg-300 bg-white px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={tourIndex === GUIDED_TOUR_STEPS.length - 1}
                onClick={() => {
                  const next = tourIndex + 1;
                  setTourIndex(next);
                  setActiveTab(GUIDED_TOUR_STEPS[next].tab);
                }}
                className="rounded bg-maroon-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        </section>
      )}

      {error && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error} — Ensure the FastAPI backend is running on port 8000.
        </div>
      )}

      {actionMsg && (
        <div
          role="status"
          className={`rounded-md border px-4 py-2.5 text-xs font-semibold ${
            actionMsg.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-red-300 bg-red-50 text-red-950'
          }`}
        >
          {actionMsg.text}
        </div>
      )}

      {/* Operations Sub-Navigation */}
      <nav aria-label="Operations dashboard sections" className="flex flex-wrap gap-2 border-b border-stonebg-300 pb-3">
        {(
          [
            { id: 'overview', label: 'Overview & Live Monitor' },
            { id: 'schedule', label: 'Live Schedule & Accessibility' },
            { id: 'zones', label: 'Queue Zones & Manual Tally' },
            { id: 'guardian', label: 'Sanctum Guardian & Resilience' },
            { id: 'admission', label: 'Admission Control' },
            { id: 'incidents', label: `Incidents (${openIncidents.length})` },
            { id: 'staff', label: 'Staff & Security Logs' },
            { id: 'analytics', label: 'Analytics & Audit Log' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-bold border transition-colors ${
              activeTab === tab.id
                ? 'bg-maroon-700 text-white border-maroon-700'
                : 'bg-white text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {loading && zones.length === 0 ? (
        <div className="rounded-lg border border-stonebg-300 bg-white p-8 text-center text-sm text-ink-600">
          Loading simulated control-room telemetry...
        </div>
      ) : null}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {advDash && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Total Bookings', val: advDash.metrics.totalRegistrations },
                { label: 'Free General', val: advDash.metrics.freeDarshanRegistrations },
                { label: 'Special ₹50 (Demo)', val: advDash.metrics.specialCategoryRegistrations },
                { label: 'Girivalam', val: advDash.metrics.girivalamDevotees },
                { label: 'Direct Darshan', val: advDash.metrics.directDarshanDevotees },
                { label: 'Senior Assist', val: advDash.metrics.seniorAssistanceRequests },
                { label: 'Group Bookings', val: advDash.metrics.groupRegistrations },
                { label: 'Capacity Shortage', val: advDash.metrics.capacityShortagePending },
              ].map((m) => (
                <div key={m.label} className="rounded border border-stonebg-300 bg-ivory-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-ink-600">{m.label} (DEMO)</div>
                  <div className="mt-1 text-xl font-bold text-maroon-900 tabular-nums">{m.val}</div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Simulated Devotees',
                value: summary ? `${summary.totalSimulatedOccupancy} / ${summary.totalConfiguredCapacity}` : '—',
                sub: `${summary?.overallOccupancyPct ?? 0}% overall demo capacity`,
              },
              {
                label: 'Avg Estimated Wait (Demo)',
                value: summary ? `${summary.averageEstimatedWaitMinutes} min` : '—',
                sub: 'Computed from simulated occupancy & service rate',
              },
              {
                label: 'Active Open Incidents',
                value: String(summary?.openIncidentsCount ?? 0),
                sub: `${summary?.pendingOperatorReviews ?? 0} pending admission reviews`,
              },
              {
                label: 'System Health',
                value: summary?.systemHealthStatus ?? 'HEALTHY',
                sub: summary?.manualFallbackActive ? 'Manual tally fallback active' : 'All simulated feeds nominal',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-lg border border-stonebg-300 bg-white p-4 shadow-stone">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-600">{kpi.label}</span>
                  <span className="rounded bg-stonebg-200 px-1.5 py-0.5 text-[10px] font-bold text-ink-700">
                    SIMULATED
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold text-maroon-900 tabular-nums">{kpi.value}</div>
                <div className="mt-1 text-xs text-ink-600">{kpi.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {zones.map((z) => (
              <article key={z.id} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-maroon-700 px-2 py-0.5 text-xs font-bold text-gold-200">{z.id}</span>
                      <h2 className="text-base font-bold text-maroon-900">{z.name}</h2>
                    </div>
                    <p className="font-tamil text-xs text-ink-600 mt-0.5">{z.nameTa}</p>
                  </div>
                  <StatusIndicatorBadge status={mapQueueState(z.queueState)} />
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-md bg-ivory-50 border border-stonebg-200 p-3 text-center">
                  <div>
                    <div className="text-[11px] text-ink-600">Occupancy</div>
                    <div className="text-sm font-bold text-maroon-900 tabular-nums">
                      {z.occupancy}/{z.demoCapacity}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-600">In / Out</div>
                    <div className="text-sm font-bold text-ink-900 tabular-nums">
                      {z.entryCount} / {z.exitCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-600">Flow Ratio</div>
                    <div className="text-sm font-bold text-ink-900 tabular-nums">{z.flowRatio.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-600">Est. Wait</div>
                    <div className="text-sm font-bold text-maroon-900 tabular-nums">{z.estimatedWaitMinutes}m</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>
                    Guidance: <strong className="text-maroon-900">{humanizeRecommendation(z.recommendedAction)}</strong>
                  </span>
                  <span className="text-ink-500 tabular-nums">
                    Updated {new Date(z.recordedAt).toLocaleTimeString()} ({z.sourceMode === 'MANUAL' ? 'Manual Count' : 'Simulated'})
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: QUEUE ZONES & MANUAL FALLBACK */}
      {activeTab === 'zones' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone overflow-x-auto">
            <h2 className="text-base font-bold text-maroon-900 mb-3">
              Zone Telemetry Matrix (Configured Demo Capacities — Not Actual Temple Limits)
            </h2>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
                  <th className="p-2.5 font-bold">Zone</th>
                  <th className="p-2.5 font-bold">Occupancy / Cap</th>
                  <th className="p-2.5 font-bold">In / Out (Net)</th>
                  <th className="p-2.5 font-bold">Speed</th>
                  <th className="p-2.5 font-bold">Queue State</th>
                  <th className="p-2.5 font-bold">Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stonebg-200 text-ink-800">
                {zones.map((z) => (
                  <tr key={z.id}>
                    <td className="p-2.5 font-semibold">{z.name}</td>
                    <td className="p-2.5 tabular-nums">
                      {z.occupancy} / {z.demoCapacity} ({z.occupancyPct}%)
                    </td>
                    <td className="p-2.5 tabular-nums">
                      {z.entryCount} / {z.exitCount} ({z.netAccumulation >= 0 ? `+${z.netAccumulation}` : z.netAccumulation})
                    </td>
                    <td className="p-2.5 tabular-nums">{z.movementSpeedMps.toFixed(2)} m/s</td>
                    <td className="p-2.5">
                      <StatusIndicatorBadge status={mapQueueState(z.queueState)} />
                    </td>
                    <td className="p-2.5 font-bold text-maroon-900">{z.recommendedAction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Configure Demo Capacity */}
            <form onSubmit={handleZoneConfigSubmit} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                <h3 className="text-base font-bold text-maroon-900">Configure Simulation Capacity</h3>
              </div>
              <p className="text-xs text-ink-600">
                Requires Supervisor or Admin role. Adjusts prototype thresholds without claiming physical temple capacity.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cfg-zone" className="block text-xs font-semibold">Zone</label>
                  <select
                    id="cfg-zone"
                    value={selectedZoneId}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>{z.id} — {z.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cfg-cap" className="block text-xs font-semibold">Demo Capacity</label>
                  <input
                    id="cfg-cap"
                    type="number"
                    min={20}
                    max={5000}
                    value={capInput}
                    onChange={(e) => setCapInput(e.target.value)}
                    className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={!canConfigureZones}
                className="rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-maroon-800"
              >
                {canConfigureZones ? 'Update Demo Capacity' : 'Supervisor/Admin Required'}
              </button>
            </form>

            {/* Manual Volunteer Headcount Fallback */}
            <form onSubmit={handleManualTallySubmit} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                <h3 className="text-base font-bold text-maroon-900">Manual Volunteer Headcount Entry</h3>
              </div>
              <p className="text-xs text-ink-600">
                Used during sensor outages or verification drills to supply direct manual counts.
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="man-occ" className="block text-xs font-semibold">Occupancy</label>
                  <input id="man-occ" type="number" min={0} value={manualOcc} onChange={(e) => setManualOcc(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="man-in" className="block text-xs font-semibold">In / min</label>
                  <input id="man-in" type="number" min={0} value={manualIn} onChange={(e) => setManualIn(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="man-out" className="block text-xs font-semibold">Out / min</label>
                  <input id="man-out" type="number" min={0} value={manualOut} onChange={(e) => setManualOut(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm" />
                </div>
              </div>
              <button
                type="submit"
                disabled={!canOperate}
                className="rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-maroon-800"
              >
                {canOperate ? `Submit Manual Count for ${selectedZoneId}` : 'Operator Role Required'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: SANCTUM GUARDIAN & RESILIENCE */}
      {activeTab === 'guardian' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {zones.map((z) => (
              <div key={z.id} className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-maroon-900">{z.id} — {z.name}</h2>
                  <StatusIndicatorBadge status={mapQueueState(z.queueState)} />
                </div>
                <p className="text-xs text-ink-700">
                  <strong>Cause Classification:</strong> <code className="bg-stonebg-100 px-1.5 py-0.5 rounded">{z.causeClassification}</code>
                </p>
                <p className="text-xs text-ink-600">{z.recommendationReason}</p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canOperate}
                    onClick={() =>
                      void runAction(async () => {
                        await api.toggleRitualPause(
                          z.id,
                          !z.plannedRitualPause,
                          !z.plannedRitualPause ? 'Authorized Abhishekam / Deeparadhana pause' : 'Ritual completed',
                          session.accessToken
                        );
                      }, `Toggled planned ritual pause on ${z.id}.`)
                    }
                    className="rounded border border-maroon-700 px-3 py-1.5 text-xs font-semibold text-maroon-800 hover:bg-maroon-50 disabled:opacity-40"
                  >
                    {z.plannedRitualPause ? 'End Planned Ritual Pause' : 'Start Planned Ritual Pause'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
            <h3 className="text-base font-bold text-maroon-900">Sensor &amp; Network Outage Drill Controls</h3>
            <p className="mt-1 text-xs text-ink-600">
              Test how ARUNA FLOW degrades safely to Manual Fallback Mode without dropping operational visibility.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!canConfigureZones}
                onClick={() =>
                  void runAction(async () => {
                    await api.updateSystemHealth(
                      {
                        networkOk: false,
                        sensorFeedOk: false,
                        manualFallbackActive: true,
                        details: 'Simulated sensor & network outage drill active',
                      },
                      session.accessToken
                    );
                  }, 'Simulated outage drill enabled — Manual Fallback Active.')
                }
                className="rounded-md bg-amber-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-amber-800"
              >
                Simulate Sensor + Network Outage
              </button>
              <button
                type="button"
                disabled={!canConfigureZones}
                onClick={() =>
                  void runAction(async () => {
                    await api.updateSystemHealth(
                      {
                        networkOk: true,
                        sensorFeedOk: true,
                        manualFallbackActive: false,
                        details: 'All simulated feeds restored to nominal state',
                      },
                      session.accessToken
                    );
                  }, 'Restored simulated sensor and network feeds.')
                }
                className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-emerald-800"
              >
                Restore Healthy Telemetry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HUMAN-SUPERVISED ADMISSION CONTROL */}
      {activeTab === 'admission' && (
        <div className="space-y-4">
          <div className="rounded-md border border-maroon-200 bg-maroon-50 px-4 py-3 text-xs text-maroon-900 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Advisory Only — No Autonomous Gate Actuation:</strong> Recommendations below assist authorized temple operators. Every Approve / Override / Defer decision is logged with operator identity and UTC timestamp.
            </span>
          </div>

          <div className="space-y-3">
            {admissions.slice(0, 12).map((adm) => (
              <article key={adm.id} className="rounded-lg border border-stonebg-300 bg-white p-4 shadow-stone">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-maroon-700 px-2 py-0.5 text-xs font-bold text-gold-200">{adm.zoneId}</span>
                      <span className="text-sm font-bold text-maroon-900">Recommended: {adm.recommendedAction}</span>
                      <span className="rounded border border-stonebg-300 bg-ivory-50 px-2 py-0.5 text-[11px] font-semibold">
                        Status: {adm.operatorDecision}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-700">{adm.reason}</p>
                    {adm.operatorNote && (
                      <p className="mt-1 text-xs text-emerald-900">
                        <strong>Operator Note:</strong> {adm.operatorNote}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-ink-500 tabular-nums">
                    {new Date(adm.recommendedAt).toLocaleTimeString()}
                  </span>
                </div>

                {adm.operatorDecision === 'PENDING' && canOperate && (
                  <div className="mt-3 pt-3 border-t border-stonebg-200 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Enter operator rationale note..."
                      value={decisionNotes[adm.id] ?? ''}
                      onChange={(e) => setDecisionNotes((prev) => ({ ...prev, [adm.id]: e.target.value }))}
                      className="flex-1 min-w-[200px] rounded border border-stonebg-300 px-2.5 py-1.5 text-xs"
                    />
                    {(['APPROVED', 'OVERRIDDEN', 'DEFERRED'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() =>
                          void runAction(async () => {
                            await api.decideAdmission(
                              adm.id,
                              choice,
                              decisionNotes[adm.id]?.trim() || `Operator ${choice.toLowerCase()} recommendation`,
                              session.accessToken
                            );
                          }, `Logged ${choice} decision for ${adm.zoneId}.`)
                        }
                        className={`rounded px-3 py-1.5 text-xs font-bold text-white ${
                          choice === 'APPROVED'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : choice === 'OVERRIDDEN'
                            ? 'bg-amber-700 hover:bg-amber-800'
                            : 'bg-zinc-700 hover:bg-zinc-800'
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: INCIDENTS & ALERTS */}
      {activeTab === 'incidents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateIncident} className="lg:col-span-4 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-3 h-fit">
            <h2 className="text-base font-bold text-maroon-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-maroon-700" aria-hidden="true" />
              <span>Report / Simulate Incident</span>
            </h2>
            <div>
              <label htmlFor="inc-zone" className="block text-xs font-semibold">Affected Zone</label>
              <select id="inc-zone" value={incZone} onChange={(e) => setIncZone(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm">
                <option value="Z1">Z1 — Outer Queue</option>
                <option value="Z2">Z2 — Intermediate Queue</option>
                <option value="Z3">Z3 — Inner Queue</option>
                <option value="Z4">Z4 — Sanctum Approach</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-cat" className="block text-xs font-semibold">Category</label>
              <select id="inc-cat" value={incCategory} onChange={(e) => setIncCategory(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm">
                <option value="CROWD_SURGE">CROWD_SURGE</option>
                <option value="QUEUE_STOPPAGE">QUEUE_STOPPAGE</option>
                <option value="OBSTRUCTION">OBSTRUCTION</option>
                <option value="SENSOR_FAILURE">SENSOR_FAILURE</option>
                <option value="NETWORK_FAILURE">NETWORK_FAILURE</option>
                <option value="PERSON_FALL">PERSON_FALL</option>
                <option value="EMERGENCY">EMERGENCY</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-sev" className="block text-xs font-semibold">Severity</label>
              <select id="inc-sev" value={incSeverity} onChange={(e) => setIncSeverity(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm">
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-title" className="block text-xs font-semibold">Title</label>
              <input id="inc-title" required minLength={4} value={incTitle} onChange={(e) => setIncTitle(e.target.value)} placeholder="Short incident title" className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="inc-desc" className="block text-xs font-semibold">Description</label>
              <textarea id="inc-desc" required minLength={4} rows={3} value={incDesc} onChange={(e) => setIncDesc(e.target.value)} placeholder="Describe field observation..." className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm" />
            </div>
            <button
              type="submit"
              disabled={!canOperate}
              className="w-full rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-maroon-800"
            >
              {canOperate ? 'Log Incident' : 'Operator Role Required'}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {incidents.map((inc) => (
              <article key={inc.id} className="rounded-lg border border-stonebg-300 bg-white p-4 shadow-stone">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-maroon-800">{inc.incidentCode}</span>
                      <span className="rounded bg-stonebg-200 px-2 py-0.5 text-[11px] font-bold">{inc.zoneId}</span>
                      <span className="rounded bg-maroon-50 border border-maroon-200 px-2 py-0.5 text-[11px] font-bold text-maroon-900">
                        {inc.category} • {inc.severity}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          inc.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-900'
                            : inc.status === 'ACKNOWLEDGED'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {inc.status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-ink-900">{inc.title}</h3>
                    <p className="mt-1 text-xs text-ink-700">{inc.description}</p>
                  </div>
                  <span className="text-[11px] text-ink-500 tabular-nums">
                    {new Date(inc.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                {inc.status !== 'RESOLVED' && canOperate && (
                  <div className="mt-3 pt-3 border-t border-stonebg-200 flex gap-2">
                    {inc.status === 'OPEN' && (
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(async () => {
                            await api.acknowledgeIncident(inc.id, 'Acknowledged by control room', session.accessToken);
                          }, `Acknowledged ${inc.incidentCode}.`)
                        }
                        className="rounded bg-amber-700 px-3 py-1 text-xs font-bold text-white hover:bg-amber-800"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(async () => {
                          await api.resolveIncident(inc.id, 'Resolved and verified clear', session.accessToken);
                        }, `Resolved ${inc.incidentCode}.`)
                      }
                      className="rounded bg-emerald-700 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-800 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Resolve</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: ANALYTICS & AUDIT LOG */}
      {activeTab === 'analytics' && (
        <AdminAnalyticsPanel zones={zones} history={history} auditLogs={auditLogs} />
      )}

      {activeTab === 'schedule' && (
        <AdminSchedulePanel token={session.accessToken} canConfigureSchedule={canConfigureSchedule} />
      )}

      {activeTab === 'staff' && (
        <AdminStaffPanel token={session.accessToken} canManageStaff={canManageStaff} />
      )}
    </div>
  );
}
