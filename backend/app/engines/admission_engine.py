from dataclasses import dataclass
from typing import Literal, Sequence
from app.engines.queue_engine import QueueState

RecommendationAction = Literal["CONTINUE", "REDUCE", "PAUSE", "MANUAL_REVIEW"]


@dataclass(frozen=True, slots=True)
class ZoneSnapshotInput:
    zone_id: str
    sequence_order: int
    occupancy_pct: float
    net_accumulation: int
    queue_state: QueueState
    sensor_ok: bool
    has_active_emergency: bool = False


@dataclass(frozen=True, slots=True)
class AdmissionGuidance:
    zone_id: str
    recommended_action: RecommendationAction
    reason: str
    downstream_zone_id: str | None


def recommend_admission(
    *,
    target_zone: ZoneSnapshotInput,
    downstream_zones: Sequence[ZoneSnapshotInput],
    network_ok: bool = True,
    warning_threshold_pct: float = 75.0,
    critical_threshold_pct: float = 90.0,
) -> AdmissionGuidance:
    """
    Generate an advisory admission recommendation considering target and all downstream zones.
    Prioritizes safety over throughput and never authorizes autonomous hardware gate control.
    """
    relevant = [target_zone, *downstream_zones]

    if not network_ok:
        return AdmissionGuidance(
            zone_id=target_zone.zone_id,
            recommended_action="MANUAL_REVIEW",
            reason="Network link degraded; operators must verify downstream status manually before admitting.",
            downstream_zone_id=None,
        )

    for z in relevant:
        if z.has_active_emergency:
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="MANUAL_REVIEW",
                reason=f"Active emergency or person-fall incident in {z.zone_id}; supervisor review required.",
                downstream_zone_id=z.zone_id if z.zone_id != target_zone.zone_id else None,
            )

    for z in relevant:
        if not z.sensor_ok or z.queue_state == "SENSOR_FAILURE":
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="MANUAL_REVIEW",
                reason=f"Sensor telemetry missing in {z.zone_id}; confirm manual headcount before pacing.",
                downstream_zone_id=z.zone_id if z.zone_id != target_zone.zone_id else None,
            )

    # Check critical downstream saturation or unexpected stoppage -> PAUSE
    for dz in downstream_zones:
        if dz.queue_state == "STOPPED":
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="PAUSE",
                reason=f"Downstream {dz.zone_id} experienced unexpected queue stoppage; pause upstream release.",
                downstream_zone_id=dz.zone_id,
            )
        if dz.occupancy_pct >= critical_threshold_pct:
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="PAUSE",
                reason=f"Downstream {dz.zone_id} reached {dz.occupancy_pct:.1f}% (>= {critical_threshold_pct:.0f}% safety limit).",
                downstream_zone_id=dz.zone_id,
            )
        if dz.queue_state == "PLANNED_RITUAL_PAUSE" and dz.occupancy_pct >= 80.0:
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="PAUSE",
                reason=f"Downstream {dz.zone_id} holding buffer at {dz.occupancy_pct:.1f}% during planned ritual pause.",
                downstream_zone_id=dz.zone_id,
            )

    if target_zone.occupancy_pct >= critical_threshold_pct:
        return AdmissionGuidance(
            zone_id=target_zone.zone_id,
            recommended_action="PAUSE",
            reason=f"Zone {target_zone.zone_id} occupancy at {target_zone.occupancy_pct:.1f}%; hold external entry.",
            downstream_zone_id=None,
        )

    # Check emerging congestion -> REDUCE
    for dz in downstream_zones:
        if dz.occupancy_pct >= warning_threshold_pct:
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="REDUCE",
                reason=f"Downstream {dz.zone_id} occupancy elevated ({dz.occupancy_pct:.1f}%); reduce release cadence.",
                downstream_zone_id=dz.zone_id,
            )
        if dz.queue_state in ("SLOW", "PLANNED_RITUAL_PAUSE") and dz.net_accumulation >= 0:
            return AdmissionGuidance(
                zone_id=target_zone.zone_id,
                recommended_action="REDUCE",
                reason=f"Downstream {dz.zone_id} in {dz.queue_state}; pace admission to prevent inner accumulation.",
                downstream_zone_id=dz.zone_id,
            )

    if target_zone.occupancy_pct >= warning_threshold_pct or (
        target_zone.queue_state == "SLOW" and target_zone.net_accumulation > 0
    ):
        return AdmissionGuidance(
            zone_id=target_zone.zone_id,
            recommended_action="REDUCE",
            reason=f"Zone {target_zone.zone_id} accumulating ({target_zone.occupancy_pct:.1f}%); throttle entry rate.",
            downstream_zone_id=None,
        )

    return AdmissionGuidance(
        zone_id=target_zone.zone_id,
        recommended_action="CONTINUE",
        reason=f"Zone {target_zone.zone_id} and downstream enclosures have safe flow capacity.",
        downstream_zone_id=downstream_zones[0].zone_id if downstream_zones else None,
    )
