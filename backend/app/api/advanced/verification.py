from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.config import Settings, get_settings
from app.database import get_db
from app.schemas.advanced import AdmissionApproveRequest, QRVerifyRequest
from app.security.rbac import Permission, has_permission
from app.services.advanced_service import resolve_booking_and_qr, verify_and_admit_qr
from app.services.operations_service import DomainError

router = APIRouter(tags=["QR & Darshan Gate Verification"])


@router.post("/qr/verify")
def verify_qr_token(
    payload: QRVerifyRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.QR_VERIFY)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        booking, qr = resolve_booking_and_qr(
            db, qr_payload=payload.qrPayload, booking_ref=payload.bookingRef, settings=settings
        )
        res = verify_and_admit_qr(
            db,
            booking=booking,
            qr=qr,
            staff=actor,
            gate_zone_id="Z1",
            assisted_admission=False,
            override=False,
            reason="Gate QR inspection",
            commit_admission=False,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"data": res}


@router.post("/admission/approve")
def approve_gate_admission(
    payload: AdmissionApproveRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.QR_VERIFY)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if payload.override and not has_permission(actor.role, Permission.ADMISSION_OVERRIDE):
        raise HTTPException(
            status_code=403,
            detail={"code": "OVERRIDE_FORBIDDEN", "message": "Role lacks permission for staff override"},
        )

    try:
        booking, qr = resolve_booking_and_qr(
            db, qr_payload=payload.qrPayload, booking_ref=payload.bookingRef, settings=settings
        )
        res = verify_and_admit_qr(
            db,
            booking=booking,
            qr=qr,
            staff=actor,
            gate_zone_id=payload.gateZoneId,
            assisted_admission=payload.assistedAdmission,
            override=payload.override,
            reason=payload.reason,
            commit_admission=True,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"data": res}
