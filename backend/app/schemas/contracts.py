from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=2, max_length=64)
    password: str = Field(min_length=6, max_length=128)


class UserProfile(BaseModel):
    id: str
    username: str
    displayName: str
    role: str


class AuthResponse(BaseModel):
    accessToken: str
    tokenType: str = "Bearer"
    expiresInMinutes: int
    user: UserProfile


class ZoneConfigUpdate(BaseModel):
    demoCapacity: int = Field(ge=20, le=5000)
    warningThresholdPct: float = Field(ge=30.0, le=95.0)
    criticalThresholdPct: float = Field(ge=50.0, le=100.0)
    baseServiceRatePerMin: float = Field(ge=2.0, le=120.0)


class RitualPauseToggle(BaseModel):
    plannedRitualPause: bool
    note: str = Field(default="Authorized temple ritual schedule update", max_length=200)


class ManualTallyInput(BaseModel):
    occupancy: int = Field(ge=0, le=10000)
    entryCount: int = Field(ge=0, le=1000)
    exitCount: int = Field(ge=0, le=1000)
    movementSpeedMps: float = Field(ge=0.0, le=2.5, default=0.55)
    note: str = Field(default="Manual volunteer count", max_length=200)


class ZoneLiveStatus(BaseModel):
    id: str
    code: str
    name: str
    nameTa: str
    description: str
    sequenceOrder: int
    demoCapacity: int
    warningThresholdPct: float
    criticalThresholdPct: float
    baseServiceRatePerMin: float
    isManualFallback: bool
    plannedRitualPause: bool
    occupancy: int
    occupancyPct: float
    entryCount: int
    exitCount: int
    netAccumulation: int
    flowRatio: float
    movementSpeedMps: float
    estimatedWaitMinutes: int
    queueState: str
    causeClassification: str
    recommendedAction: str
    recommendationReason: str
    sensorOk: bool
    sourceMode: str
    activeAlertsCount: int
    recordedAt: datetime


class AdmissionDecisionAction(BaseModel):
    decision: Literal["APPROVED", "OVERRIDDEN", "DEFERRED"]
    operatorNote: str = Field(min_length=3, max_length=300)


class AdmissionDecisionView(BaseModel):
    id: str
    zoneId: str
    recommendedAction: str
    reason: str
    downstreamZoneId: str | None
    operatorDecision: str
    operatorId: str | None
    operatorNote: str | None
    resultingState: str
    recommendedAt: datetime
    decidedAt: datetime | None


class IncidentCreate(BaseModel):
    zoneId: Literal["Z1", "Z2", "Z3", "Z4"]
    category: Literal[
        "CROWD_SURGE",
        "QUEUE_STOPPAGE",
        "OBSTRUCTION",
        "SENSOR_FAILURE",
        "NETWORK_FAILURE",
        "PERSON_FALL",
        "EMERGENCY",
    ]
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    title: str = Field(min_length=4, max_length=160)
    description: str = Field(min_length=4, max_length=500)


class IncidentAction(BaseModel):
    note: str = Field(default="", max_length=300)


class IncidentView(BaseModel):
    id: str
    incidentCode: str
    zoneId: str
    category: str
    severity: str
    status: str
    title: str
    description: str
    actionHistory: list[dict[str, str]]
    acknowledgedBy: str | None
    acknowledgedAt: datetime | None
    resolvedBy: str | None
    resolvedAt: datetime | None
    createdAt: datetime


class DevoteeTokenCreate(BaseModel):
    displayLabel: str = Field(default="Devotee Party", max_length=80)
    partySize: int = Field(ge=1, le=12, default=1)
    preferredLanguage: Literal["en", "ta"] = "en"
    needsAccessibility: bool = False
    girivalamCompletedWindow: str | None = Field(default=None, max_length=48)


class DevoteeTokenStatusUpdate(BaseModel):
    status: Literal["REGISTERED", "WAITING", "REPORT_NOW", "ADMITTED", "COMPLETED", "CANCELLED"]


class DevoteeTokenView(BaseModel):
    id: str
    tokenNumber: str
    displayLabel: str
    partySize: int
    preferredLanguage: str
    needsAccessibility: bool
    girivalamCompletedWindow: str | None
    assignedZoneId: str
    status: str
    estimatedWaitMinutes: int
    instructionsEn: str
    instructionsTa: str
    isDemo: bool = True
    createdAt: datetime
    updatedAt: datetime


class SystemHealthUpdate(BaseModel):
    networkOk: bool
    sensorFeedOk: bool
    manualFallbackActive: bool
    details: str = Field(default="Updated via control-room simulation", max_length=240)


class SystemHealthView(BaseModel):
    id: str
    componentName: str
    status: str
    networkOk: bool
    sensorFeedOk: bool
    manualFallbackActive: bool
    lastHeartbeatAt: datetime
    details: str


ScenarioId = Literal[
    "normal_weekday",
    "weekend_crowd",
    "pournami_crowd",
    "sudden_surge",
    "sanctum_stoppage",
    "planned_ritual_pause",
    "reverse_movement",
    "sensor_failure",
    "network_outage",
    "emergency_incident",
]


class SimulationRequest(BaseModel):
    scenario: ScenarioId = "pournami_crowd"
    mode: Literal["SINGLE", "COMPARISON"] = "COMPARISON"
    durationMinutes: int = Field(ge=10, le=90, default=40)
    incomingPerMin: float | None = Field(default=None, ge=2.0, le=140.0)
    outgoingPerMin: float | None = Field(default=None, ge=0.0, le=80.0)
    stoppageDurationMin: int | None = Field(default=None, ge=0, le=40)
    movementSpeedMps: float | None = Field(default=None, ge=0.0, le=1.5)
    zoneCapacities: dict[str, int] | None = None
