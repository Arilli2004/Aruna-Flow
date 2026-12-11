from dataclasses import dataclass
from typing import Literal

QueueState = Literal["NORMAL", "SLOW", "STOPPED", "PLANNED_RITUAL_PAUSE", "SENSOR_FAILURE"]


@dataclass(frozen=True, slots=True)
class QueueDiagnosis:
    zone_id: str
    queue_state: QueueState
    cause_classification: str
    summary: str


def classify_queue_state(
    *,
    zone_id: str,
    occupancy: int,
    entries: int,
    exits: int,
    flow_ratio: float,
    movement_speed_mps: float,
    sensor_ok: bool,
    planned_ritual_pause: bool,
    stoppage_duration_seconds: int,
    stoppage_window_seconds: int = 90,
) -> QueueDiagnosis:
    """
    Classify queue state deterministically across configurable detection windows.
    Explicitly separates SENSOR_FAILURE and PLANNED_RITUAL_PAUSE from unexpected STOPPED alerts.
    """
    if not sensor_ok:
        return QueueDiagnosis(
            zone_id=zone_id,
            queue_state="SENSOR_FAILURE",
            cause_classification="TELEMETRY_UNAVAILABLE",
            summary=f"Zone {zone_id} sensor feed offline; manual volunteer tally fallback required.",
        )

    if planned_ritual_pause:
        return QueueDiagnosis(
            zone_id=zone_id,
            queue_state="PLANNED_RITUAL_PAUSE",
            cause_classification="AUTHORIZED_RITUAL_SCHEDULE",
            summary=f"Zone {zone_id} holding calmly for authorized temple ritual pause.",
        )

    is_stagnant = occupancy > 0 and exits == 0 and movement_speed_mps < 0.1
    if is_stagnant and stoppage_duration_seconds >= stoppage_window_seconds:
        return QueueDiagnosis(
            zone_id=zone_id,
            queue_state="STOPPED",
            cause_classification="UNEXPECTED_STOPPAGE",
            summary=(
                f"Zone {zone_id} outflow stalled ({stoppage_duration_seconds}s >= "
                f"{stoppage_window_seconds}s threshold) with {occupancy} devotees present."
            ),
        )

    net_acc = entries - exits
    if movement_speed_mps < 0.45 or (occupancy > 0 and flow_ratio < 0.75 and net_acc > 0):
        return QueueDiagnosis(
            zone_id=zone_id,
            queue_state="SLOW",
            cause_classification="BOTTLENECK_SLOWDOWN",
            summary=f"Zone {zone_id} moving slowly (speed {movement_speed_mps:.2f} m/s, flow ratio {flow_ratio:.2f}).",
        )

    return QueueDiagnosis(
        zone_id=zone_id,
        queue_state="NORMAL",
        cause_classification="STEADY_FLOW",
        summary=f"Zone {zone_id} queue moving steadily.",
    )
