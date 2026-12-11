"""Transactional booking, Girivalam verification, and gate admission services."""

from datetime import datetime, timedelta, timezone
import secrets
from sqlalchemy import desc, text
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, write_audit_log
from app.config import Settings
from app.engines.scheduling_engine import AllocationRequest, SlotCandidate, select_optimal_slot
from app.models.advanced import (
    AdmissionRecord,
    Booking,
    DarshanCategory,
    DevoteeAccount,
    DevoteeGroup,
    GirivalamCheckpoint,
    GirivalamScan,
    GroupMember,
    QRToken,
    SlotAllocation,
    SystemSettings,
    TimeSlot,
)
from app.models.entities import CrowdReading, Zone
from app.security.qr_signer import generate_opaque_qr_token, verify_opaque_qr_signature
from app.seed import ensure_slots_for_date
from app.services.operations_service import DomainError


def _age_category(age: int, senior_min_age: int) -> str:
    if age < 14:
        return "CHILD"
    if age >= senior_min_age:
        return "SENIOR"
    return "ADULT"


def _inner_zone_rush_pct(db: Session) -> float:
    z3_or_z4 = db.query(Zone).filter(Zone.id.in_(["Z3", "Z4"])).all()
    max_pct = 0.0
    for z in z3_or_z4:
        r = (
            db.query(CrowdReading)
            .filter(CrowdReading.zone_id == z.id)
            .order_by(desc(CrowdReading.recorded_at))
            .first()
        )
        if r and z.demo_capacity > 0:
            max_pct = max(max_pct, round((r.occupancy / z.demo_capacity) * 100.0, 1))
    return max_pct


def serialize_booking(db: Session, b: Booking, *, include_devotee_pii: bool = False) -> dict:
    qr = db.query(QRToken).filter(QRToken.booking_id == b.id, QRToken.member_id.is_(None)).first()
    member_qrs = db.query(QRToken).filter(QRToken.booking_id == b.id, QRToken.member_id.is_not(None)).all()
    group = db.query(DevoteeGroup).filter(DevoteeGroup.id == b.group_id).first() if b.group_id else None
    members = db.query(GroupMember).filter(GroupMember.group_id == group.id).all() if group else []
    scans = (
        db.query(GirivalamScan)
        .filter(GirivalamScan.booking_id == b.id)
        .order_by(GirivalamScan.scanned_at.asc())
        .all()
    )
    devotee = db.query(DevoteeAccount).filter(DevoteeAccount.id == b.devotee_id).first()

    out = {
        "id": b.id,
        "bookingRef": b.booking_ref,
        "categoryId": b.category_id,
        "partySize": b.party_size,
        "preferredLanguage": b.preferred_language,
        "isGirivalam": b.is_girivalam,
        "girivalamStartTime": b.girivalam_start_time.isoformat() if b.girivalam_start_time else None,
        "girivalamEstDurationMin": b.girivalam_est_duration_min,
        "girivalamExpectedCompletion": b.girivalam_expected_completion.isoformat() if b.girivalam_expected_completion else None,
        "restDurationMin": b.rest_duration_min,
        "girivalamStatus": b.girivalam_status,
        "seniorCitizenAssistance": b.senior_citizen_assistance,
        "accessibilityAssistance": b.accessibility_assistance,
        "accessibilityDetails": b.accessibility_details,
        "paymentVerificationStatus": b.payment_verification_status,
        "assignedSlotId": b.assigned_slot_id,
        "assignedWindowLabel": b.assigned_window_label,
        "allocationReason": b.allocation_reason,
        "allocationStatus": b.allocation_status,
        "tokenStatus": b.token_status,
        "qrToken": {
            "tokenUid": qr.token_uid,
            "opaquePayload": qr.opaque_payload,
            "status": qr.status,
            "expiresAt": qr.expires_at.isoformat(),
        }
        if qr
        else None,
        "memberQrTokens": [
            {"memberId": mq.member_id, "tokenUid": mq.token_uid, "opaquePayload": mq.opaque_payload}
            for mq in member_qrs
        ],
        "group": {
            "id": group.id,
            "groupType": group.group_type,
            "totalMembers": group.total_members,
            "hasSeniorCitizen": group.has_senior_citizen,
            "caregiverLinked": group.caregiver_linked,
            "members": [
                {
                    "id": m.id,
                    "memberName": m.member_name if include_devotee_pii else f"Member ({m.age_category})",
                    "ageCategory": m.age_category,
                    "needsAccessibility": m.needs_accessibility,
                }
                for m in members
            ],
        }
        if group
        else None,
        "girivalamScans": [
            {
                "checkpointId": s.checkpoint_id,
                "syncSource": s.sync_source,
                "scannedAt": s.scanned_at.isoformat(),
                "notes": s.notes,
            }
            for s in scans
        ],
        "createdAt": b.created_at.isoformat(),
    }
    if include_devotee_pii and devotee:
        out["devoteeName"] = devotee.name
        out["devoteeAge"] = devotee.age
        out["mobileNumber"] = devotee.mobile_number
    return out


def create_booking_and_allocate(
    db: Session,
    *,
    devotee: DevoteeAccount,
    payload,
    settings: Settings,
    actor_username: str,
    actor_role: str,
    ip_address: str = "127.0.0.1",
) -> Booking:
    """Create individual/family/group booking and atomically reserve slot capacity without overbooking."""
    # Acquire immediate SQLite write lock to serialize concurrent slot reservations safely
    if db.bind and db.bind.dialect.name == "sqlite":
        db.execute(text("BEGIN IMMEDIATE"))

    sys_cfg = db.query(SystemSettings).filter(SystemSettings.id == "temple_ops").first()
    senior_min_age = sys_cfg.senior_citizen_min_age if sys_cfg else 60
    open_hm = sys_cfg.temple_open_hm if sys_cfg else "05:30"
    close_hm = sys_cfg.temple_close_hm if sys_cfg else "20:30"

    category = db.query(DarshanCategory).filter(DarshanCategory.id == payload.categoryId, DarshanCategory.is_active.is_(True)).first()
    if not category:
        raise DomainError("CATEGORY_UNAVAILABLE", "Requested darshan category is unavailable", 400)

    now = datetime.now(timezone.utc)
    slot_date_str = payload.slotDate or now.date().isoformat()
    ensure_slots_for_date(db, slot_date_str)

    # Compute senior & accessibility eligibility across primary devotee + registered group members
    members_input = list(payload.members)
    if payload.groupType != "INDIVIDUAL" and len(members_input) == 0:
        raise DomainError("GROUP_MEMBERS_REQUIRED", "Family/Group registration requires member details", 422)

    party_size = max(payload.partySize, len(members_input) if members_input else 1)
    has_senior = devotee.age >= senior_min_age or any(m.age >= senior_min_age for m in members_input)
    has_access = (
        devotee.needs_accessibility
        or payload.accessibilityAssistance
        or any(m.needsAccessibility for m in members_input)
    )
    has_child_without_guardian = any(m.age < 14 and not (m.guardianName or devotee.name) for m in members_input)
    if has_child_without_guardian:
        raise DomainError("GUARDIAN_REQUIRED", "Children under 14 require an accompanying guardian", 422)

    group_record = None
    created_members: list[GroupMember] = []
    if payload.groupType != "INDIVIDUAL" or len(members_input) > 0:
        group_record = DevoteeGroup(
            leader_devotee_id=devotee.id,
            group_type=payload.groupType,
            total_members=party_size,
            has_senior_citizen=has_senior,
            has_accessibility_need=has_access,
            caregiver_linked=(has_senior or has_access) and party_size > 1,
        )
        db.add(group_record)
        db.flush()
        for m in members_input:
            gm = GroupMember(
                group_id=group_record.id,
                member_name=m.memberName,
                age=m.age,
                age_category=_age_category(m.age, senior_min_age),
                needs_accessibility=m.needsAccessibility,
                guardian_name=m.guardianName or (devotee.name if m.age < 14 else None),
            )
            db.add(gm)
            created_members.append(gm)
        db.flush()

    g_start = payload.girivalamStartTime or (now if payload.isGirivalam else None)
    g_dur = payload.girivalamEstDurationMin if payload.isGirivalam else None
    g_expected = payload.girivalamExpectedCompletion
    if payload.isGirivalam and g_expected is None and g_start is not None:
        g_expected = g_start + timedelta(minutes=g_dur or 240)

    db_slots = (
        db.query(TimeSlot)
        .filter(TimeSlot.slot_date == slot_date_str, TimeSlot.category_id == category.id)
        .all()
    )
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

    alloc_req = AllocationRequest(
        slot_date=slot_date_str,
        registered_at=now,
        party_size=party_size,
        category_id=category.id,
        is_girivalam=payload.isGirivalam,
        girivalam_expected_completion=g_expected,
        rest_duration_min=payload.restDurationMin if payload.isGirivalam else 0,
        needs_senior_assistance=has_senior,
        needs_accessibility=has_access,
        current_inner_zone_occupancy_pct=_inner_zone_rush_pct(db),
        temple_open_hm=open_hm,
        temple_close_hm=close_hm,
    )
    decision = select_optimal_slot(alloc_req, candidates)

    booking_ref = f"AF-{secrets.token_hex(3).upper()}"
    while db.query(Booking).filter(Booking.booking_ref == booking_ref).first():
        booking_ref = f"AF-{secrets.token_hex(3).upper()}"

    payment_status = (
        "DEMO_DECLARED_PENDING_OFFICIAL_CHECK" if category.requires_payment_verification else "FREE_GENERAL"
    )

    booking = Booking(
        booking_ref=booking_ref,
        devotee_id=devotee.id,
        group_id=group_record.id if group_record else None,
        category_id=category.id,
        party_size=party_size,
        preferred_language=payload.preferredLanguage,
        is_girivalam=payload.isGirivalam,
        girivalam_start_time=g_start,
        girivalam_est_duration_min=g_dur,
        girivalam_expected_completion=g_expected,
        rest_duration_min=payload.restDurationMin if payload.isGirivalam else 0,
        girivalam_status="NOT_STARTED",
        senior_citizen_assistance=has_senior,
        accessibility_assistance=has_access,
        accessibility_details=payload.accessibilityDetails or devotee.accessibility_notes,
        payment_verification_status=payment_status,
        assigned_slot_id=decision.slot_id,
        assigned_window_label=decision.window_label,
        allocation_reason=decision.reason,
        allocation_status=decision.allocation_status,
        token_status="WAITING" if decision.allocated else "MANUAL_REVIEW",
    )
    db.add(booking)
    db.flush()

    if decision.allocated and decision.slot_id:
        slot = db.query(TimeSlot).filter(TimeSlot.id == decision.slot_id).first()
        if slot:
            usable = max(0, slot.configured_capacity - slot.safety_buffer_seats)
            if slot.allocated_count + party_size > usable:
                raise DomainError("CAPACITY_EXCEEDED", "Concurrent booking exhausted slot capacity", 409)
            slot.allocated_count += party_size
            if payload.isGirivalam:
                slot.girivalam_allocated += party_size
            else:
                slot.direct_allocated += party_size
            if has_senior or has_access:
                slot.senior_assistance_count += party_size
            if slot.allocated_count >= usable:
                slot.status = "FULL"
            db.add(
                SlotAllocation(
                    slot_id=slot.id,
                    booking_id=booking.id,
                    seats_reserved=party_size,
                    allocation_reason=decision.reason,
                )
            )

    # Issue primary opaque HMAC-signed QR token (expires end of slot date + 6h)
    expires_at = now + timedelta(hours=30)
    token_uid, opaque_payload = generate_opaque_qr_token(settings.jwt_secret)
    db.add(
        QRToken(
            booking_id=booking.id,
            member_id=None,
            token_uid=token_uid,
            opaque_payload=opaque_payload,
            status="ACTIVE",
            expires_at=expires_at,
        )
    )
    if payload.issueIndividualMemberQrs and created_members:
        for gm in created_members:
            m_uid, m_pay = generate_opaque_qr_token(settings.jwt_secret)
            db.add(
                QRToken(
                    booking_id=booking.id,
                    member_id=gm.id,
                    token_uid=m_uid,
                    opaque_payload=m_pay,
                    status="ACTIVE",
                    expires_at=expires_at,
                )
            )

    write_audit_log(
        db,
        actor_username=actor_username,
        actor_role=actor_role,
        event_type="BOOKING_CREATED",
        resource_type="BOOKING",
        resource_id=booking.booking_ref,
        outcome="SUCCESS" if decision.allocated else "CAPACITY_SHORTAGE",
        summary=f"Created {category.id} booking ({party_size} seats, girivalam={payload.isGirivalam}): {decision.allocation_status}",
        ip_address=ip_address,
    )
    db.commit()
    db.refresh(booking)
    return booking


def resolve_booking_and_qr(
    db: Session,
    *,
    qr_payload: str | None,
    booking_ref: str | None,
    settings: Settings,
) -> tuple[Booking, QRToken]:
    """Validate opaque QR signature or lookup by booking reference."""
    if qr_payload:
        valid_sig, token_uid = verify_opaque_qr_signature(qr_payload, settings.jwt_secret)
        if not valid_sig or not token_uid:
            raise DomainError("INVALID_QR_SIGNATURE", "QR signature invalid or tampered", 400)
        qr = db.query(QRToken).filter(QRToken.token_uid == token_uid).first()
        if not qr:
            raise DomainError("QR_NOT_FOUND", "QR token not registered in system", 404)
        booking = db.query(Booking).filter(Booking.id == qr.booking_id).first()
        if not booking:
            raise DomainError("BOOKING_NOT_FOUND", "Linked booking not found", 404)
        return booking, qr

    if booking_ref:
        booking = db.query(Booking).filter(Booking.booking_ref == booking_ref.strip().upper()).first()
        if not booking:
            raise DomainError("BOOKING_NOT_FOUND", "Booking reference not found", 404)
        qr = db.query(QRToken).filter(QRToken.booking_id == booking.id, QRToken.member_id.is_(None)).first()
        if not qr:
            raise DomainError("QR_NOT_FOUND", "QR token not found for booking", 404)
        return booking, qr

    raise DomainError("MISSING_IDENTIFIER", "Provide either qrPayload or bookingRef", 422)


def record_checkpoint_scan(
    db: Session,
    *,
    booking: Booking,
    checkpoint_id: str,
    staff_username: str,
    staff_role: str,
    sync_source: str,
    client_scan_id: str | None,
    scanned_at: datetime | None,
    notes: str | None,
    settings: Settings,
    ip_address: str = "127.0.0.1",
) -> dict:
    """Record a Girivalam checkpoint visit with duplicate-scan and offline-sync idempotency protection."""
    checkpoint = db.query(GirivalamCheckpoint).filter(GirivalamCheckpoint.id == checkpoint_id).first()
    if not checkpoint:
        raise DomainError("CHECKPOINT_NOT_FOUND", f"Checkpoint {checkpoint_id} does not exist", 404)

    if client_scan_id:
        existing_client = db.query(GirivalamScan).filter(GirivalamScan.client_scan_id == client_scan_id).first()
        if existing_client:
            return {"duplicate": True, "scanId": existing_client.id, "girivalamStatus": booking.girivalam_status}

    existing_cp = (
        db.query(GirivalamScan)
        .filter(GirivalamScan.booking_id == booking.id, GirivalamScan.checkpoint_id == checkpoint_id)
        .first()
    )
    if existing_cp:
        write_audit_log(
            db,
            actor_username=staff_username,
            actor_role=staff_role,
            event_type="GIRIVALAM_DUPLICATE_SCAN_REJECTED",
            resource_type="BOOKING",
            resource_id=booking.booking_ref,
            outcome="REJECTED",
            summary=f"Duplicate scan blocked at {checkpoint_id} for {booking.booking_ref}",
            ip_address=ip_address,
        )
        db.commit()
        raise DomainError("DUPLICATE_CHECKPOINT_SCAN", f"{checkpoint_id} already verified for {booking.booking_ref}", 409)

    scan_time = scanned_at or datetime.now(timezone.utc)
    scan = GirivalamScan(
        booking_id=booking.id,
        checkpoint_id=checkpoint_id,
        staff_username=staff_username,
        sync_source=sync_source,
        client_scan_id=client_scan_id,
        notes=notes,
        scanned_at=scan_time,
    )
    db.add(scan)

    if checkpoint_id == "G1" and booking.girivalam_status == "NOT_STARTED":
        booking.girivalam_status = "STARTED"
        if not booking.girivalam_start_time:
            booking.girivalam_start_time = scan_time
    elif checkpoint_id in ("G2", "G3"):
        booking.girivalam_status = "CHECKPOINT_VERIFIED"
    elif checkpoint_id == "G4":
        booking.girivalam_status = "COMPLETION_PENDING"
    elif checkpoint_id == "G5":
        booking.girivalam_status = "COMPLETED"
        booking.girivalam_expected_completion = scan_time
        # Dynamically check if completion happened after assigned slot end -> reallocate if needed
        if booking.assigned_slot_id:
            current_slot = db.query(TimeSlot).filter(TimeSlot.id == booking.assigned_slot_id).first()
            if current_slot:
                ready_dt = scan_time + timedelta(minutes=booking.rest_duration_min)
                slot_end_min = int(current_slot.end_time_hm.split(":")[0]) * 60 + int(current_slot.end_time_hm.split(":")[1])
                ready_min = ready_dt.hour * 60 + ready_dt.minute
                if ready_min > slot_end_min - 15:
                    # Reallocate cleanly to next feasible window
                    db_slots = (
                        db.query(TimeSlot)
                        .filter(TimeSlot.slot_date == current_slot.slot_date, TimeSlot.category_id == booking.category_id)
                        .all()
                    )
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
                    new_dec = select_optimal_slot(
                        AllocationRequest(
                            slot_date=current_slot.slot_date,
                            registered_at=scan_time,
                            party_size=booking.party_size,
                            category_id=booking.category_id,
                            is_girivalam=True,
                            girivalam_expected_completion=scan_time,
                            rest_duration_min=booking.rest_duration_min,
                            needs_senior_assistance=booking.senior_citizen_assistance,
                            needs_accessibility=booking.accessibility_assistance,
                            current_inner_zone_occupancy_pct=_inner_zone_rush_pct(db),
                        ),
                        candidates,
                    )
                    if new_dec.allocated and new_dec.slot_id and new_dec.slot_id != current_slot.id:
                        current_slot.allocated_count = max(0, current_slot.allocated_count - booking.party_size)
                        new_slot = db.query(TimeSlot).filter(TimeSlot.id == new_dec.slot_id).first()
                        if new_slot:
                            new_slot.allocated_count += booking.party_size
                            booking.assigned_slot_id = new_slot.id
                            booking.assigned_window_label = new_dec.window_label
                            booking.allocation_reason = f"Recalculated after G5 completion: {new_dec.reason}"

    write_audit_log(
        db,
        actor_username=staff_username,
        actor_role=staff_role,
        event_type="GIRIVALAM_CHECKPOINT_VERIFIED",
        resource_type="BOOKING",
        resource_id=booking.booking_ref,
        outcome="SUCCESS",
        summary=f"Verified {checkpoint_id} ({sync_source}) for {booking.booking_ref}; status={booking.girivalam_status}",
        ip_address=ip_address,
    )
    db.commit()
    return {
        "duplicate": False,
        "bookingRef": booking.booking_ref,
        "checkpointId": checkpoint_id,
        "girivalamStatus": booking.girivalam_status,
        "assignedWindowLabel": booking.assigned_window_label,
        "allocationReason": booking.allocation_reason,
    }


def verify_and_admit_qr(
    db: Session,
    *,
    booking: Booking,
    qr: QRToken,
    staff: AuthenticatedActor,
    gate_zone_id: str,
    assisted_admission: bool,
    override: bool,
    reason: str,
    commit_admission: bool,
    ip_address: str = "127.0.0.1",
) -> dict:
    """Validate QR token, check duplicate admission / expiry / early arrival, and optionally admit."""
    now = datetime.now(timezone.utc)
    expires_at = qr.expires_at if qr.expires_at.tzinfo else qr.expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now or qr.status == "EXPIRED":
        qr.status = "EXPIRED"
        booking.token_status = "EXPIRED"
        write_audit_log(
            db,
            actor_username=staff.username,
            actor_role=staff.role,
            event_type="QR_EXPIRED_REJECTED",
            resource_type="QR_TOKEN",
            resource_id=qr.token_uid,
            outcome="REJECTED",
            summary=f"Expired QR {qr.token_uid} rejected at gate {gate_zone_id}",
            ip_address=ip_address,
        )
        db.commit()
        raise DomainError("QR_EXPIRED", "QR token has expired", 409)

    existing_adm = db.query(AdmissionRecord).filter(AdmissionRecord.booking_id == booking.id).first()
    if existing_adm or qr.status == "ADMITTED" or booking.token_status == "ADMITTED":
        write_audit_log(
            db,
            actor_username=staff.username,
            actor_role=staff.role,
            event_type="QR_DUPLICATE_ADMISSION_BLOCKED",
            resource_type="BOOKING",
            resource_id=booking.booking_ref,
            outcome="REJECTED",
            summary=f"Duplicate gate admission attempt blocked for {booking.booking_ref}",
            ip_address=ip_address,
        )
        db.commit()
        raise DomainError("DUPLICATE_ADMISSION", f"Booking {booking.booking_ref} has already been admitted", 409)

    if booking.token_status in ("CANCELLED", "EXPIRED"):
        raise DomainError("TOKEN_INACTIVE", f"Token status is {booking.token_status}", 409)

    # Check if Girivalam devotee completed checkpoints (informational / soft check unless override)
    warnings: list[str] = []
    if booking.is_girivalam and booking.girivalam_status not in ("COMPLETED", "COMPLETION_PENDING"):
        warnings.append(f"Girivalam status is '{booking.girivalam_status}' (G5 completion not yet scanned).")

    if booking.allocation_status == "CAPACITY_SHORTAGE_PENDING" and not override:
        raise DomainError(
            "CAPACITY_SHORTAGE_UNAPPROVED",
            "Booking is pending due to capacity shortage; supervisor override required.",
            409,
        )

    if not commit_admission:
        qr.status = "VERIFIED"
        booking.token_status = "VERIFIED"
        write_audit_log(
            db,
            actor_username=staff.username,
            actor_role=staff.role,
            event_type="QR_VERIFIED",
            resource_type="BOOKING",
            resource_id=booking.booking_ref,
            outcome="SUCCESS",
            summary=f"Verified QR {qr.token_uid} for {booking.booking_ref} ({booking.category_id})",
            ip_address=ip_address,
        )
        db.commit()
        return {
            "verified": True,
            "admitted": False,
            "warnings": warnings,
            "booking": serialize_booking(db, booking, include_devotee_pii=False),
        }

    # Commit final gate admission transactionally
    if db.bind and db.bind.dialect.name == "sqlite":
        db.execute(text("BEGIN IMMEDIATE"))

    adm = AdmissionRecord(
        booking_id=booking.id,
        qr_token_id=qr.id,
        verified_by=staff.username,
        gate_zone_id=gate_zone_id,
        assisted_admission_used=assisted_admission or booking.senior_citizen_assistance or booking.accessibility_assistance,
        override_used=override,
        decision_reason=reason,
    )
    db.add(adm)
    qr.status = "ADMITTED"
    qr.used_at = now
    booking.token_status = "ADMITTED"

    write_audit_log(
        db,
        actor_username=staff.username,
        actor_role=staff.role,
        event_type="ADMISSION_OVERRIDDEN" if override else "ADMISSION_APPROVED",
        resource_type="BOOKING",
        resource_id=booking.booking_ref,
        outcome="SUCCESS",
        summary=f"Admitted {booking.booking_ref} ({booking.party_size} devotee(s)) at {gate_zone_id}: {reason}",
        ip_address=ip_address,
    )
    db.commit()
    return {
        "verified": True,
        "admitted": True,
        "warnings": warnings,
        "admissionId": adm.id,
        "booking": serialize_booking(db, booking, include_devotee_pii=False),
    }
