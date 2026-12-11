from datetime import date, datetime, time, timedelta, timezone
from sqlalchemy.orm import Session
from app.config import Settings
from app.engines.admission_engine import ZoneSnapshotInput, recommend_admission
from app.engines.crowd_engine import evaluate_crowd_metrics
from app.engines.queue_engine import classify_queue_state
from app.models.advanced import (
    DarshanCategory,
    GirivalamCheckpoint,
    PermissionModel,
    RitualSchedule,
    RoleModel,
    StaffUser,
    SystemSettings,
    TimeSlot,
)
from app.models.entities import (
    AdmissionDecision,
    CrowdReading,
    DevoteeToken,
    Incident,
    OperatorAction,
    QueueEvent,
    SystemHealth,
    User,
    Zone,
)
from app.security.passwords import hash_password
from app.security.rbac import Permission, Role

DEMO_ZONES = [
    {
        "id": "Z1",
        "code": "Z1",
        "name": "Outer Queue (Rajagopuram Holding)",
        "name_ta": "வெளி வரிசை (இராஜகோபுர மண்டலம்)",
        "description": "Outer 5th prakaram buffer & Girivalam devotee staging area (demo config)",
        "sequence_order": 1,
        "demo_capacity": 600,
        "warning_threshold_pct": 75.0,
        "critical_threshold_pct": 90.0,
        "base_service_rate_per_min": 28.0,
        "initial_occupancy": 210,
        "initial_entries": 24,
        "initial_exits": 22,
        "initial_speed": 0.85,
    },
    {
        "id": "Z2",
        "code": "Z2",
        "name": "Intermediate Queue (Outer Prakaram)",
        "name_ta": "இடைநிலை வரிசை (நான்காம் பிரகாரம்)",
        "description": "4th prakaram serpentine holding corridors (demo config)",
        "sequence_order": 2,
        "demo_capacity": 420,
        "warning_threshold_pct": 75.0,
        "critical_threshold_pct": 90.0,
        "base_service_rate_per_min": 25.0,
        "initial_occupancy": 165,
        "initial_entries": 22,
        "initial_exits": 21,
        "initial_speed": 0.78,
    },
    {
        "id": "Z3",
        "code": "Z3",
        "name": "Inner Queue (Mandapam Approach)",
        "name_ta": "உள் வரிசை (மண்டப அணுகல்)",
        "description": "3rd & 2nd prakaram pre-sanctum funnel (demo config)",
        "sequence_order": 3,
        "demo_capacity": 260,
        "warning_threshold_pct": 75.0,
        "critical_threshold_pct": 90.0,
        "base_service_rate_per_min": 22.0,
        "initial_occupancy": 115,
        "initial_entries": 21,
        "initial_exits": 20,
        "initial_speed": 0.65,
    },
    {
        "id": "Z4",
        "code": "Z4",
        "name": "Sanctum Approach (Garbhagriha Threshold)",
        "name_ta": "கருவறை அணுகல் (முதல் பிரகாரம்)",
        "description": "Final darshan threshold & exit clearance (demo config)",
        "sequence_order": 4,
        "demo_capacity": 140,
        "warning_threshold_pct": 75.0,
        "critical_threshold_pct": 90.0,
        "base_service_rate_per_min": 21.0,
        "initial_occupancy": 64,
        "initial_entries": 20,
        "initial_exits": 20,
        "initial_speed": 0.58,
    },
]

DEFAULT_CHECKPOINTS = [
    ("G1", "G1", "Checkpoint G1 — Journey Commencement", "சோதனைச் சாவடி G1 — கிரிவலத் தொடக்கம்", 1, "Configurable entry point near Rajagopuram / outer Girivalam start (Demo)"),
    ("G2", "G2", "Checkpoint G2 — Route Progress", "சோதனைச் சாவடி G2 — பாதை முன்னேற்றம்", 2, "Configurable southern/western stretch checkpoint (Demo)"),
    ("G3", "G3", "Checkpoint G3 — Intermediate Verification", "சோதனைச் சாவடி G3 — இடைநிலை சரிபார்ப்பு", 3, "Configurable mid-route rest & hydration point (Demo)"),
    ("G4", "G4", "Checkpoint G4 — Final Route Verification", "சோதனைச் சாவடி G4 — இறுதிப் பாதை சரிபார்ப்பு", 4, "Configurable northern approach checkpoint (Demo)"),
    ("G5", "G5", "Checkpoint G5 — Completion Confirmation", "சோதனைச் சாவடி G5 — கிரிவல நிறைவு உறுதிப்படுத்தல்", 5, "Configurable Girivalam completion & recovery staging point (Demo)"),
]


def ensure_slots_for_date(db: Session, target_date_str: str) -> None:
    """Create hourly demonstration time slots from configured open/close hours if absent."""
    existing = db.query(TimeSlot).filter(TimeSlot.slot_date == target_date_str).count()
    if existing > 0:
        return

    sys_cfg = db.query(SystemSettings).filter(SystemSettings.id == "temple_ops").first()
    open_hm = sys_cfg.temple_open_hm if sys_cfg else "05:30"
    close_hm = sys_cfg.temple_close_hm if sys_cfg else "20:30"
    dur = sys_cfg.slot_duration_minutes if sys_cfg else 60
    base_cap = sys_cfg.default_slot_capacity if sys_cfg else 180
    buf_pct = sys_cfg.safety_buffer_pct if sys_cfg else 15.0

    rituals = db.query(RitualSchedule).filter(RitualSchedule.is_active.is_(True), RitualSchedule.affects_darshan_admission.is_(True)).all()
    categories = db.query(DarshanCategory).filter(DarshanCategory.is_active.is_(True)).all()

    base_d = date.fromisoformat(target_date_str)
    oh, om = [int(x) for x in open_hm.split(":")]
    ch, cm = [int(x) for x in close_hm.split(":")]
    cursor = datetime.combine(base_d, time(oh, om), tzinfo=timezone.utc)
    end_dt = datetime.combine(base_d, time(ch, cm), tzinfo=timezone.utc)

    while cursor + timedelta(minutes=dur) <= end_dt:
        slot_start = cursor.strftime("%H:%M")
        slot_end = (cursor + timedelta(minutes=dur)).strftime("%H:%M")
        is_paused = any(
            not (slot_end <= r.start_time_hm or slot_start >= r.end_time_hm)
            for r in rituals
        )
        for cat in categories:
            cat_cap = max(20, int(round(base_cap * (cat.daily_demo_quota_pct / 100.0))))
            buf_seats = max(4, int(round(cat_cap * (buf_pct / 100.0))))
            db.add(
                TimeSlot(
                    slot_date=target_date_str,
                    start_time_hm=slot_start,
                    end_time_hm=slot_end,
                    category_id=cat.id,
                    configured_capacity=cat_cap,
                    safety_buffer_seats=buf_seats,
                    is_ritual_paused=is_paused,
                    status="RITUAL_PAUSED" if is_paused else "OPEN",
                )
            )
        cursor += timedelta(minutes=dur)
    db.flush()


def seed_database(db: Session, settings: Settings) -> None:
    """Idempotently populate demo zones, roles, 8 staff accounts, categories, slots, and checkpoints."""
    if not settings.enable_demo_seed:
        return

    # 1. Roles & Permissions tables
    for role in Role:
        if not db.query(RoleModel).filter(RoleModel.id == role.value).first():
            db.add(RoleModel(id=role.value, name=role.value, description=f"ARUNA FLOW role {role.value}"))
    for perm in Permission:
        if not db.query(PermissionModel).filter(PermissionModel.id == perm.value).first():
            db.add(PermissionModel(id=perm.value, description=f"Permission {perm.value}"))
    db.flush()

    # 2. Legacy users (backward compatibility)
    demo_users = [
        ("admin_demo", "Temple Control Admin (Demo)", Role.ADMIN.value, settings.demo_admin_password),
        ("operator_demo", "Queue Gate Operator (Demo)", Role.OPERATOR.value, settings.demo_operator_password),
        ("supervisor_demo", "Safety Supervisor (Demo)", Role.SUPERVISOR.value, settings.demo_supervisor_password),
        ("reviewer_demo", "HR&CE Government Reviewer (Read-Only)", Role.GOV_REVIEWER.value, settings.demo_reviewer_password),
    ]
    for username, display_name, role, raw_pw in demo_users:
        if not db.query(User).filter(User.username == username).first():
            db.add(
                User(
                    username=username,
                    display_name=display_name,
                    role=role,
                    password_hash=hash_password(raw_pw),
                    is_active=True,
                )
            )

    # 3. Dedicated 8 Staff Accounts in staff_users
    staff_seed = [
        ("temple_admin", "Temple Administrator (Demo)", Role.TEMPLE_ADMIN.value, None, settings.demo_admin_password),
        ("reg_clerk", "Temple Registration Employee (Demo)", Role.REGISTRATION_CLERK.value, None, settings.demo_operator_password),
        ("gate_verifier", "Darshan Gate Verification Employee (Demo)", Role.GATE_VERIFIER.value, "Z1", settings.demo_operator_password),
        ("girivalam_officer", "Girivalam Checkpoint Officer (Demo)", Role.GIRIVALAM_OFFICER.value, "G1", settings.demo_operator_password),
        ("queue_supervisor", "Queue Management Supervisor (Demo)", Role.QUEUE_SUPERVISOR.value, None, settings.demo_supervisor_password),
        ("police_safety", "Police Crowd Safety Officer (Demo)", Role.POLICE_SAFETY_OFFICER.value, None, settings.demo_operator_password),
        ("emergency_sup", "Emergency Response Supervisor (Demo)", Role.EMERGENCY_SUPERVISOR.value, None, settings.demo_supervisor_password),
        ("govt_reviewer", "Government Read-Only Reviewer (Demo)", Role.GOV_REVIEWER.value, None, settings.demo_reviewer_password),
    ]
    for uname, dname, r_id, chk, pw in staff_seed:
        if not db.query(StaffUser).filter(StaffUser.username == uname).first():
            db.add(
                StaffUser(
                    username=uname,
                    display_name=dname,
                    role_id=r_id,
                    assigned_checkpoint_id=chk,
                    password_hash=hash_password(pw),
                    is_active=True,
                )
            )

    # 4. System Settings, Ritual Schedule & Darshan Categories
    if not db.query(SystemSettings).filter(SystemSettings.id == "temple_ops").first():
        db.add(
            SystemSettings(
                id="temple_ops",
                temple_open_hm="05:30",
                temple_close_hm="20:30",
                slot_duration_minutes=60,
                default_slot_capacity=180,
                safety_buffer_pct=15.0,
                admission_batch_size=30,
                senior_citizen_min_age=60,
                is_demo_config=True,
            )
        )

    if db.query(RitualSchedule).count() == 0:
        db.add(
            RitualSchedule(
                name="Midday Temple Closure / Uchikala Pooja (Configurable Demo)",
                name_ta="மதிய உச்சிகால பூஜை / நடை சாத்துதல் (மாதிரி)",
                start_time_hm="12:30",
                end_time_hm="15:30",
                affects_darshan_admission=True,
                notes="Illustrative configurable break; verify actual seasonal timings with HR&CE.",
            )
        )

    if not db.query(DarshanCategory).filter(DarshanCategory.id == "GENERAL").first():
        db.add(
            DarshanCategory(
                id="GENERAL",
                code="GENERAL",
                name="General Darshan (Free)",
                name_ta="பொது தரிசனம் (இலவசம்)",
                fee_inr=0,
                requires_payment_verification=False,
                separate_lane_enabled=False,
                daily_demo_quota_pct=80.0,
                description="Free capacity-based registration with QR token and dynamic reporting window.",
            )
        )
    if not db.query(DarshanCategory).filter(DarshanCategory.id == "SPECIAL_50").first():
        db.add(
            DarshanCategory(
                id="SPECIAL_50",
                code="SPECIAL_50",
                name="Special Entry Darshan (₹50 Category — Demo)",
                name_ta="சிறப்பு தரிசனம் (₹50 பிரிவு — மாதிரி)",
                fee_inr=50,
                requires_payment_verification=True,
                separate_lane_enabled=False,
                daily_demo_quota_pct=20.0,
                description="Separate demo token category reflecting existing ₹50 option; subject to official temple verification.",
            )
        )

    # 5. Girivalam Checkpoints G1..G5
    for cid, code, name, name_ta, seq, note in DEFAULT_CHECKPOINTS:
        if not db.query(GirivalamCheckpoint).filter(GirivalamCheckpoint.id == cid).first():
            db.add(
                GirivalamCheckpoint(
                    id=cid,
                    code=code,
                    name=name,
                    name_ta=name_ta,
                    sequence_order=seq,
                    configurable_location_note=note,
                )
            )
    db.flush()

    # Ensure today's time slots exist
    today_str = datetime.now(timezone.utc).date().isoformat()
    ensure_slots_for_date(db, today_str)

    # 6. System Health & Zones (existing logic preserved)
    if not db.query(SystemHealth).filter(SystemHealth.id == "core").first():
        db.add(
            SystemHealth(
                id="core",
                component_name="ARUNA FLOW Edge & Telemetry Bus (Simulated)",
                status="HEALTHY",
                network_ok=True,
                sensor_feed_ok=True,
                manual_fallback_active=False,
                details="Simulated zone counters & WebSocket stream nominal.",
            )
        )

    created_zones = False
    snapshots: list[ZoneSnapshotInput] = []
    for cfg in DEMO_ZONES:
        zone = db.query(Zone).filter(Zone.id == cfg["id"]).first()
        if not zone:
            created_zones = True
            zone = Zone(
                id=cfg["id"],
                code=cfg["code"],
                name=cfg["name"],
                name_ta=cfg["name_ta"],
                description=cfg["description"],
                sequence_order=cfg["sequence_order"],
                demo_capacity=cfg["demo_capacity"],
                warning_threshold_pct=cfg["warning_threshold_pct"],
                critical_threshold_pct=cfg["critical_threshold_pct"],
                base_service_rate_per_min=cfg["base_service_rate_per_min"],
            )
            db.add(zone)
            db.flush()

            metrics = evaluate_crowd_metrics(
                zone_id=zone.id,
                occupancy=cfg["initial_occupancy"],
                capacity=zone.demo_capacity,
                entries=cfg["initial_entries"],
                exits=cfg["initial_exits"],
                movement_speed_mps=cfg["initial_speed"],
                service_rate_per_min=zone.base_service_rate_per_min,
            )
            diagnosis = classify_queue_state(
                zone_id=zone.id,
                occupancy=metrics.occupancy,
                entries=metrics.entries,
                exits=metrics.exits,
                flow_ratio=metrics.flow_ratio,
                movement_speed_mps=metrics.movement_speed_mps,
                sensor_ok=True,
                planned_ritual_pause=False,
                stoppage_duration_seconds=0,
                stoppage_window_seconds=settings.stoppage_window_seconds,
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
                    source_mode="SIMULATED",
                )
            )
            db.add(
                QueueEvent(
                    zone_id=zone.id,
                    queue_state=diagnosis.queue_state,
                    cause_classification=diagnosis.cause_classification,
                    window_seconds=settings.stoppage_window_seconds,
                )
            )
            snapshots.append(
                ZoneSnapshotInput(
                    zone_id=zone.id,
                    sequence_order=zone.sequence_order,
                    occupancy_pct=metrics.occupancy_pct,
                    net_accumulation=metrics.net_accumulation,
                    queue_state=diagnosis.queue_state,
                    sensor_ok=True,
                )
            )

    if created_zones and snapshots:
        for i, snap in enumerate(snapshots):
            guidance = recommend_admission(
                target_zone=snap,
                downstream_zones=snapshots[i + 1 :],
                network_ok=True,
            )
            db.add(
                AdmissionDecision(
                    zone_id=snap.zone_id,
                    recommended_action=guidance.recommended_action,
                    reason=guidance.reason,
                    downstream_zone_id=guidance.downstream_zone_id,
                    operator_decision="APPROVED",
                    resulting_state="DEMO_BASELINE_ACTIVE",
                )
            )

        sample_tokens = [
            ("DEMO-0101", "Senior Devotee Party", 2, "ta", True, "Completed ~06:30 AM", "Z1", "WAITING", 28),
            ("DEMO-0102", "Family Group", 4, "en", False, "Not walking Girivalam", "Z2", "REPORT_NOW", 18),
        ]
        for tnum, label, size, lang, access, giri, zid, status, wait in sample_tokens:
            db.add(
                DevoteeToken(
                    token_number=tnum,
                    display_label=label,
                    party_size=size,
                    preferred_language=lang,
                    needs_accessibility=access,
                    girivalam_completed_window=giri,
                    assigned_zone_id=zid,
                    status=status,
                    estimated_wait_minutes=wait,
                )
            )

        db.add(
            Incident(
                incident_code="INC-DEMO-001",
                zone_id="Z3",
                category="QUEUE_STOPPAGE",
                severity="MEDIUM",
                status="RESOLVED",
                title="Simulated Inner Corridor Slowdown Drill",
                description="Historical demonstration drill verifying operator acknowledgement and upstream pacing.",
                action_history_json='[{"action":"CREATED","actor":"system_seed"},{"action":"RESOLVED","actor":"supervisor_demo"}]',
                acknowledged_by="supervisor_demo",
                resolved_by="supervisor_demo",
            )
        )

        db.add(
            OperatorAction(
                actor_id="system_seed",
                actor_role="SYSTEM",
                action_type="DEMO_ENVIRONMENT_INITIALIZED",
                target_type="SYSTEM",
                target_id="core",
                summary="Initialized ARUNA FLOW zero-budget demonstration state (all data simulated).",
            )
        )

    db.commit()
