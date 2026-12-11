import { useEffect, useState, type FormEvent } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FlaskConical, Play, SlidersHorizontal } from 'lucide-react';
import { api, ApiError } from '../../services/api';
import type { SimulationPreset, SimulationResult } from '../../types/platform';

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

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .getSimulationPresets()
      .then((list) => {
        setPresets(list);
      })
      .catch(() => {});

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
      setError(err instanceof ApiError ? err.message : 'Simulation service unreachable');
    } finally {
      setRunning(false);
    }
  };

  const handlePresetChange = (id: string) => {
    setScenario(id);
    const found = presets.find((p) => p.id === id);
    if (found) {
      setIncomingPerMin(found.defaultIncomingPerMin);
      setOutgoingPerMin(found.defaultOutgoingPerMin);
      setStoppageDurationMin(found.defaultStoppageDurationMin);
      setMovementSpeedMps(found.defaultMovementSpeedMps);
    }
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

  const comparisonChartData =
    result?.arunaFlow.series.map((pt, idx) => ({
      minute: `M${pt.minute}`,
      arunaInnerPct: pt.z4Pct,
      baselineInnerPct: result.baseline?.series[idx]?.z4Pct ?? null,
      arunaTotalQueue: pt.totalQueue,
      baselineTotalQueue: result.baseline?.series[idx]?.totalQueue ?? null,
    })) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <header className="rounded-lg bg-maroon-900 text-ivory-50 p-6 border-b-4 border-gold-500">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-maroon-950 border border-gold-500/40 px-2.5 py-0.5 text-xs font-bold text-gold-200">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SIMULATED EXPERIMENT LAB (NOT ACTUAL TEMPLE METRICS)</span>
          </span>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
          Interactive Crowd Simulation &amp; Baseline Comparison Lab
        </h1>
        <p className="mt-1 text-sm text-ivory-100/90 max-w-3xl">
          Test 10 operational scenarios across four connected zones (`Z1`–`Z4`). Comparison Mode feeds identical arrival schedules and zone capacities into unthrottled <strong>BASELINE</strong> admission and adaptive <strong>ARUNA FLOW</strong> admission.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scenario & Manual Parameter Controls */}
        <form onSubmit={handleSubmit} className="lg:col-span-4 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-4 h-fit">
          <h2 className="text-base font-bold text-maroon-900 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-maroon-700" aria-hidden="true" />
            <span>Scenario &amp; Parameters</span>
          </h2>

          <div>
            <label htmlFor="sim-scenario" className="block text-xs font-semibold">Scenario Preset (10 Scenarios)</label>
            <select
              id="sim-scenario"
              value={scenario}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-2 text-sm"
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

          <div>
            <span className="block text-xs font-semibold mb-1">Experiment Mode</span>
            <div className="grid grid-cols-2 gap-2">
              {(['COMPARISON', 'SINGLE'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded border py-2 text-xs font-bold ${
                    mode === m
                      ? 'bg-maroon-700 text-white border-maroon-700'
                      : 'bg-ivory-50 text-ink-900 border-stonebg-300'
                  }`}
                >
                  {m === 'COMPARISON' ? 'Baseline vs ARUNA' : 'ARUNA Only'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-in">Incoming People / min</label>
                <span className="tabular-nums">{incomingPerMin}</span>
              </div>
              <input id="sim-in" type="range" min={5} max={90} value={incomingPerMin} onChange={(e) => setIncomingPerMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-out">Sanctum Outgoing / min</label>
                <span className="tabular-nums">{outgoingPerMin}</span>
              </div>
              <input id="sim-out" type="range" min={5} max={60} value={outgoingPerMin} onChange={(e) => setOutgoingPerMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-cap4">Z4 Sanctum Demo Capacity</label>
                <span className="tabular-nums">{z4Cap}</span>
              </div>
              <input id="sim-cap4" type="range" min={60} max={300} step={10} value={z4Cap} onChange={(e) => setZ4Cap(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-stop">Stoppage / Outage Duration (min)</label>
                <span className="tabular-nums">{stoppageDurationMin}m</span>
              </div>
              <input id="sim-stop" type="range" min={0} max={25} value={stoppageDurationMin} onChange={(e) => setStoppageDurationMin(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-spd">Movement Speed (m/s)</label>
                <span className="tabular-nums">{movementSpeedMps.toFixed(2)}</span>
              </div>
              <input id="sim-spd" type="range" min={0.05} max={1.2} step={0.05} value={movementSpeedMps} onChange={(e) => setMovementSpeedMps(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>

            <div>
              <div className="flex justify-between font-semibold">
                <label htmlFor="sim-dur">Simulation Horizon (min)</label>
                <span className="tabular-nums">{durationMinutes}m</span>
              </div>
              <input id="sim-dur" type="range" min={15} max={60} step={5} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="w-full accent-maroon-700" />
            </div>
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-maroon-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-maroon-800 disabled:opacity-50"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{running ? 'Running Simulation...' : 'Run Simulation Experiment'}</span>
          </button>
        </form>

        {/* Simulation Results & Baseline Comparison */}
        <div className="lg:col-span-8 space-y-6">
          {result && (
            <>
              <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
                SIMULATED EXPERIMENT ({result.scenario.label}): {result.disclaimer}
              </div>

              {/* Comparison Metrics Table */}
              <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone overflow-x-auto">
                <h2 className="text-base font-bold text-maroon-900 mb-3">
                  Experiment Summary ({mode === 'COMPARISON' ? 'Identical Arrival Curve Comparison' : 'ARUNA FLOW Run'})
                </h2>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
                      <th className="p-2.5 font-bold">Simulated Metric</th>
                      {result.baseline && <th className="p-2.5 font-bold">BASELINE (Unthrottled)</th>}
                      <th className="p-2.5 font-bold">ARUNA FLOW (Adaptive)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stonebg-200 text-ink-800">
                    <tr>
                      <td className="p-2.5 font-semibold">Peak Inner Corridor Occupancy (Z3/Z4)</td>
                      {result.baseline && (
                        <td className="p-2.5 tabular-nums font-bold text-red-800">
                          {result.baseline.summary.peakInnerOccupancyPct}%
                        </td>
                      )}
                      <td className="p-2.5 tabular-nums font-bold text-emerald-800">
                        {result.arunaFlow.summary.peakInnerOccupancyPct}%
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold">Congestion / Stoppage Minutes</td>
                      {result.baseline && (
                        <td className="p-2.5 tabular-nums">
                          {result.baseline.summary.stoppageOrCongestionMinutes} min
                        </td>
                      )}
                      <td className="p-2.5 tabular-nums">
                        {result.arunaFlow.summary.stoppageOrCongestionMinutes} min
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold">Safe Sanctum Throughput (Devotees)</td>
                      {result.baseline && (
                        <td className="p-2.5 tabular-nums">
                          {result.baseline.summary.safeThroughputDevotees}
                        </td>
                      )}
                      <td className="p-2.5 tabular-nums font-bold text-maroon-900">
                        {result.arunaFlow.summary.safeThroughputDevotees}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold">Average Estimated Wait</td>
                      {result.baseline && (
                        <td className="p-2.5 tabular-nums">
                          {result.baseline.summary.avgEstimatedWaitMinutes} min
                        </td>
                      )}
                      <td className="p-2.5 tabular-nums">
                        {result.arunaFlow.summary.avgEstimatedWaitMinutes} min
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold">Peak Total Queue (Z1–Z4)</td>
                      {result.baseline && (
                        <td className="p-2.5 tabular-nums">{result.baseline.summary.peakTotalQueue}</td>
                      )}
                      <td className="p-2.5 tabular-nums">{result.arunaFlow.summary.peakTotalQueue}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Charts */}
              <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
                <h3 className="text-sm font-bold text-maroon-900 mb-3">
                  Z4 Sanctum Approach Occupancy % Over Simulation Horizon (SIMULATED)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={comparisonChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                      <XAxis dataKey="minute" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 125]} tick={{ fontSize: 11 }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      {result.baseline && (
                        <Line
                          type="monotone"
                          dataKey="baselineInnerPct"
                          name="BASELINE Z4 %"
                          stroke="#991B1B"
                          strokeWidth={2}
                          dot={false}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="arunaInnerPct"
                        name="ARUNA FLOW Z4 %"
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
