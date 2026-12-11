import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { api } from '../../services/api';
import type { AuditLogEntry, TelemetryPoint, ZoneLiveStatus } from '../../types/platform';

export function AdminAnalyticsPanel({
  zones,
  history,
  auditLogs,
}: {
  zones: ZoneLiveStatus[];
  history: TelemetryPoint[];
  auditLogs: AuditLogEntry[];
}) {
  const occupancySeries = useMemo(() => {
    const grouped: Record<string, { time: string; Z1?: number; Z2?: number; Z3?: number; Z4?: number }> = {};
    for (const pt of history) {
      const timeLabel = new Date(pt.recordedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      if (!grouped[timeLabel]) {
        grouped[timeLabel] = { time: timeLabel };
      }
      grouped[timeLabel][pt.zoneId as 'Z1' | 'Z2' | 'Z3' | 'Z4'] = pt.occupancy;
    }
    return Object.values(grouped).slice(-12);
  }, [history]);

  const entryExitData = useMemo(
    () =>
      zones.map((z) => ({
        zone: z.id,
        Entries: z.entryCount,
        Exits: z.exitCount,
        WaitMin: z.estimatedWaitMinutes,
      })),
    [zones]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-maroon-900">
            Simulated Queue Analytics &amp; Audit Trail
          </h2>
          <p className="text-xs text-ink-600">
            All metrics and charts reflect local simulated telemetry data only.
          </p>
        </div>
        <a
          href={api.csvExportUrl}
          download="aruna-flow-simulated-telemetry.csv"
          className="inline-flex items-center gap-2 rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white hover:bg-maroon-800 transition-colors"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export Simulated CSV</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-maroon-900">Occupancy Over Time (SIMULATED)</h3>
            <span className="rounded bg-stonebg-200 px-2 py-0.5 text-[10px] font-bold text-ink-700">DEMO</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Z1" stroke="#5A1F25" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Z2" stroke="#B38B45" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Z3" stroke="#1E40AF" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Z4" stroke="#166534" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-maroon-900">Entries vs. Exits &amp; Est. Wait (SIMULATED)</h3>
            <span className="rounded bg-stonebg-200 px-2 py-0.5 text-[10px] font-bold text-ink-700">DEMO</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={entryExitData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                <XAxis dataKey="zone" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Entries" fill="#5A1F25" />
                <Bar dataKey="Exits" fill="#B38B45" />
                <Bar dataKey="WaitMin" fill="#1E40AF" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
        <h3 className="text-sm font-bold text-maroon-900 mb-3">
          Immutable Operator &amp; Security Audit Log
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
                <th className="p-2.5 font-bold">Time (Local)</th>
                <th className="p-2.5 font-bold">Actor (Role)</th>
                <th className="p-2.5 font-bold">Action</th>
                <th className="p-2.5 font-bold">Target</th>
                <th className="p-2.5 font-bold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stonebg-200 text-ink-700">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-2.5 whitespace-nowrap tabular-nums">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </td>
                  <td className="p-2.5 font-semibold text-ink-900">
                    {log.actorId} <span className="text-ink-500">({log.actorRole})</span>
                  </td>
                  <td className="p-2.5 font-mono text-[11px]">{log.actionType}</td>
                  <td className="p-2.5">{log.targetId}</td>
                  <td className="p-2.5">{log.summary}</td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-ink-500">
                    No audit entries loaded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
