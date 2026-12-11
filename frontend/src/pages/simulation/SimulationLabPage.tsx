import { useEffect, useState, type FormEvent } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FlaskConical,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import type { SimulationPreset, SimulationResult } from '../../types/platform';

const SCENARIO_FRIENDLY: Record<string, { title: string; tag: string }> = {
  normal_weekday: { title: 'Normal Weekday', tag: 'Steady Flow' },
  weekend_crowd: { title: 'Weekend Rush', tag: 'Moderate Crowd' },
  pournami_crowd: { title: 'Pournami Full Moon', tag: 'Heavy Girivalam' },
  sudden_surge: { title: 'Sudden Crowd Wave', tag: 'Bus / Arrival Spike' },
  sanctum_stoppage: { title: 'Unexpected Queue Stop', tag: 'Bottleneck Drill' },
  planned_ritual_pause: { title: 'Scheduled Pooja Break', tag: 'Ritual Pause' },
  reverse_movement: { title: 'Two-Way Corridor Friction', tag: 'Reverse Flow' },
  sensor_failure: { title: 'Counter Sensor Offline', tag: 'Manual Fallback' },
  network_outage: { title: 'Network Disconnection', tag: 'Offline Resilience' },
  emergency_incident: { title: 'Medical / Safety Alert', tag: 'Emergency Hold' },
};

function safetyBand(pct: number): { label: string; colorClass: string; textClass: string } {
  if (pct >= 90) {
    return {
      label: 'Overcrowded Risk',
      colorClass: 'bg-red-100 text-red-900 border-red-300',
      textClass: 'text-red-800',
    };
  }
  if (pct >= 75) {
    return {
      label: 'Caution Zone',
      colorClass: 'bg-amber-100 text-amber-900 border-amber-300',
      textClass: 'text-amber-800',
    };
  }
  return {
    label: 'Safe & Comfortable',
    colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    textClass: 'text-emerald-800',
  };
}

export function SimulationLabPage() {
  const [presets, setPresets] = useState<SimulationPreset[]>([]);
  const [scenario, setScenario] = useState('pournami_crowd');
  const [mode, setMode] = useState<'COMPARISON' | 'SINGLE'>('COMPARISON');
  const [durationMinutes, setDurationMinutes] = useState(40);
  const [incomingPerMin, setIncomingPerMin] = useState(52);
  const [outgoingPerMin, setOutgoingPerMin] = useState(25);
  const [stoppageDurationMin, setStoppageDurationMin] = useState(0);
  const [movementSpeedMps, setMovementSpeedMps] = useState(0.48);
  const [z4Cap, setZ4Cap] = useState(140);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api.getSimulationPresets().then(setPresets).catch(() => {});
    void executeRun('pournami_crowd', 'COMPARISON', 40, 52, 25, 0, 0.48, 140);
  }, []);

  const executeRun = async (
    sc: string,
    m: 'COMPARISON' | 'SINGLE',
    dur: number,
    inc: number,
    out: number,
    stop: number,
    spd: number,
    cap4: number
  ) => {
    setRunning(true);
    setError(null);
    try {
      const res = await api.runSimulation({
        scenario: sc,
        mode: m,
        durationMinutes: dur,
        incomingPerMin: inc,
        outgoingPerMin: out,
        stoppageDurationMin: stop,
        movementSpeedMps: spd,
        zoneCapacities: { Z1: 600, Z2: 420, Z3: 260, Z4: cap4 },
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Scenario service is currently unavailable');
    } finally {
      setRunning(false);
    }
  };

  const handleSelectScenario = (p: SimulationPreset) => {
    setScenario(p.id);
    setIncomingPerMin(p.defaultIncomingPerMin);
    setOutgoingPerMin(p.defaultOutgoingPerMin);
    setStoppageDurationMin(p.defaultStoppageDurationMin);
    setMovementSpeedMps(p.defaultMovementSpeedMps);
    void executeRun(
      p.id,
      mode,
      durationMinutes,
      p.defaultIncomingPerMin,
      p.defaultOutgoingPerMin,
      p.defaultStoppageDurationMin,
      p.defaultMovementSpeedMps,
      z4Cap
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executeRun(
      scenario,
      mode,
      durationMinutes,
      incomingPerMin,
      outgoingPerMin,
      stoppageDurationMin,
      movementSpeedMps,
      z4Cap
    );
  };

  const chartData =
    result?.arunaFlow.series.map((pt, idx) => ({
      minute: `${pt.minute}m`,
      arunaInnerPct: pt.z4Pct,
      baselineInnerPct: result.baseline?.series[idx]?.z4Pct ?? null,
    })) ?? [];

  const activePreset = presets.find((p) => p.id === scenario);
  const arunaBand = result ? safetyBand(result.arunaFlow.summary.peakInnerOccupancyPct) : null;
  const baseBand = result?.baseline ? safetyBand(result.baseline.summary.peakInnerOccupancyPct) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Executive Header */}
      <header className="rounded-xl bg-white border border-stonebg-300 p-6 sm:p-8 shadow-stone">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-maroon-50 border border-maroon-200 px-3 py-1 text-xs font-semibold text-maroon-800">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Interactive Crowd Scenario Planner • Demonstration Only</span>
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-maroon-900">
              See How Guided Entry Protects Sanctum Safety
            </h1>
            <p className="mt-2 text-sm sm:text-base text-ink-600 max-w-3xl">
              Choose any temple crowd situation below to compare a <strong>Standard Uncontrolled Queue</strong> against <strong>ARUNA FLOW Guided Entry</strong> using the exact same devotee arrival numbers.
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Visual Scenario Selector Grid */}
      <section aria-label="Choose a temple scenario" className="rounded-xl border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-maroon-900">
            1. Choose a Crowd Situation to Test
          </h2>
          <span className="text-xs text-ink-600">
            Click any card to run an instant side-by-side comparison
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {presets.map((p) => {
            const meta = SCENARIO_FRIENDLY[p.id] ?? { title: p.label, tag: 'Scenario' };
            const selected = scenario === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectScenario(p)}
                className={`text-left rounded-lg border p-3.5 transition-all ${
                  selected
                    ? 'border-maroon-700 bg-maroon-700 text-white shadow-stone'
                    : 'border-stonebg-300 bg-ivory-50 text-ink-900 hover:bg-stonebg-200'
                }`}
              >
                <div className={`text-[10px] font-bold uppercase tracking-wider ${selected ? 'text-gold-200' : 'text-maroon-700'}`}>
                  {meta.tag}
                </div>
                <div className="mt-1 text-sm font-bold leading-snug">{meta.title}</div>
              </button>
            );
          })}
        </div>

        {activePreset && (
          <p className="mt-4 text-xs sm:text-sm text-ink-700 bg-ivory-50 border border-stonebg-200 rounded-lg px-4 py-2.5">
            <strong>Selected Situation:</strong> {activePreset.description}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Plain-English Parameter Controls */}
        <form onSubmit={handleSubmit} className="lg:col-span-4 rounded-xl border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone space-y-5 h-fit">
          <h2 className="text-base font-bold text-maroon-900 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-maroon-700" aria-hidden="true" />
            <span>2. Adjust Crowd Conditions</span>
          </h2>

          {/* Hidden accessible select kept for keyboard/screen-reader & preset parity */}
          <div>
            <label htmlFor="sim-scenario" className="block text-xs font-semibold text-ink-700">
              Active Scenario
            </label>
            <select
              id="sim-scenario"
              value={scenario}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) handleSelectScenario(found);
              }}
              className="mt-1 w-full rounded-lg border border-stonebg-300 bg-ivory-50 px-3 py-2 text-sm font-medium"
            >
              {(presets.length > 0
                ? presets
                : [
                    { id: 'normal_weekday', label: 'Normal Weekday' },
                    { id: 'weekend_crowd', label: 'Weekend Crowd' },
                    { id: 'pournami_crowd', label: 'Pournami Crowd' },
                    { id: 'sudden_surge', label: 'Sudden Crowd Surge' },
                    { id: 'sanctum_stoppage', label: 'Sanctum Queue Stoppage' },
                    { id: 'planned_ritual_pause', label: 'Planned Ritual Pause' },
                    { id: 'reverse_movement', label: 'Reverse Movement' },
                    { id: 'sensor_failure', label: 'Sensor Failure' },
                    { id: 'network_outage', label: 'Network Outage' },
                    { id: 'emergency_incident', label: 'Emergency Incident' },
                  ]
              ).map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-ink-900 mb-1">
                <label htmlFor="sim-in">Devotees arriving per minute</label>
                <span className="tabular-nums font-bold text-maroon-800">{incomingPerMin} / min</span>
              </div>
              <input id="sim-in" type="range" min={5} max={90} value={incomingPerMin} onChange={(e) => setIncomingPerMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-ink-900 mb-1">
                <label htmlFor="sim-out">Devotees completing darshan / min</label>
                <span className="tabular-nums font-bold text-maroon-800">{outgoingPerMin} / min</span>
              </div>
              <input id="sim-out" type="range" min={5} max={60} value={outgoingPerMin} onChange={(e) => setOutgoingPerMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-ink-900 mb-1">
                <label htmlFor="sim-stop">Ritual or stoppage pause length</label>
                <span className="tabular-nums font-bold text-maroon-800">{stoppageDurationMin} mins</span>
              </div>
              <input id="sim-stop" type="range" min={0} max={25} value={stoppageDurationMin} onChange={(e) => setStoppageDurationMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full flex items-center justify-between rounded-lg border border-stonebg-300 bg-ivory-50 px-3 py-2 text-xs font-semibold text-ink-700 hover:bg-stonebg-200"
            >
              <span>Assumed Corridor Capacity &amp; Speed</span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3 rounded-lg border border-stonebg-200 bg-ivory-50 p-3 text-xs">
                <div>
                  <span className="block font-semibold mb-1">View Mode</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['COMPARISON', 'SINGLE'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`rounded border py-1.5 text-xs font-bold ${
                          mode === m
                            ? 'bg-maroon-700 text-white border-maroon-700'
                            : 'bg-white text-ink-900 border-stonebg-300'
                        }`}
                      >
                        {m === 'COMPARISON' ? 'Side-by-Side' : 'Guided Only'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold">
                    <label htmlFor="sim-cap4">Inner Sanctum Demo Capacity</label>
                    <span className="tabular-nums">{z4Cap} people</span>
                  </div>
                  <input id="sim-cap4" type="range" min={60} max={300} step={10} value={z4Cap} onChange={(e) => setZ4Cap(Number(e.target.value))} className="w-full accent-maroon-700" />
                </div>

                <div>
                  <div className="flex justify-between font-semibold">
                    <label htmlFor="sim-spd">Walking Speed</label>
                    <span className="tabular-nums">{movementSpeedMps.toFixed(2)} m/s</span>
                  </div>
                  <input id="sim-spd" type="range" min={0.05} max={1.2} step={0.05} value={movementSpeedMps} onChange={(e) => setMovementSpeedMps(Number(e.target.value))} className="w-full accent-maroon-700" />
                </div>

                <div>
                  <div className="flex justify-between font-semibold">
                    <label htmlFor="sim-dur">Test Duration</label>
                    <span className="tabular-nums">{durationMinutes} mins</span>
                  </div>
                  <input id="sim-dur" type="range" min={15} max={60} step={5} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="w-full accent-maroon-700" />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-maroon-700 px-4 py-3 text-sm font-bold text-white hover:bg-maroon-800 disabled:opacity-50 shadow-stone"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{running ? 'Running Comparison...' : 'Run Simulation Experiment'}</span>
          </button>
        </form>

        {/* Right: Clear Executive Outcomes */}
        <div className="lg:col-span-8 space-y-6">
          {result && (
            <>
              {/* Plain-English Takeaway Card */}
              <div className="rounded-xl border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-maroon-900 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                    <span>Key Takeaway for Temple Authorities ({result.scenario.label})</span>
                  </h2>
                  <span className="rounded bg-stonebg-200 px-2.5 py-0.5 text-[11px] font-bold text-ink-700">
                    SIMULATED EXPERIMENT
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-700 leading-relaxed">
                    {result.baseline ? (
                      <>
                        Under identical arrival numbers (<strong>{result.parameters.incomingPerMin} devotees/min</strong>), leaving queues uncontrolled drove inner sanctum crowding to{' '}
                        <strong className={baseBand?.textClass ?? 'text-red-800'}>
                          {result.baseline.summary.peakInnerOccupancyPct}%
                        </strong>{' '}
                        ({baseBand?.label}), whereas <strong>ARUNA FLOW guided entry</strong> kept peak inner crowding at{' '}
                        <strong className={arunaBand?.textClass ?? 'text-emerald-800'}>
                          {result.arunaFlow.summary.peakInnerOccupancyPct}%
                        </strong>{' '}
                        ({arunaBand?.label}) by pacing arrivals in outer shaded holding areas.
                      </>
                    ) : (
                    <>
                      Under ARUNA FLOW guided entry, peak inner sanctum occupancy remained at{' '}
                      <strong>{result.arunaFlow.summary.peakInnerOccupancyPct}%</strong> ({arunaBand?.label}).
                    </>
                  )}
                </p>
              </div>

              {/* 4 Clean Executive Comparison Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-stonebg-300 bg-white p-5 shadow-stone">
                  <div className="flex items-center justify-between text-xs font-semibold text-ink-600">
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                      <span>Peak Inner Sanctum Crowding</span>
                    </span>
                    {arunaBand && (
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${arunaBand.colorClass}`}>
                        {arunaBand.label}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-4">
                    {result.baseline && (
                      <div>
                        <div className="text-[11px] text-ink-600">Uncontrolled</div>
                        <div className="text-xl font-bold text-red-800 tabular-nums">
                          {result.baseline.summary.peakInnerOccupancyPct}%
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-[11px] text-ink-600">With ARUNA FLOW</div>
                      <div className={`text-2xl font-bold tabular-nums ${arunaBand?.textClass ?? 'text-emerald-800'}`}>
                        {result.arunaFlow.summary.peakInnerOccupancyPct}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-stonebg-300 bg-white p-5 shadow-stone">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-600">
                    <Clock className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                    <span>Average Waiting Time</span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-4">
                    {result.baseline && (
                      <div>
                        <div className="text-[11px] text-ink-600">Uncontrolled</div>
                        <div className="text-xl font-bold text-ink-700 tabular-nums">
                          {result.baseline.summary.avgEstimatedWaitMinutes} min
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-[11px] text-ink-600">With ARUNA FLOW</div>
                      <div className="text-2xl font-bold text-maroon-900 tabular-nums">
                        {result.arunaFlow.summary.avgEstimatedWaitMinutes} min
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-stonebg-300 bg-white p-5 shadow-stone">
                  <div className="text-xs font-semibold text-ink-600">
                    Queue Standstill / Overcrowding Duration
                  </div>
                  <div className="mt-3 flex items-baseline gap-4">
                    {result.baseline && (
                      <div>
                        <div className="text-[11px] text-ink-600">Uncontrolled</div>
                        <div className="text-xl font-bold text-red-800 tabular-nums">
                          {result.baseline.summary.stoppageOrCongestionMinutes} min
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-[11px] text-ink-600">With ARUNA FLOW</div>
                      <div className="text-2xl font-bold text-emerald-800 tabular-nums">
                        {result.arunaFlow.summary.stoppageOrCongestionMinutes} min
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-stonebg-300 bg-white p-5 shadow-stone">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-600">
                    <Users className="h-4 w-4 text-maroon-700" aria-hidden="true" />
                    <span>Devotees Completing Darshan Safely</span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-4">
                    {result.baseline && (
                      <div>
                        <div className="text-[11px] text-ink-600">Uncontrolled</div>
                        <div className="text-xl font-bold text-ink-700 tabular-nums">
                          {result.baseline.summary.safeThroughputDevotees}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-[11px] text-ink-600">With ARUNA FLOW</div>
                      <div className="text-2xl font-bold text-maroon-900 tabular-nums">
                        {result.arunaFlow.summary.safeThroughputDevotees}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Chart with Safety Threshold Line */}
              <div className="rounded-xl border border-stonebg-300 bg-white p-5 sm:p-6 shadow-stone">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-maroon-900">
                      Inner Sanctum Crowd Level Over Time (% of Safe Capacity)
                    </h3>
                    <p className="text-xs text-ink-600">
                      Keeping occupancy below the 90% red safety limit prevents bottleneck crush.
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                      <XAxis dataKey="minute" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 125]} tick={{ fontSize: 11 }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <ReferenceLine y={90} stroke="#DC2626" strokeDasharray="4 4" label={{ value: '90% Safety Limit', position: 'insideTopLeft', fill: '#991B1B', fontSize: 10 }} />
                      {result.baseline && (
                        <Line
                          type="monotone"
                          dataKey="baselineInnerPct"
                          name="Without Coordination (Standard Queue)"
                          stroke="#991B1B"
                          strokeWidth={2}
                          dot={false}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="arunaInnerPct"
                        name="With ARUNA FLOW (Guided Entry)"
                        stroke="#166534"
                        strokeWidth={2.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
