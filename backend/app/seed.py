from sqlalchemy.orm import Session
from app.config import Settings
from app.engines.admission_engine import ZoneSnapshotInput, recommend_admission
from app.engines.crowd_engine import evaluate_crowd_metrics
from app.engines.queue_engine import classify_queue_state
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
from app.security.rbac import Role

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


def seed_database(db: Session, settings: Settings) -> None:
    """Idempotently populate demo zones, baseline simulated readings, system health, and demo users."""
    if not settings.enable_demo_seed:
        return

    # 1. Seed Users (Demo Credentials from Settings/Env)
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

    # 2. Seed System Health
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

    # 3. Seed Zones & initial deterministic readings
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

        # Seed sample demo tokens (non-PII)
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

        # Seed one resolved historical demo incident so incident table is informative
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
