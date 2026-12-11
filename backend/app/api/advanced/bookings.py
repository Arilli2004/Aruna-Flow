from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.api.deps import (
    AuthenticatedActor,
    get_client_ip,
    get_current_actor,
    require_permission,
    write_audit_log,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.engines.scheduling_engine import AllocationRequest, SlotCandidate, select_optimal_slot
from app.models.advanced import (
    Booking,
    DarshanCategory,
    DevoteeAccount,
    RitualSchedule,
    SlotAllocation,
    SystemSettings,
    TimeSlot,
)
from app.schemas.advanced import (
    BookingCreateRequest,
    CategoryConfigUpdate,
    RitualScheduleCreate,
    ScheduleAllocateRequest,
    TempleScheduleSettingsUpdate,
)
from app.security.rbac import Permission, has_permission
from app.seed import ensure_slots_for_date
from app.services.advanced_service import (
    _inner_zone_rush_pct,
    create_booking_and_allocate,
    serialize_booking,
)
from app.services.operations_service import DomainError

bookings_router = APIRouter(prefix="/bookings", tags=["Bookings & Groups"])
scheduling_router = APIRouter(prefix="/scheduling", tags=["Girivalam & Rush Scheduling"])


@bookings_router.post("/create", status_code=201)
def create_booking(
    payload: BookingCreateRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(get_current_actor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if actor.account_type == "DEVOTEE":
        devotee = db.query(DevoteeAccount).filter(DevoteeAccount.id == actor.id).first()
    else:
        if not has_permission(actor.role, Permission.BOOKINGS_ASSIST_REGISTER):
            raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not permitted to register bookings"})
        # Clerk-assisted walk-in uses or creates a minimal counter record if none attached
        devotee = db.query(DevoteeAccount).first()

    if not devotee:
        raise HTTPException(status_code=404, detail={"code": "DEVOTEE_NOT_FOUND", "message": "Devotee profile required"})

    try:
        booking = create_booking_and_allocate(
            db,
            devotee=devotee,
            payload=payload,
            settings=settings,
            actor_username=actor.username,
            actor_role=actor.role,
            ip_address=get_client_ip(request),
        )
    except DomainError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc

    return {"data": serialize_booking(db, booking, include_devotee_pii=True)}


@bookings_router.get("/my")
def list_my_bookings(
    actor: AuthenticatedActor = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    if actor.account_type != "DEVOTEE":
        raise HTTPException(status_code=403, detail={"code": "DEVOTEE_ONLY", "message": "Devotee account required"})
    rows = (
        db.query(Booking)
        .filter(Booking.devotee_id == actor.id)
        .order_by(desc(Booking.created_at))
        .limit(50)
        .all()
    )
    return {"data": [serialize_booking(db, r, include_devotee_pii=True) for r in rows]}


@bookings_router.get("/{booking_id}")
def get_booking(
    booking_id: str,
    actor: AuthenticatedActor = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter((Booking.id == booking_id) | (Booking.booking_ref == booking_id.upper())).first()
    if not booking:
        raise HTTPException(status_code=404, detail={"code": "BOOKING_NOT_FOUND", "message": "Booking not found"})

    if actor.account_type == "DEVOTEE" and booking.devotee_id != actor.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Cannot view another devotee booking"})

    include_pii = actor.account_type == "DEVOTEE" or has_permission(actor.role, Permission.DEVOTEE_PII_READ)
    return {"data": serialize_booking(db, booking, include_devotee_pii=include_pii)}


@scheduling_router.get("/slots")
def list_time_slots(slot_date: str | None = None, category_id: str | None = None, db: Session = Depends(get_db)):
    target_date = slot_date or datetime.now(timezone.utc).date().isoformat()
    ensure_slots_for_date(db, target_date)
    db.commit()

    q = db.query(TimeSlot).filter(TimeSlot.slot_date == target_date)
    if category_id:
        q = q.filter(TimeSlot.category_id == category_id)
    rows = q.order_by(TimeSlot.start_time_hm.asc(), TimeSlot.category_id.asc()).all()

    return {
        "data": [
            {
                "id": s.id,
                "slotDate": s.slot_date,
                "startTimeHm": s.start_time_hm,
                "endTimeHm": s.end_time_hm,
                "categoryId": s.category_id,
                "configuredCapacity": s.configured_capacity,
                "safetyBufferSeats": s.safety_buffer_seats,
                "usableCapacity": max(0, s.configured_capacity - s.safety_buffer_seats),
                "allocatedCount": s.allocated_count,
                "remainingSeats": 0 if s.is_ritual_paused else max(0, s.configured_capacity - s.safety_buffer_seats - s.allocated_count),
                "girivalamAllocated": s.girivalam_allocated,
                "directAllocated": s.direct_allocated,
                "seniorAssistanceCount": s.senior_assistance_count,
                "isRitualPaused": s.is_ritual_paused,
                "status": s.status,
            }
            for s in rows
        ],
        "meta": {"isDemoConfiguration": True, "slotDate": target_date},
    }


@scheduling_router.get("/capacity")
def get_capacity_overview(slot_date: str | None = None, db: Session = Depends(get_db)):
    target_date = slot_date or datetime.now(timezone.utc).date().isoformat()
    ensure_slots_for_date(db, target_date)
    db.commit()
    rows = db.query(TimeSlot).filter(TimeSlot.slot_date == target_date).all()

    total_usable = sum(max(0, s.configured_capacity - s.safety_buffer_seats) for s in rows if not s.is_ritual_paused)
    total_alloc = sum(s.allocated_count for s in rows)
    return {
        "data": {
            "slotDate": target_date,
            "isDemoConfiguration": True,
            "totalUsableCapacity": total_usable,
            "totalAllocated": total_alloc,
            "totalRemaining": max(0, total_usable - total_alloc),
            "innerZoneRushPct": _inner_zone_rush_pct(db),
        }
    }


@scheduling_router.post("/allocate")
def reallocate_booking_slot(
    payload: ScheduleAllocateRequest,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.SCHEDULE_CONFIGURE)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter((Booking.id == payload.bookingId) | (Booking.booking_ref == payload.bookingId.upper())).first()
    if not booking:
        raise HTTPException(status_code=404, detail={"code": "BOOKING_NOT_FOUND", "message": "Booking not found"})

    now = datetime.now(timezone.utc)
    slot_date_str = now.date().isoformat()
    ensure_slots_for_date(db, slot_date_str)
    db_slots = db.query(TimeSlot).filter(TimeSlot.slot_date == slot_date_str, TimeSlot.category_id == booking.category_id).all()
    candidates = [
        SlotCandidate(
            slot_id=s.id,
            start_time_hm=s.start_time_hm,
            end_time_hm=s.end_time_hm,
            category_id=s.category_id,
            configured_capacity=s.configured_capacity,
            safety_buffer_seats=s.safety_buffer_seats,
            allocated_count=s.allocated_count,
            is_ritual_paused=s.is_ritual_paused,
            status=s.status,
        )
        for s in db_slots
    ]
    dec = select_optimal_slot(
        AllocationRequest(
            slot_date=slot_date_str,
            registered_at=now,
            party_size=booking.party_size,
            category_id=booking.category_id,
            is_girivalam=booking.is_girivalam,
            girivalam_expected_completion=booking.girivalam_expected_completion,
            rest_duration_min=booking.rest_duration_min,
            needs_senior_assistance=booking.senior_citizen_assistance,
            needs_accessibility=booking.accessibility_assistance,
            current_inner_zone_occupancy_pct=_inner_zone_rush_pct(db),
        ),
        candidates,
    )
    if dec.allocated and dec.slot_id:
        if booking.assigned_slot_id:
            old_s = db.query(TimeSlot).filter(TimeSlot.id == booking.assigned_slot_id).first()
            if old_s:
                old_s.allocated_count = max(0, old_s.allocated_count - booking.party_size)
        new_s = db.query(TimeSlot).filter(TimeSlot.id == dec.slot_id).first()
        if new_s:
            new_s.allocated_count += booking.party_size
            booking.assigned_slot_id = new_s.id
            booking.assigned_window_label = dec.window_label
            booking.allocation_reason = dec.reason
            booking.allocation_status = "ALLOCATED"
            booking.token_status = "WAITING"
            db.add(SlotAllocation(slot_id=new_s.id, booking_id=booking.id, seats_reserved=booking.party_size, allocation_reason=dec.reason))
    else:
        booking.allocation_status = "CAPACITY_SHORTAGE_PENDING"
        booking.allocation_reason = dec.reason

    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="SLOT_REALLOCATED",
        resource_type="BOOKING",
        resource_id=booking.booking_ref,
        summary=f"Re-ran scheduler: {booking.allocation_status} ({booking.assigned_window_label})",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": serialize_booking(db, booking)}


@scheduling_router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(DarshanCategory).all()
    return {
        "data": [
            {
                "id": c.id,
                "code": c.code,
                "name": c.name,
                "nameTa": c.name_ta,
                "feeInr": c.fee_inr,
                "requiresPaymentVerification": c.requires_payment_verification,
                "separateLaneEnabled": c.separate_lane_enabled,
                "dailyDemoQuotaPct": c.daily_demo_quota_pct,
                "description": c.description,
                "isActive": c.is_active,
            }
            for c in rows
        ]
    }


@scheduling_router.patch("/categories/{category_id}")
def update_category(
    category_id: str,
    payload: CategoryConfigUpdate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.SCHEDULE_CONFIGURE)),
    db: Session = Depends(get_db),
):
    cat = db.query(DarshanCategory).filter(DarshanCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"})
    cat.daily_demo_quota_pct = payload.dailyDemoQuotaPct
    cat.separate_lane_enabled = payload.separateLaneEnabled
    cat.is_active = payload.isActive
    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="CATEGORY_UPDATED",
        resource_type="DARSHAN_CATEGORY",
        resource_id=cat.id,
        summary=f"Updated {cat.id} quota={payload.dailyDemoQuotaPct}%, separateLane={payload.separateLaneEnabled}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": {"id": cat.id, "dailyDemoQuotaPct": cat.daily_demo_quota_pct, "separateLaneEnabled": cat.separate_lane_enabled}}


@scheduling_router.get("/settings")
def get_temple_settings(db: Session = Depends(get_db)):
    cfg = db.query(SystemSettings).filter(SystemSettings.id == "temple_ops").first()
    if not cfg:
        raise HTTPException(status_code=404, detail={"code": "SETTINGS_MISSING", "message": "Settings missing"})
    return {
        "data": {
            "templeOpenHm": cfg.temple_open_hm,
            "templeCloseHm": cfg.temple_close_hm,
            "slotDurationMinutes": cfg.slot_duration_minutes,
            "defaultSlotCapacity": cfg.default_slot_capacity,
            "safetyBufferPct": cfg.safety_buffer_pct,
            "admissionBatchSize": cfg.admission_batch_size,
            "seniorCitizenMinAge": cfg.senior_citizen_min_age,
            "isDemoConfig": cfg.is_demo_config,
        }
    }


@scheduling_router.put("/settings")
def update_temple_settings(
    payload: TempleScheduleSettingsUpdate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.SCHEDULE_CONFIGURE)),
    db: Session = Depends(get_db),
):
    cfg = db.query(SystemSettings).filter(SystemSettings.id == "temple_ops").first()
    if not cfg:
        raise HTTPException(status_code=404, detail={"code": "SETTINGS_MISSING", "message": "Settings missing"})
    cfg.temple_open_hm = payload.templeOpenHm
    cfg.temple_close_hm = payload.templeCloseHm
    cfg.slot_duration_minutes = payload.slotDurationMinutes
    cfg.default_slot_capacity = payload.defaultSlotCapacity
    cfg.safety_buffer_pct = payload.safetyBufferPct
    cfg.admission_batch_size = payload.admissionBatchSize
    cfg.senior_citizen_min_age = payload.seniorCitizenMinAge

    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="TEMPLE_SCHEDULE_UPDATED",
        resource_type="SYSTEM_SETTINGS",
        resource_id="temple_ops",
        summary=f"Configured hours {payload.templeOpenHm}-{payload.templeCloseHm}, slotCap={payload.defaultSlotCapacity}, seniorAge>={payload.seniorCitizenMinAge}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": {"updated": True}}


@scheduling_router.get("/rituals")
def list_ritual_schedules(db: Session = Depends(get_db)):
    rows = db.query(RitualSchedule).all()
    return {
        "data": [
            {
                "id": r.id,
                "name": r.name,
                "nameTa": r.name_ta,
                "startTimeHm": r.start_time_hm,
                "endTimeHm": r.end_time_hm,
                "affectsDarshanAdmission": r.affects_darshan_admission,
                "notes": r.notes,
                "isActive": r.is_active,
            }
            for r in rows
        ]
    }


@scheduling_router.post("/rituals", status_code=201)
def create_ritual_schedule(
    payload: RitualScheduleCreate,
    request: Request,
    actor: AuthenticatedActor = Depends(require_permission(Permission.SCHEDULE_CONFIGURE)),
    db: Session = Depends(get_db),
):
    rit = RitualSchedule(
        name=payload.name,
        name_ta=payload.nameTa,
        start_time_hm=payload.startTimeHm,
        end_time_hm=payload.endTimeHm,
        affects_darshan_admission=payload.affectsDarshanAdmission,
        notes=payload.notes,
        is_active=True,
    )
    db.add(rit)

    # Mark overlapping today's slots as RITUAL_PAUSED
    today_str = datetime.now(timezone.utc).date().isoformat()
    for s in db.query(TimeSlot).filter(TimeSlot.slot_date == today_str).all():
        if not (s.end_time_hm <= payload.startTimeHm or s.start_time_hm >= payload.endTimeHm):
            s.is_ritual_paused = True
            s.status = "RITUAL_PAUSED"

    write_audit_log(
        db,
        actor_username=actor.username,
        actor_role=actor.role,
        event_type="RITUAL_SCHEDULE_ADDED",
        resource_type="RITUAL_SCHEDULE",
        resource_id=payload.name,
        summary=f"Added ritual window {payload.startTimeHm}-{payload.endTimeHm}",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"data": {"id": rit.id, "name": rit.name}}
