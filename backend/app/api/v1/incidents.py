import json
from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.config import Settings, get_settings
from app.database import get_db
from app.models.entities import Incident
from app.schemas.contracts import IncidentAction, IncidentCreate
from app.security.rbac import Permission
from app.services.operations_service import recompute_recommendations_and_alerts, record_audit_action

router = APIRouter(prefix="/incidents", tags=["Incidents & Alerts"])


def _serialize(inc: Incident) -> dict:
    try:
        history = json.loads(inc.action_history_json)
    except Exception:
        history = []
    return {
        "id": inc.id,
        "incidentCode": inc.incident_code,
        "zoneId": inc.zone_id,
        "category": inc.category,
        "severity": inc.severity,
        "status": inc.status,
        "title": inc.title,
        "description": inc.description,
        "actionHistory": history,
        "acknowledgedBy": inc.acknowledged_by,
        "acknowledgedAt": inc.acknowledged_at.isoformat() if inc.acknowledged_at else None,
        "resolvedBy": inc.resolved_by,
        "resolvedAt": inc.resolved_at.isoformat() if inc.resolved_at else None,
        "createdAt": inc.created_at.isoformat(),
    }


@router.get("")
def list_incidents(status_filter: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Incident)
    if status_filter and status_filter in ("OPEN", "ACKNOWLEDGED", "RESOLVED"):
        q = q.filter(Incident.status == status_filter)
    rows = q.order_by(desc(Incident.created_at)).limit(100).all()
    return {"data": [_serialize(r) for r in rows]}


@router.post("", status_code=201)
def create_incident(
    payload: IncidentCreate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.INCIDENTS_CREATE)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    history = [
        {
            "action": "REPORTED",
            "actor": actor.username,
            "at": datetime.now(timezone.utc).isoformat(),
            "note": payload.title,
        }
    ]
    inc = Incident(
        incident_code=f"INC-{uuid4().hex[:6].upper()}",
        zone_id=payload.zoneId,
        category=payload.category,
        severity=payload.severity,
        status="OPEN",
        title=payload.title,
        description=payload.description,
        action_history_json=json.dumps(history),
    )
    db.add(inc)
    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="INCIDENT_CREATED",
        target_type="INCIDENT",
        target_id=inc.incident_code,
        summary=f"Created {payload.severity} {payload.category} incident in {payload.zoneId}: {payload.title}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(inc)
    recompute_recommendations_and_alerts(db, settings)
    return {"data": _serialize(inc)}


@router.post("/{incident_id}/acknowledge")
def acknowledge_incident(
    incident_id: str,
    payload: IncidentAction,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.INCIDENTS_MANAGE)),
    db: Session = Depends(get_db),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail={"code": "INCIDENT_NOT_FOUND", "message": "Incident not found"})
    if inc.status == "RESOLVED":
        raise HTTPException(status_code=409, detail={"code": "ALREADY_RESOLVED", "message": "Incident already resolved"})

    now = datetime.now(timezone.utc)
    history = json.loads(inc.action_history_json or "[]")
    history.append(
        {
            "action": "ACKNOWLEDGED",
            "actor": actor.username,
            "at": now.isoformat(),
            "note": payload.note or "Supervisor acknowledged alert",
        }
    )
    inc.status = "ACKNOWLEDGED"
    inc.acknowledged_by = actor.username
    inc.acknowledged_at = now
    inc.action_history_json = json.dumps(history)

    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="INCIDENT_ACKNOWLEDGED",
        target_type="INCIDENT",
        target_id=inc.incident_code,
        summary=f"Acknowledged {inc.incident_code} ({inc.zone_id})",
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(inc)
    return {"data": _serialize(inc)}


@router.post("/{incident_id}/resolve")
def resolve_incident(
    incident_id: str,
    payload: IncidentAction,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.INCIDENTS_MANAGE)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail={"code": "INCIDENT_NOT_FOUND", "message": "Incident not found"})

    now = datetime.now(timezone.utc)
    history = json.loads(inc.action_history_json or "[]")
    history.append(
        {
            "action": "RESOLVED",
            "actor": actor.username,
            "at": now.isoformat(),
            "note": payload.note or "Field clearance confirmed",
        }
    )
    inc.status = "RESOLVED"
    inc.resolved_by = actor.username
    inc.resolved_at = now
    inc.action_history_json = json.dumps(history)

    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="INCIDENT_RESOLVED",
        target_type="INCIDENT",
        target_id=inc.incident_code,
        summary=f"Resolved {inc.incident_code}: {payload.note or 'Cleared'}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(inc)
    recompute_recommendations_and_alerts(db, settings)
    return {"data": _serialize(inc)}
