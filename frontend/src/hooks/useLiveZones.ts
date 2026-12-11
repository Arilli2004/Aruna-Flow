import { useCallback, useEffect, useState } from 'react';
import { api, WS_BASE_URL } from '../services/api';
import type {
  AdmissionDecision,
  AnalyticsSummary,
  IncidentItem,
  SystemHealth,
  TelemetryPoint,
  ZoneLiveStatus,
} from '../types/platform';

export function useLiveOperationsData() {
  const [zones, setZones] = useState<ZoneLiveStatus[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [admissions, setAdmissions] = useState<AdmissionDecision[]>([]);
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [wsState, setWsState] = useState<'connected' | 'connecting' | 'fallback'>('connecting');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [zData, sumData, admData, incData, histData, healthData] = await Promise.all([
        api.getZones(),
        api.getAnalyticsSummary(),
        api.getAdmissions(),
        api.getIncidents(),
        api.getTelemetryHistory(15),
        api.getSystemHealth(),
      ]);
      setZones(zData);
      setSummary(sumData);
      setAdmissions(admData);
      setIncidents(incData);
      setHistory(histData);
      setHealth(healthData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach ARUNA FLOW backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
    let ws: WebSocket | null = null;
    let closed = false;

    try {
      ws = new WebSocket(`${WS_BASE_URL}/ws/live`);
      ws.onopen = () => {
        if (!closed) setWsState('connected');
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          if ((msg.type === 'TELEMETRY_SNAPSHOT' || msg.type === 'TELEMETRY_UPDATE') && Array.isArray(msg.zones)) {
            setZones(msg.zones as ZoneLiveStatus[]);
            void refreshAll();
          }
        } catch {
          // ignore malformed frames
        }
      };
      ws.onerror = () => {
        if (!closed) setWsState('fallback');
      };
      ws.onclose = () => {
        if (!closed) setWsState('fallback');
      };
    } catch {
      setWsState('fallback');
    }

    const pollTimer = window.setInterval(() => {
      void refreshAll();
    }, 6000);

    return () => {
      closed = true;
      window.clearInterval(pollTimer);
      ws?.close();
    };
  }, [refreshAll]);

  return {
    zones,
    summary,
    admissions,
    incidents,
    history,
    health,
    wsState,
    loading,
    error,
    refreshAll,
  };
}
