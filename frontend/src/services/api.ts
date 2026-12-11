import type {
  AdmissionDecision,
  AnalyticsSummary,
  AuditLogEntry,
  AuthSession,
  DevoteeToken,
  IncidentItem,
  SimulationPreset,
  SimulationResult,
  SystemHealth,
  TelemetryPoint,
  ZoneLiveStatus,
} from '../types/platform';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://127.0.0.1:8000';

export const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL?.replace(/\/$/, '') || 'ws://127.0.0.1:8000';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let code = 'API_ERROR';
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      const detail = errBody?.detail ?? errBody?.error;
      if (detail && typeof detail === 'object') {
        code = String(detail.code ?? code);
        message = String(detail.message ?? message);
      } else if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      }
    } catch {
      // keep fallback message
    }
    throw new ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    request<AuthSession>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  enterDemoReviewer: () =>
    request<AuthSession>('/api/v1/auth/demo-reviewer', { method: 'POST' }),

  // Zones & Telemetry
  getZones: async () => (await request<{ data: ZoneLiveStatus[] }>('/api/v1/zones')).data,

  updateZoneConfig: async (
    zoneId: string,
    payload: {
      demoCapacity: number;
      warningThresholdPct: number;
      criticalThresholdPct: number;
      baseServiceRatePerMin: number;
    },
    token: string
  ) =>
    (
      await request<{ data: ZoneLiveStatus[] }>(
        `/api/v1/zones/${zoneId}/config`,
        { method: 'PATCH', body: JSON.stringify(payload) },
        token
      )
    ).data,

  toggleRitualPause: async (zoneId: string, plannedRitualPause: boolean, note: string, token: string) =>
    (
      await request<{ data: ZoneLiveStatus[] }>(
        `/api/v1/zones/${zoneId}/ritual-pause`,
        { method: 'POST', body: JSON.stringify({ plannedRitualPause, note }) },
        token
      )
    ).data,

  submitManualReading: async (
    zoneId: string,
    payload: { occupancy: number; entryCount: number; exitCount: number; movementSpeedMps: number; note: string },
    token: string
  ) =>
    (
      await request<{ data: ZoneLiveStatus[] }>(
        `/api/v1/zones/${zoneId}/manual-reading`,
        { method: 'POST', body: JSON.stringify(payload) },
        token
      )
    ).data,

  getTelemetryHistory: async (limitPerZone = 20) =>
    (await request<{ data: TelemetryPoint[] }>(`/api/v1/telemetry/history?limit_per_zone=${limitPerZone}`)).data,

  getSystemHealth: async () => (await request<{ data: SystemHealth }>('/api/v1/telemetry/health')).data,

  updateSystemHealth: async (
    payload: { networkOk: boolean; sensorFeedOk: boolean; manualFallbackActive: boolean; details: string },
    token: string
  ) =>
    (
      await request<{ data: { status: string; manualFallbackActive: boolean; zones: ZoneLiveStatus[] } }>(
        '/api/v1/telemetry/health',
        { method: 'PATCH', body: JSON.stringify(payload) },
        token
      )
    ).data,

  triggerTick: async (token: string) =>
    (await request<{ data: ZoneLiveStatus[] }>('/api/v1/telemetry/tick', { method: 'POST' }, token)).data,

  // Admission Decisions
  getAdmissions: async () => (await request<{ data: AdmissionDecision[] }>('/api/v1/admission')).data,

  decideAdmission: async (
    decisionId: string,
    decision: 'APPROVED' | 'OVERRIDDEN' | 'DEFERRED',
    operatorNote: string,
    token: string
  ) =>
    (
      await request<{ data: AdmissionDecision }>(
        `/api/v1/admission/${decisionId}/decide`,
        { method: 'POST', body: JSON.stringify({ decision, operatorNote }) },
        token
      )
    ).data,

  // Incidents
  getIncidents: async () => (await request<{ data: IncidentItem[] }>('/api/v1/incidents')).data,

  createIncident: async (
    payload: { zoneId: string; category: string; severity: string; title: string; description: string },
    token: string
  ) =>
    (
      await request<{ data: IncidentItem }>(
        '/api/v1/incidents',
        { method: 'POST', body: JSON.stringify(payload) },
        token
      )
    ).data,

  acknowledgeIncident: async (incidentId: string, note: string, token: string) =>
    (
      await request<{ data: IncidentItem }>(
        `/api/v1/incidents/${incidentId}/acknowledge`,
        { method: 'POST', body: JSON.stringify({ note }) },
        token
      )
    ).data,

  resolveIncident: async (incidentId: string, note: string, token: string) =>
    (
      await request<{ data: IncidentItem }>(
        `/api/v1/incidents/${incidentId}/resolve`,
        { method: 'POST', body: JSON.stringify({ note }) },
        token
      )
    ).data,

  // Analytics & Audit
  getAnalyticsSummary: async () => (await request<{ data: AnalyticsSummary }>('/api/v1/analytics/summary')).data,

  getAuditLogs: async (token: string) =>
    (await request<{ data: AuditLogEntry[] }>('/api/v1/analytics/audit-logs', {}, token)).data,

  csvExportUrl: `${API_BASE_URL}/api/v1/analytics/export.csv`,

  // Devotee Tokens
  getDemoTokens: async () => (await request<{ data: DevoteeToken[] }>('/api/v1/tokens')).data,

  createDemoToken: async (payload: {
    displayLabel: string;
    partySize: number;
    preferredLanguage: 'en' | 'ta';
    needsAccessibility: boolean;
    girivalamCompletedWindow?: string;
  }) =>
    (
      await request<{ data: DevoteeToken }>('/api/v1/tokens', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    ).data,

  lookupDemoToken: async (tokenNumber: string) =>
    (await request<{ data: DevoteeToken }>(`/api/v1/tokens/${encodeURIComponent(tokenNumber)}`)).data,

  updateTokenStatus: async (tokenNumber: string, status: DevoteeToken['status'], token: string) =>
    (
      await request<{ data: DevoteeToken }>(
        `/api/v1/tokens/${encodeURIComponent(tokenNumber)}/status`,
        { method: 'PATCH', body: JSON.stringify({ status }) },
        token
      )
    ).data,

  // Simulation Lab
  getSimulationPresets: async () =>
    (await request<{ data: SimulationPreset[] }>('/api/v1/simulation/presets')).data,

  runSimulation: async (payload: {
    scenario: string;
    mode: 'SINGLE' | 'COMPARISON';
    durationMinutes: number;
    incomingPerMin?: number;
    outgoingPerMin?: number;
    stoppageDurationMin?: number;
    movementSpeedMps?: number;
    zoneCapacities?: Record<string, number>;
  }) =>
    (
      await request<{ data: SimulationResult }>('/api/v1/simulation/run', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    ).data,
};
