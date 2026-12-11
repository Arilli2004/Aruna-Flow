from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, get_client_ip, require_permission
from app.config import Settings, get_settings
from app.database import get_db
from app.models.advanced import Booking, GirivalamCheckpoint, GirivalamScan
from app.schemas.advanced import (
    GirivalamCheckpointScanRequest,
    GirivalamStartRequest,
    OfflineSyncBatchRequest,
)
from app.security.rbac import Permission
from app.services.advanced_service import record_checkpoint_scan, resolve_booking_and_qr
from app.services.operations_service import DomainError

router = APIRouter(prefix="/girivalam", tags=["Girivalam Multi-Checkpoint QR Verification"])


@router.get("/checkpoints")
def list_checkpoints(db: Session = Depends(get_db)):
    rows = db.query(GirivalamCheckpoint).order_by(GirivalamCheckpoint.sequence_order.asc()).all()
    return {
        "data": [
            {
                "id": c.id,
                "code": c.code,
                "name": c.name,
                "nameTa": c.name_ta,
                "sequenceOrder": c.sequence_order,
                "configurableLocationNote": c.configurable_location_note,
                "isOfflineMode": c.is_offline_mode,
            }
            for c in rows
        ]
    }


@router.post("/start")
def start_girivalam(
    payload: GirivalamStartRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.GIRIVALAM_SCAN)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        booking, _ = resolve_booking_and_qr(
            db, qr_payload=payload.qrPayload, booking_ref=payload.bookingRef, settings=settings
        )
        res = record_checkpoint_scan(
            db,
            booking=booking,
            checkpoint_id=payload.checkpointId,
            staff_username=actor.username,
            staff_role=actor.role,
            sync_source="ONLINE",
            client_scan_id=None,
            scanned_at=None,
            notes=payload.notes or "Journey commenced",
            settings=settings,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"data": res}


@router.post("/checkpoint")
def scan_checkpoint(
    payload: GirivalamCheckpointScanRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.GIRIVALAM_SCAN)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        booking, _ = resolve_booking_and_qr(
            db, qr_payload=payload.qrPayload, booking_ref=payload.bookingRef, settings=settings
        )
        res = record_checkpoint_scan(
            db,
            booking=booking,
            checkpoint_id=payload.checkpointId,
            staff_username=actor.username,
            staff_role=actor.role,
            sync_source=payload.syncSource,
            client_scan_id=payload.clientScanId,
            scanned_at=payload.scannedAt,
            notes=payload.notes,
            settings=settings,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"data": res}


@router.post("/complete")
def complete_girivalam(
    payload: GirivalamStartRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.GIRIVALAM_SCAN)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    try:
        booking, _ = resolve_booking_and_qr(
            db, qr_payload=payload.qrPayload, booking_ref=payload.bookingRef, settings=settings
        )
        res = record_checkpoint_scan(
            db,
            booking=booking,
            checkpoint_id="G5",
            staff_username=actor.username,
            staff_role=actor.role,
            sync_source="ONLINE",
            client_scan_id=None,
            scanned_at=None,
            notes=payload.notes or "Completion verified at G5",
            settings=settings,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"data": res}


@router.post("/sync-offline")
def sync_offline_scans(
    payload: OfflineSyncBatchRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.GIRIVALAM_SCAN)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Synchronize queued offline checkpoint scans safely with idempotency and duplicate protection."""
    synced = 0
    duplicates = 0
    errors: list[dict[str, str]] = []

    for item in payload.scans:
        try:
            booking, _ = resolve_booking_and_qr(
                db, qr_payload=item.qrPayload, booking_ref=item.bookingRef, settings=settings
            )
            res = record_checkpoint_scan(
                db,
                booking=booking,
                checkpoint_id=item.checkpointId,
                staff_username=actor.username,
                staff_role=actor.role,
                sync_source="OFFLINE_SYNC",
                client_scan_id=item.clientScanId,
                scanned_at=item.scannedAt,
                notes=item.notes or f"Offline sync from {payload.checkpointId}",
                settings=settings,
                ip_address=get_client_ip(request),
            )
            if res.get("duplicate"):
                duplicates += 1
            else:
                synced += 1
        except DomainError as exc:
            if exc.code == "DUPLICATE_CHECKPOINT_SCAN":
                duplicates += 1
            else:
                errors.append({"ref": item.bookingRef or "QR", "code": exc.code, "message": exc.message})

    return {"data": {"synced": synced, "duplicatesSkipped": duplicates, "errors": errors}}


@router.get("/status/{booking_id}")
def get_girivalam_status(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter((Booking.id == booking_id) | (Booking.booking_ref == booking_id.upper())).first()
    if not booking:
        raise HTTPException(status_code=404, detail={"code": "BOOKING_NOT_FOUND", "message": "Booking not found"})
    scans = (
        db.query(GirivalamScan)
        .filter(GirivalamScan.booking_id == booking.id)
        .order_by(GirivalamScan.scanned_at.asc())
        .all()
    )
    return {
        "data": {
            "bookingRef": booking.booking_ref,
            "isGirivalam": booking.is_girivalam,
            "girivalamStatus": booking.girivalam_status,
            "assignedWindowLabel": booking.assigned_window_label,
            "scans": [
                {
                    "checkpointId": s.checkpoint_id,
                    "syncSource": s.sync_source,
                    "scannedAt": s.scanned_at.isoformat(),
                    "notes": s.notes,
                }
                for s in scans
            ],
        }
    }
