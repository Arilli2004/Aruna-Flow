from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import (
    AuthenticatedActor,
    auth_rate_limiter,
    get_client_ip,
    require_permission,
    write_audit_log,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.models.advanced import AuditLog, Booking, RoleModel, StaffUser, TimeSlot
from app.models.entities import Incident, User
from app.schemas.advanced import StaffCreateRequest, StaffUpdateRequest
from app.schemas.contracts import IncidentCreate, LoginRequest
from app.security.passwords import hash_password, verify_password
from app.security.rbac import Permission, ROLE_PERMISSIONS, Role, has_permission
from app.security.tokens import create_access_token
from app.seed import ensure_slots_for_date
from app.services.advanced_service import serialize_booking
from app.services.operations_service import get_zone_live_statuses

router = APIRouter(prefix="/admin", tags=["Temple Administration Control Room"])


@router.post("/login")
def staff_login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    ip = get_client_ip(request)
    allowed, retry_after = auth_rate_limiter.check_and_record(f"staff_login:{ip}")
    if not allowed:
        response.headers["Retry-After"] = str(retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"code": "RATE_LIMITED", "message": "Too many staff login attempts"},
        )

    staff = db.query(StaffUser).filter(StaffUser.username == payload.username.strip(), StaffUser.is_active.is_(True)).first()
    if staff and verify_password(payload.password, staff.password_hash):
        staff.last_login_at = datetime.now(timezone.utc)
        token = create_access_token(
            subject=staff.id,
            username=staff.username,
            role=staff.role_id,
            display_name=staff.display_name,
            secret=settings.jwt_secret,
            issuer=settings.jwt_issuer,
            audience=settings.jwt_audience,
            expire_minutes=settings.jwt_expire_minutes,
        )
        write_audit_log(
            db,
            actor_username=staff.username,
            actor_role=staff.role_id,
            event_type="STAFF_LOGIN_SUCCESS",
            resource_type="AUTH",
            resource_id=staff.id,
            summary=f"Staff login for role {staff.role_id}",
            ip_address=ip,
        )
        db.commit()
        perms = sorted(p.value for p in ROLE_PERMISSIONS.get(Role(staff.role_id), frozenset()))
        return {
            "accessToken": token,
            "tokenType": "Bearer",
            "expiresInMinutes": settings.jwt_expire_minutes,
            "user": {
                "id": staff.id,
                "username": staff.username,
                "displayName": staff.display_name,
                "role": staff.role_id,
                "assignedCheckpointId": staff.assigned_checkpoint_id,
                "permissions": perms,
            },
        }

    # Also support legacy users table
    user = db.query(User).filter(User.username == payload.username.strip(), User.is_active.is_(True)).first()
    if user and verify_password(payload.password, user.password_hash):
        token = create_access_token(
            subject=user.id,
            username=user.username,
            role=user.role,
            display_name=user.display_name,
            secret=settings.jwt_secret,
            issuer=settings.jwt_issuer,
            audience=settings.jwt_audience,
            expire_minutes=settings.jwt_expire_minutes,
        )
        perms = sorted(p.value for p in ROLE_PERMISSIONS.get(Role(user.role), frozenset()))
        return {
            "accessToken": token,
            "tokenType": "Bearer",
            "expiresInMinutes": settings.jwt_expire_minutes,
            "user": {
                "id": user.id,
                "username": user.username,
                "displayName": user.display_name,
                "role": user.role,
                "permissions": perms,
            },
        }

    write_audit_log(
        db,
        actor_username=payload.username,
        actor_role="ANONYMOUS",
        event_type="STAFF_LOGIN_FAILED",
        resource_type="AUTH",
        resource_id=payload.username,
        outcome="FAILED",
        summary="Failed staff login attempt",
        ip_address=ip,
    )
    db.commit()
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"code": "INVALID_CREDENTIALS", "message": "Invalid staff username or password"},
    )


@router.get("/dashboard")
def get_admin_dashboard(
    _actor: AuthenticatedActor = Depends(require_permission(Permission.DASHBOARD_READ)),
    db: Session = Depends(get_db),
):
    bookings = db.query(Booking).all()
    zones = get_zone_live_statuses(db)
    open_incidents = db.query(Incident).filter(Incident.status != "RESOLVED").count()

    total_reg = len(bookings)
    free_reg = sum(1 for b in bookings if b.category_id == "GENERAL")
    special_reg = sum(1 for b in bookings if b.category_id == "SPECIAL_50")
    girivalam_reg = sum(1 for b in bookings if b.is_girivalam)
    direct_reg = total_reg - girivalam_reg
    senior_req = sum(1 for b in bookings if b.senior_citizen_assistance or b.accessibility_assistance)
    group_reg = sum(1 for b in bookings if b.group_id is not None)
    shortage_pending = sum(1 for b in bookings if b.allocation_status == "CAPACITY_SHORTAGE_PENDING")

    return {
        "data": {
            "isDemoData": True,
            "metrics": {
                "totalRegistrations": total_reg,
                "freeDarshanRegistrations": free_reg,
                "specialCategoryRegistrations": special_reg,
                "girivalamDevotees": girivalam_reg,
                "directDarshanDevotees": direct_reg,
                "seniorAssistanceRequests": senior_req,
                "groupRegistrations": group_reg,
                "capacityShortagePending": shortage_pending,
                "currentTotalZoneOccupancy": sum(z["occupancy"] for z in zones),
                "activeAlertsCount": open_incidents,
            },
            "zones": zones,
        }
    }


@router.get("/schedule")
def get_admin_schedule(
    slot_date: str | None = None,
    category_id: str | None = None,
    girivalam_only: bool | None = None,
    senior_only: bool | None = None,
    group_only: bool | None = None,
    actor: AuthenticatedActor = Depends(require_permission(Permission.DASHBOARD_READ)),
    db: Session = Depends(get_db),
):
    target_date = slot_date or datetime.now(timezone.utc).date().isoformat()
    ensure_slots_for_date(db, target_date)
    db.commit()

    sq = db.query(TimeSlot).filter(TimeSlot.slot_date == target_date)
    if category_id:
        sq = sq.filter(TimeSlot.category_id == category_id)
    slots = sq.order_by(TimeSlot.start_time_hm.asc()).all()

    bq = db.query(Booking)
    if category_id:
        bq = bq.filter(Booking.category_id == category_id)
    if girivalam_only is True:
        bq = bq.filter(Booking.is_girivalam.is_(True))
    elif girivalam_only is False:
        bq = bq.filter(Booking.is_girivalam.is_(False))
    if senior_only:
        bq = bq.filter((Booking.senior_citizen_assistance.is_(True)) | (Booking.accessibility_assistance.is_(True)))
    if group_only:
        bq = bq.filter(Booking.group_id.is_not(None))

    include_pii = has_permission(actor.role, Permission.DEVOTEE_PII_READ)
    bookings = bq.order_by(desc(Booking.created_at)).limit(100).all()

    return {
        "data": {
            "slotDate": target_date,
            "slots": [
                {
                    "id": s.id,
                    "startTimeHm": s.start_time_hm,
                    "endTimeHm": s.end_time_hm,
                    "categoryId": s.category_id,
                    "configuredCapacity": s.configured_capacity,
                    "usableCapacity": max(0, s.configured_capacity - s.safety_buffer_seats),
                    "allocatedCount": s.allocated_count,
                    "remainingSeats": 0 if s.is_ritual_paused else max(0, s.configured_capacity - s.safety_buffer_seats - s.allocated_count),
                    "girivalamAllocated": s.girivalam_allocated,
                    "directAllocated": s.direct_allocated,
                    "seniorAssistanceCount": s.senior_assistance_count,
                    "isRitualPaused": s.is_ritual_paused,
                    "status": s.status,
                }
                for s in slots
            ],
            "bookings": [serialize_booking(db, b, include_devotee_pii=include_pii) for b in bookings],
        }
    }


@router.get("/accessibility-queue")
def get_accessibility_queue(
    actor: AuthenticatedActor = Depends(require_permission(Permission.ACCESSIBILITY_ASSIST)),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Booking)
        .filter((Booking.senior_citizen_assistance.is_(True)) | (Booking.accessibility_assistance.is_(True)))
        .order_by(desc(Booking.created_at))
        .limit(60)
        .all()
    )
    include_pii = has_permission(actor.role, Permission.DEVOTEE_PII_READ)
    return {"data": [serialize_booking(db, b, include_devotee_pii=include_pii) for b in rows]}


@router.get("/incidents")
def admin_list_incidents(
    _actor: AuthenticatedActor = Depends(require_permission(Permission.DASHBOARD_READ)),
    db: Session = Depends(get_db),
):
    rows = db.query(Incident).order_by(desc(Incident.created_at)).limit(100).all()
    return {
        "data": [
            {
                "id": r.id,
                "incidentCode": r.incident_code,
                "zoneId": r.zone_id,
                "category": r.category,
                "severity": r.severity,
                "status": r.status,
                "title": r.title,
                "description": r.description,
                "createdAt": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.post("/incidents", status_code=201)
def admin_create_incident(
    payload: IncidentCreate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.INCIDENTS_CREATE)),
    db: Session = Depends(get_db),
):
    from app.api.v1.incidents import create_incident as v1_create
    return v1_create(payload=payload, request=request, actor=actor, db=db, settings=get_settings())


@router.get("/staff")
def list_staff(
    _actor: AuthenticatedActor = Depends(require_permission(Permission.STAFF_MANAGE)),
    db: Session = Depends(get_db),
):
    rows = db.query(StaffUser).order_by(StaffUser.role_id.asc()).all()
    return {
        "data": [
            {
                "id": s.id,
                "username": s.username,
                "displayName": s.display_name,
                "roleId": s.role_id,
                "assignedCheckpointId": s.assigned_checkpoint_id,
                "isActive": s.is_active,
                "lastLoginAt": s.last_login_at.isoformat() if s.last_login_at else None,
            }
            for s in rows
        ]
    }


@router.post("/staff", status_code=201)
def create_staff_account(
    payload: StaffCreateRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.STAFF_MANAGE)),
    db: Session = Depends(get_db),
):
    if not db.query(RoleModel).filter(RoleModel.id == payload.roleId).first():
        raise HTTPException(status_code=400, detail={"code": "INVALID_ROLE", "message": "Role does not exist"})
    if db.query(StaffUser).filter(StaffUser.username == payload.username.strip()).first():
        raise HTTPException(status_code=409, detail={"code": "USERNAME_EXISTS", "message": "Staff username already exists"})

    staff = StaffUser(
        username=payload.username.strip(),
        display_name=payload.displayName.strip(),
        role_id=payload.roleId,
        assigned_checkpoint_id=payload.assignedCheckpointId,
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(staff)
    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="STAFF_CREATED",
        resource_type="STAFF_USER",
        resource_id=staff.username,
        summary=f"Created staff account {staff.username} with role {staff.role_id}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": {"id": staff.id, "username": staff.username, "roleId": staff.role_id}}


@router.patch("/staff/{staff_id}")
def update_staff_account(
    staff_id: str,
    payload: StaffUpdateRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.STAFF_MANAGE)),
    db: Session = Depends(get_db),
):
    staff = db.query(StaffUser).filter(StaffUser.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail={"code": "STAFF_NOT_FOUND", "message": "Staff user not found"})
    if payload.roleId is not None:
        staff.role_id = payload.roleId
    if payload.assignedCheckpointId is not None:
        staff.assigned_checkpoint_id = payload.assignedCheckpointId
    if payload.isActive is not None:
        staff.is_active = payload.isActive

    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="STAFF_UPDATED",
        resource_type="STAFF_USER",
        resource_id=staff.username,
        summary=f"Updated {staff.username}: role={staff.role_id}, active={staff.is_active}, checkpoint={staff.assigned_checkpoint_id}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": {"id": staff.id, "roleId": staff.role_id, "isActive": staff.is_active}}


@router.get("/audit-logs")
def list_admin_audit_logs(
    limit: int = 60,
    _actor: AuthenticatedActor = Depends(require_permission(Permission.AUDIT_READ)),
    db: Session = Depends(get_db),
):
    rows = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(min(max(limit, 1), 150)).all()
    return {
        "data": [
            {
                "id": r.id,
                "actorUsername": r.actor_username,
                "actorRole": r.actor_role,
                "eventType": r.event_type,
                "resourceType": r.resource_type,
                "resourceId": r.resource_id,
                "outcome": r.outcome,
                "summary": r.summary,
                "createdAt": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }
