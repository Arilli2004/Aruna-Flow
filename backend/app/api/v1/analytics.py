from fastapi import APIRouter, Depends, Response
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, require_permission
from app.database import get_db
from app.models.entities import AdmissionDecision, Incident, OperatorAction, QueueEvent
from app.security.rbac import Permission
from app.services.operations_service import export_readings_csv, get_system_health, get_zone_live_statuses

router = APIRouter(prefix="/analytics", tags=["Analytics & Audit"])


@router.get("/summary")
def analytics_summary(db: Session = Depends(get_db)):
    zones = get_zone_live_statuses(db)
    health = get_system_health(db)
    total_occ = sum(z["occupancy"] for z in zones)
    total_cap = sum(z["demoCapacity"] for z in zones)
    avg_wait = round(sum(z["estimatedWaitMinutes"] for z in zones) / len(zones), 1) if zones else 0.0
    open_incidents = db.query(Incident).filter(Incident.status != "RESOLVED").count()
    stoppages_count = db.query(QueueEvent).filter(QueueEvent.queue_state == "STOPPED").count()
    pending_decisions = db.query(AdmissionDecision).filter(AdmissionDecision.operator_decision == "PENDING").count()

    return {
        "data": {
            "isSimulated": True,
            "totalSimulatedOccupancy": total_occ,
            "totalConfiguredCapacity": total_cap,
            "overallOccupancyPct": round((total_occ / total_cap) * 100.0, 1) if total_cap > 0 else 0.0,
            "averageEstimatedWaitMinutes": avg_wait,
            "openIncidentsCount": open_incidents,
            "recordedStoppagesCount": stoppages_count,
            "pendingOperatorReviews": pending_decisions,
            "systemHealthStatus": health.status,
            "manualFallbackActive": health.manual_fallback_active,
        }
    }


@router.get("/export.csv")
def export_csv(db: Session = Depends(get_db)):
    csv_text = export_readings_csv(db)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="aruna-flow-simulated-telemetry.csv"'},
    )


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = 40,
    _actor: AuthenticatedActor = Depends(require_permission(Permission.AUDIT_READ)),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(OperatorAction)
        .order_by(desc(OperatorAction.created_at))
        .limit(min(max(limit, 1), 100))
        .all()
    )
    return {
        "data": [
            {
                "id": r.id,
                "actorId": r.actor_id,
                "actorRole": r.actor_role,
                "actionType": r.action_type,
                "targetType": r.target_type,
                "targetId": r.target_id,
                "summary": r.summary,
                "createdAt": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }
