from datetime import datetime, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, public_token_rate_limiter, require_permission
from app.database import get_db
from app.models.entities import CrowdReading, DevoteeToken, Zone
from app.schemas.contracts import DevoteeTokenCreate, DevoteeTokenStatusUpdate
from app.security.rbac import Permission
from app.services.operations_service import build_token_instructions, record_audit_action

router = APIRouter(prefix="/tokens", tags=["Devotee Demo Tokens"])


def _serialize_token(tok: DevoteeToken) -> dict:
    ins_en, ins_ta = build_token_instructions(
        tok.status,
        tok.assigned_zone_id,
        tok.estimated_wait_minutes,
        tok.needs_accessibility,
    )
    return {
        "id": tok.id,
        "tokenNumber": tok.token_number,
        "displayLabel": tok.display_label,
        "partySize": tok.party_size,
        "preferredLanguage": tok.preferred_language,
        "needsAccessibility": tok.needs_accessibility,
        "girivalamCompletedWindow": tok.girivalam_completed_window,
        "assignedZoneId": tok.assigned_zone_id,
        "status": tok.status,
        "estimatedWaitMinutes": tok.estimated_wait_minutes,
        "instructionsEn": ins_en,
        "instructionsTa": ins_ta,
        "isDemo": True,
        "createdAt": tok.created_at.isoformat(),
        "updatedAt": tok.updated_at.isoformat(),
    }


@router.get("")
def list_demo_tokens(limit: int = 25, db: Session = Depends(get_db)):
    rows = (
        db.query(DevoteeToken)
        .order_by(desc(DevoteeToken.created_at))
        .limit(min(max(limit, 1), 100))
        .all()
    )
    return {
        "data": [_serialize_token(r) for r in rows],
        "meta": {"isDemoOnly": True, "noPaidPriority": True},
    }


@router.post("", status_code=201)
def create_demo_token(
    payload: DevoteeTokenCreate,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    ip = get_client_ip(request)
    allowed, retry_after = public_token_rate_limiter.check_and_record(f"token:{ip}")
    if not allowed:
        response.headers["Retry-After"] = str(retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"code": "RATE_LIMITED", "message": "Too many token requests; please wait briefly"},
        )

    # Estimate simulated wait from current zone Z1-Z4 total occupancy
    zones = db.query(Zone).order_by(Zone.sequence_order.asc()).all()
    total_occ = 0
    ritual_active = any(z.planned_ritual_pause for z in zones)
    for z in zones:
        r = (
            db.query(CrowdReading)
            .filter(CrowdReading.zone_id == z.id)
            .order_by(desc(CrowdReading.recorded_at))
            .first()
        )
        if r:
            total_occ += r.occupancy
    base_rate = zones[-1].base_service_rate_per_min if zones else 20.0
    est_wait = max(10, int(round(total_occ / max(base_rate, 4.0))))
    if ritual_active:
        est_wait += 15
    if payload.needsAccessibility:
        # Accessible corridor guidance stays equitable and non-commercial
        est_wait = max(10, int(round(est_wait * 0.75)))

    token_num = f"DEMO-{secrets.randbelow(9000) + 1000}"
    while db.query(DevoteeToken).filter(DevoteeToken.token_number == token_num).first():
        token_num = f"DEMO-{secrets.randbelow(9000) + 1000}"

    tok = DevoteeToken(
        token_number=token_num,
        display_label=payload.displayLabel.strip() or "Devotee Party",
        party_size=payload.partySize,
        preferred_language=payload.preferredLanguage,
        needs_accessibility=payload.needsAccessibility,
        girivalam_completed_window=payload.girivalamCompletedWindow,
        assigned_zone_id="Z1",
        status="WAITING" if est_wait > 15 else "REPORT_NOW",
        estimated_wait_minutes=est_wait,
    )
    db.add(tok)
    db.commit()
    db.refresh(tok)
    return {"data": _serialize_token(tok)}


@router.get("/{token_number}")
def get_demo_token(token_number: str, db: Session = Depends(get_db)):
    tok = db.query(DevoteeToken).filter(DevoteeToken.token_number == token_number.upper()).first()
    if not tok:
        raise HTTPException(
            status_code=404,
            detail={"code": "TOKEN_NOT_FOUND", "message": "Demonstration token number not found"},
        )
    return {"data": _serialize_token(tok)}


@router.patch("/{token_number}/status")
def update_demo_token_status(
    token_number: str,
    payload: DevoteeTokenStatusUpdate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.TOKENS_MANAGE)),
    db: Session = Depends(get_db),
):
    tok = db.query(DevoteeToken).filter(DevoteeToken.token_number == token_number.upper()).first()
    if not tok:
        raise HTTPException(status_code=404, detail={"code": "TOKEN_NOT_FOUND", "message": "Token not found"})

    tok.status = payload.status
    tok.updated_at = datetime.now(timezone.utc)
    if payload.status in ("ADMITTED", "COMPLETED", "CANCELLED"):
        tok.estimated_wait_minutes = 0
    record_audit_action(
        db,
        actor_id=actor.username,
        actor_role=actor.role,
        action_type="TOKEN_STATUS_UPDATED",
        target_type="DEVOTEE_TOKEN",
        target_id=tok.token_number,
        summary=f"Updated {tok.token_number} status to {payload.status}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(tok)
    return {"data": _serialize_token(tok)}
