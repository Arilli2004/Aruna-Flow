from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.config import Settings, get_settings
from app.database import get_db
from app.engines.crowd_engine import evaluate_crowd_metrics
from app.models.entities import CrowdReading, Zone
from app.schemas.contracts import ManualTallyInput, RitualPauseToggle, ZoneConfigUpdate
from app.security.rbac import Permission
from app.services.operations_service import (
    get_zone_live_statuses,
    recompute_recommendations_and_alerts,
    record_audit_action,
)

router = APIRouter(prefix="/zones", tags=["Queue Zones"])


@router.get("")
def list_zones(db: Session = Depends(get_db)):
    return {
        "data": get_zone_live_statuses(db),
        "meta": {"isSimulated": True, "disclaimer": "Prototype demonstration metrics only."},
    }


@router.patch("/{zone_id}/config")
def update_zone_config(
    zone_id: str,
    payload: ZoneConfigUpdate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.ZONES_CONFIGURE)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if payload.warningThresholdPct >= payload.criticalThresholdPct:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "INVALID_THRESHOLDS",
                "message": "warningThresholdPct must be strictly less than criticalThresholdPct",
            },
        )
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail={"code": "ZONE_NOT_FOUND", "message": "Zone not found"})

    zone.demo_capacity = payload.demoCapacity
    zone.warning_threshold_pct = payload.warningThresholdPct
    zone.critical_threshold_pct = payload.criticalThresholdPct
    zone.base_service_rate_per_min = payload.baseServiceRatePerMin
    zone.updated_at = datetime.now(timezone.utc)

    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="ZONE_CONFIG_UPDATED",
        target_type="ZONE",
        target_id=zone.id,
        summary=f"Updated {zone.id} demo capacity={payload.demoCapacity}, warn={payload.warningThresholdPct}%, crit={payload.criticalThresholdPct}%",
        ip_address=get_client_ip(request),
    )
    db.commit()
    recompute_recommendations_and_alerts(db, settings)
    return {"data": get_zone_live_statuses(db)}


@router.post("/{zone_id}/ritual-pause")
def toggle_ritual_pause(
    zone_id: str,
    payload: RitualPauseToggle,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.RITUAL_TOGGLE)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail={"code": "ZONE_NOT_FOUND", "message": "Zone not found"})

    zone.planned_ritual_pause = payload.plannedRitualPause
    zone.updated_at = datetime.now(timezone.utc)
    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="RITUAL_PAUSE_TOGGLED",
        target_type="ZONE",
        target_id=zone.id,
        summary=f"Set planned_ritual_pause={payload.plannedRitualPause}: {payload.note}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    recompute_recommendations_and_alerts(db, settings)
    return {"data": get_zone_live_statuses(db)}


@router.post("/{zone_id}/manual-reading")
def submit_manual_tally(
    zone_id: str,
    payload: ManualTallyInput,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.TELEMETRY_MANUAL)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    zone = db.query(Zone).filter(Zone.id == zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail={"code": "ZONE_NOT_FOUND", "message": "Zone not found"})

    zone.is_manual_fallback = True
    metrics = evaluate_crowd_metrics(
        zone_id=zone.id,
        occupancy=payload.occupancy,
        capacity=zone.demo_capacity,
        entries=payload.entryCount,
        exits=payload.exitCount,
        movement_speed_mps=payload.movementSpeedMps,
        service_rate_per_min=zone.base_service_rate_per_min,
        planned_ritual_pause=zone.planned_ritual_pause,
    )
    db.add(
        CrowdReading(
            zone_id=zone.id,
            occupancy=metrics.occupancy,
            entry_count=metrics.entries,
            exit_count=metrics.exits,
            net_accumulation=metrics.net_accumulation,
            flow_ratio=metrics.flow_ratio,
            movement_speed_mps=metrics.movement_speed_mps,
            sensor_ok=True,
            source_mode="MANUAL",
        )
    )
    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="MANUAL_TALLY_SUBMITTED",
        target_type="ZONE",
        target_id=zone.id,
        summary=f"Manual headcount occupancy={payload.occupancy}, in={payload.entryCount}, out={payload.exitCount}: {payload.note}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    recompute_recommendations_and_alerts(db, settings)
    return {"data": get_zone_live_statuses(db)}
