from datetime import datetime, timezone
import random
from fastapi import APIRouter, Depends, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.api.ws import live_hub
from app.config import Settings, get_settings
from app.database import get_db
from app.engines.crowd_engine import evaluate_crowd_metrics
from app.models.entities import CrowdReading, Zone
from app.schemas.contracts import SystemHealthUpdate
from app.security.rbac import Permission
from app.services.operations_service import (
    get_system_health,
    get_zone_live_statuses,
    recompute_recommendations_and_alerts,
    record_audit_action,
)

router = APIRouter(prefix="/telemetry", tags=["Telemetry & System Health"])


def advance_simulated_telemetry(db: Session, settings: Settings) -> list[dict]:
    """Generate one realistic deterministic-bounded simulated telemetry step across Z1–Z4."""
    zones = db.query(Zone).order_by(Zone.sequence_order.asc()).all()
    health = get_system_health(db)

    for z in zones:
        if z.is_manual_fallback or not health.sensor_feed_ok or not health.network_ok:
            continue

        prev = (
            db.query(CrowdReading)
            .filter(CrowdReading.zone_id == z.id)
            .order_by(desc(CrowdReading.recorded_at))
            .first()
        )
        base_occ = prev.occupancy if prev else int(z.demo_capacity * 0.4)
        if z.planned_ritual_pause:
            entries = 0 if z.id in ("Z3", "Z4") else random.randint(2, 6)
            exits = 0 if z.id == "Z4" else random.randint(0, 3)
            speed = 0.05 if z.id == "Z4" else 0.35
        else:
            entries = random.randint(16, 28)
            exits = random.randint(16, 26)
            speed = round(random.uniform(0.52, 0.88), 2)

        next_occ = max(10, min(int(z.demo_capacity * 1.05), base_occ + (entries - exits)))
        metrics = evaluate_crowd_metrics(
            zone_id=z.id,
            occupancy=next_occ,
            capacity=z.demo_capacity,
            entries=entries,
            exits=exits,
            movement_speed_mps=speed,
            service_rate_per_min=z.base_service_rate_per_min,
            planned_ritual_pause=z.planned_ritual_pause,
        )
        db.add(
            CrowdReading(
                zone_id=z.id,
                occupancy=metrics.occupancy,
                entry_count=metrics.entries,
                exit_count=metrics.exits,
                net_accumulation=metrics.net_accumulation,
                flow_ratio=metrics.flow_ratio,
                movement_speed_mps=metrics.movement_speed_mps,
                sensor_ok=True,
                source_mode="SIMULATED",
            )
        )

    health.last_heartbeat_at = datetime.now(timezone.utc)
    db.commit()
    recompute_recommendations_and_alerts(db, settings)
    return get_zone_live_statuses(db)


@router.get("/history")
def get_telemetry_history(limit_per_zone: int = 24, db: Session = Depends(get_db)):
    limit = min(max(limit_per_zone, 5), 120)
    rows = (
        db.query(CrowdReading)
        .order_by(desc(CrowdReading.recorded_at))
        .limit(limit * 4)
        .all()
    )
    rows.reverse()
    return {
        "data": [
            {
                "id": r.id,
                "zoneId": r.zone_id,
                "occupancy": r.occupancy,
                "entryCount": r.entry_count,
                "exitCount": r.exit_count,
                "netAccumulation": r.net_accumulation,
                "flowRatio": r.flow_ratio,
                "movementSpeedMps": r.movement_speed_mps,
                "sensorOk": r.sensor_ok,
                "sourceMode": r.source_mode,
                "recordedAt": r.recorded_at.isoformat(),
            }
            for r in rows
        ],
        "meta": {"isSimulated": True},
    }


@router.get("/health")
def read_system_health(db: Session = Depends(get_db)):
    h = get_system_health(db)
    return {
        "data": {
            "id": h.id,
            "componentName": h.component_name,
            "status": h.status,
            "networkOk": h.network_ok,
            "sensorFeedOk": h.sensor_feed_ok,
            "manualFallbackActive": h.manual_fallback_active,
            "lastHeartbeatAt": h.last_heartbeat_at.isoformat(),
            "details": h.details,
        }
    }


@router.patch("/health")
async def update_system_health(
    payload: SystemHealthUpdate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.SYSTEM_HEALTH_MANAGE)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    h = get_system_health(db)
    h.network_ok = payload.networkOk
    h.sensor_feed_ok = payload.sensorFeedOk
    h.manual_fallback_active = payload.manualFallbackActive or (not payload.networkOk) or (not payload.sensorFeedOk)
    h.status = "HEALTHY" if (payload.networkOk and payload.sensorFeedOk and not h.manual_fallback_active) else "DEGRADED"
    h.details = payload.details
    h.last_heartbeat_at = datetime.now(timezone.utc)

    for z in db.query(Zone).all():
        z.is_manual_fallback = h.manual_fallback_active

    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="SYSTEM_HEALTH_UPDATED",
        target_type="SYSTEM_HEALTH",
        target_id="core",
        summary=f"Set networkOk={payload.networkOk}, sensorFeedOk={payload.sensorFeedOk}, manualFallback={h.manual_fallback_active}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    recompute_recommendations_and_alerts(db, settings)
    zones_data = get_zone_live_statuses(db)
    await live_hub.broadcast({"type": "TELEMETRY_UPDATE", "zones": zones_data})
    return {"data": {"status": h.status, "manualFallbackActive": h.manual_fallback_active, "zones": zones_data}}


@router.post("/tick")
async def trigger_simulation_tick(
    actor: AuthenticatedActor = Depends(require_permission(Permission.TELEMETRY_MANUAL)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    zones_data = advance_simulated_telemetry(db, settings)
    await live_hub.broadcast({"type": "TELEMETRY_UPDATE", "zones": zones_data, "triggeredBy": actor.username})
    return {"data": zones_data}
