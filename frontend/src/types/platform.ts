export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: 'ADMIN' | 'SUPERVISOR' | 'OPERATOR' | 'GOV_REVIEWER' | 'DEVOTEE' | string;
}

export interface AuthSession {
  accessToken: string;
  expiresInMinutes: number;
  user: UserProfile;
}

export interface ZoneLiveStatus {
  id: 'Z1' | 'Z2' | 'Z3' | 'Z4' | string;
  code: string;
  name: string;
  nameTa: string;
  description: string;
  sequenceOrder: number;
  demoCapacity: number;
  warningThresholdPct: number;
  criticalThresholdPct: number;
  baseServiceRatePerMin: number;
  isManualFallback: boolean;
  plannedRitualPause: boolean;
  occupancy: number;
  occupancyPct: number;
  entryCount: number;
  exitCount: number;
  netAccumulation: number;
  flowRatio: number;
  movementSpeedMps: number;
  estimatedWaitMinutes: number;
  queueState: 'NORMAL' | 'SLOW' | 'STOPPED' | 'PLANNED_RITUAL_PAUSE' | 'SENSOR_FAILURE';
  causeClassification: string;
  recommendedAction: 'CONTINUE' | 'REDUCE' | 'PAUSE' | 'MANUAL_REVIEW';
  recommendationReason: string;
  sensorOk: boolean;
  sourceMode: string;
  activeAlertsCount: number;
  recordedAt: string;
}

export interface TelemetryPoint {
  id: string;
  zoneId: string;
  occupancy: number;
  entryCount: number;
  exitCount: number;
  netAccumulation: number;
  flowRatio: number;
  movementSpeedMps: number;
  sensorOk: boolean;
  sourceMode: string;
  recordedAt: string;
}

export interface AdmissionDecision {
  id: string;
  zoneId: string;
  recommendedAction: 'CONTINUE' | 'REDUCE' | 'PAUSE' | 'MANUAL_REVIEW';
  reason: string;
  downstreamZoneId: string | NoneOrString;
  operatorDecision: 'PENDING' | 'APPROVED' | 'OVERRIDDEN' | 'DEFERRED';
  operatorId: string | NoneOrString;
  operatorNote: string | NoneOrString;
  resultingState: string;
  recommendedAt: string;
  decidedAt: string | NoneOrString;
}

type NoneOrString = string | null;

export interface IncidentItem {
  id: string;
  incidentCode: string;
  zoneId: string;
  category: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  title: string;
  description: string;
  actionHistory: Array<{ action: string; actor?: string; at?: string; note?: string }>;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface DevoteeToken {
  id: string;
  tokenNumber: string;
  displayLabel: string;
  partySize: number;
  preferredLanguage: 'en' | 'ta';
  needsAccessibility: boolean;
  girivalamCompletedWindow: string | null;
  assignedZoneId: string;
  status: 'REGISTERED' | 'WAITING' | 'REPORT_NOW' | 'ADMITTED' | 'COMPLETED' | 'CANCELLED';
  estimatedWaitMinutes: number;
  instructionsEn: string;
  instructionsTa: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SystemHealth {
  id: string;
  componentName: string;
  status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE';
  networkOk: boolean;
  sensorFeedOk: boolean;
  manualFallbackActive: boolean;
  lastHeartbeatAt: string;
  details: string;
}

export interface AnalyticsSummary {
  isSimulated: boolean;
  totalSimulatedOccupancy: number;
  totalConfiguredCapacity: number;
  overallOccupancyPct: number;
  averageEstimatedWaitMinutes: number;
  openIncidentsCount: number;
  recordedStoppagesCount: number;
  pendingOperatorReviews: number;
  systemHealthStatus: string;
  manualFallbackActive: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  actionType: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface SimulationPreset {
  id: string;
  label: string;
  description: string;
  defaultIncomingPerMin: number;
  defaultOutgoingPerMin: number;
  defaultStoppageDurationMin: number;
  defaultMovementSpeedMps: number;
}

export interface SimulationSeriesPoint {
  minute: number;
  z1: number;
  z2: number;
  z3: number;
  z4: number;
  z3Pct: number;
  z4Pct: number;
  totalQueue: number;
  estimatedWaitMin: number;
  sanctumOutflow: number;
  recommendation: string;
}

export interface SimulationModeOutput {
  mode: string;
  summary: {
    finalTotalQueue: number;
    peakTotalQueue: number;
    peakInnerOccupancyPct: number;
    avgEstimatedWaitMinutes: number;
    stoppageOrCongestionMinutes: number;
    safeThroughputDevotees: number;
    finalZones: Record<string, number>;
  };
  series: SimulationSeriesPoint[];
  alerts: Array<{ minute: number; action: string; detail: string }>;
}

export interface SimulationResult {
  runId: string;
  isSimulatedExperiment: boolean;
  disclaimer: string;
  scenario: { id: string; label: string; description: string };
  parameters: {
    durationMinutes: number;
    incomingPerMin: number;
    outgoingPerMin: number;
    stoppageDurationMin: number;
    movementSpeedMps: number;
    zoneCapacities: Record<string, number>;
  };
  arunaFlow: SimulationModeOutput;
  baseline: SimulationModeOutput | null;
}
