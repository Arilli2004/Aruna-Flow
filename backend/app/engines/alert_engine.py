from dataclasses import dataclass
from typing import Literal
from app.engines.queue_engine import QueueState

IncidentCategory = Literal[
    "CROWD_SURGE",
    "QUEUE_STOPPAGE",
    "OBSTRUCTION",
    "SENSOR_FAILURE",
    "NETWORK_FAILURE",
    "PERSON_FALL",
    "EMERGENCY",
]

IncidentSeverity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


@dataclass(frozen=True, slots=True)
class AlertCandidate:
    zone_id: str
    category: IncidentCategory
    severity: IncidentSeverity
    title: str
    description: str


def evaluate_zone_alerts(
    *,
    zone_id: str,
    occupancy_pct: float,
    net_accumulation: int,
    queue_state: QueueState,
    sensor_ok: bool,
    network_ok: bool,
    critical_threshold_pct: float = 90.0,
) -> list[AlertCandidate]:
    """Derive deterministic operational alerts from zone state without treating ritual pauses as emergencies."""
    alerts: list[AlertCandidate] = []

    if not network_ok:
        alerts.append(
            AlertCandidate(
                zone_id=zone_id,
                category="NETWORK_FAILURE",
                severity="HIGH",
                title=f"Network Link Degraded ({zone_id})",
                description="Telemetry network unavailable; switch to local manual tally and radio coordination.",
            )
        )

    if not sensor_ok or queue_state == "SENSOR_FAILURE":
        alerts.append(
            AlertCandidate(
                zone_id=zone_id,
                category="SENSOR_FAILURE",
                severity="MEDIUM",
                title=f"Sensor Telemetry Fault ({zone_id})",
                description=f"Counter heartbeat lost in {zone_id}; manual volunteer tally fallback required.",
            )
        )
        return alerts

    if queue_state == "STOPPED":
        alerts.append(
            AlertCandidate(
                zone_id=zone_id,
                category="QUEUE_STOPPAGE",
                severity="HIGH",
                title=f"Unexpected Queue Stoppage ({zone_id})",
                description=f"Outflow stalled unexpectedly in {zone_id}; inspect corridor and pause upstream entry.",
            )
        )

    if occupancy_pct >= critical_threshold_pct or (occupancy_pct >= 82.0 and net_accumulation >= 25):
        severity: IncidentSeverity = "CRITICAL" if occupancy_pct >= 95.0 else "HIGH"
        alerts.append(
            AlertCandidate(
                zone_id=zone_id,
                category="CROWD_SURGE",
                severity=severity,
                title=f"High Occupancy Surge ({zone_id}: {occupancy_pct:.1f}%)",
                description=(
                    f"Simulated occupancy reached {occupancy_pct:.1f}% with net accumulation "
                    f"+{net_accumulation}; throttle upstream holding gates."
                ),
            )
        )

    return alerts
