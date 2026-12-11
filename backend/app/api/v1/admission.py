from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.database import get_db
from app.models.entities import AdmissionDecision
from app.schemas.contracts import AdmissionDecisionAction
from app.security.rbac import Permission
from app.services.operations_service import record_audit_action

router = APIRouter(prefix="/admission", tags=["Adaptive Admission Control"])


@router.get("")
def list_admission_decisions(limit: int = 30, db: Session = Depends(get_db)):
    rows = (
        db.query(AdmissionDecision)
        .order_by(desc(AdmissionDecision.recommended_at))
        .limit(min(max(limit, 1), 100))
        .all()
    )
    return {
        "data": [
            {
                "id": r.id,
                "zoneId": r.zone_id,
                "recommendedAction": r.recommended_action,
                "reason": r.reason,
                "downstreamZoneId": r.downstream_zone_id,
                "operatorDecision": r.operator_decision,
                "operatorId": r.operator_id,
                "operatorNote": r.operator_note,
                "resultingState": r.resulting_state,
                "recommendedAt": r.recommended_at.isoformat(),
                "decidedAt": r.decided_at.isoformat() if r.decided_at else None,
            }
            for r in rows
        ],
        "meta": {"humanOversightRequired": True},
    }


@router.post("/{decision_id}/decide")
def record_operator_decision(
    decision_id: str,
    payload: AdmissionDecisionAction,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.ADMISSION_DECIDE)),
    db: Session = Depends(get_db),
):
    decision = db.query(AdmissionDecision).filter(AdmissionDecision.id == decision_id).first()
    if not decision:
        raise HTTPException(
            status_code=404,
            detail={"code": "DECISION_NOT_FOUND", "message": "Admission recommendation not found"},
        )

    decision.operator_decision = payload.decision
    decision.operator_id = actor.id
    decision.operator_note = payload.operatorNote
    decision.decided_at = datetime.now(timezone.utc)
    decision.resulting_state = (
        f"HUMAN_{payload.decision}_{decision.recommended_action}"
    )

    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="ADMISSION_DECISION_LOGGED",
        target_type="ADMISSION_DECISION",
        target_id=decision.id,
        summary=(
            f"Operator {payload.decision} advisory {decision.recommended_action} "
            f"for {decision.zone_id}: {payload.operatorNote}"
        ),
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(decision)

    return {
        "data": {
            "id": decision.id,
            "zoneId": decision.zone_id,
            "recommendedAction": decision.recommended_action,
            "operatorDecision": decision.operator_decision,
            "operatorNote": decision.operator_note,
            "resultingState": decision.resulting_state,
            "decidedAt": decision.decided_at.isoformat() if decision.decided_at else None,
        }
    }
