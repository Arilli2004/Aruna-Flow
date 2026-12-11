import csv
import io
import json
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.config import Settings
from app.engines.admission_engine import ZoneSnapshotInput, recommend_admission
from app.engines.alert_engine import evaluate_zone_alerts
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
    Zone,
)


class DomainError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


def record_audit_action(
    db: Session,
    *,
    actor_id: str,
    actor_role: str,
    action_type: str,
    target_type: str,
    target_id: str,
    summary: str,
    metadata: dict | None = None,
    ip_address: str = "127.0.0.1",
) -> OperatorAction:
    entry = OperatorAction(
        actor_id=actor_id,
        actor_role=actor_role,
        action_type=action_type,
        target_type=target_type,
        target_id=target_id,
        summary=summary,
        metadata_json=json.dumps(metadata or {}),
        ip_address=ip_address,
    )
    db.add(entry)
    return entry


def get_system_health(db: Session) -> SystemHealth:
    health = db.query(SystemHealth).filter(SystemHealth.id == "core").first()
    if not health:
        health = SystemHealth(id="core", component_name="ARUNA FLOW Telemetry Bus", status="HEALTHY")
        db.add(health)
        db.commit()
        db.refresh(health)
    return health


def get_zone_live_statuses(db: Session) -> list[dict]:
    zones = db.query(Zone).order_by(Zone.sequence_order.asc()).all()
    health = get_system_health(db)
    open_incidents = db.query(Incident).filter(Incident.status != "RESOLVED").all()

    results = []
    for z in zones:
        latest_r = (
            db.query(CrowdReading)
            .filter(CrowdReading.zone_id == z.id)
            .order_by(desc(CrowdReading.recorded_at))
            .first()
        )
        latest_q = (
            db.query(QueueEvent)
            .filter(QueueEvent.zone_id == z.id)
            .order_by(desc(QueueEvent.detected_at))
            .first()
        )
        latest_a = (
            db.query(AdmissionDecision)
            .filter(AdmissionDecision.zone_id == z.id)
            .order_by(desc(AdmissionDecision.recommended_at))
            .first()
        )
        zone_alerts = [inc for inc in open_incidents if inc.zone_id == z.id]

        occ = latest_r.occupancy if latest_r else 0
        occ_pct = round((occ / z.demo_capacity) * 100.0, 1) if z.demo_capacity > 0 else 0.0
        est_wait = max(1, int(round(occ / max(z.base_service_rate_per_min, 2.0)))) if occ > 0 else 0
        if z.planned_ritual_pause:
            est_wait += 15

        results.append(
            {
                "id": z.id,
                "code": z.code,
                "name": z.name,
                "nameTa": z.name_ta,
                "description": z.description,
                "sequenceOrder": z.sequence_order,
                "demoCapacity": z.demo_capacity,
                "warningThresholdPct": z.warning_threshold_pct,
                "criticalThresholdPct": z.critical_threshold_pct,
                "baseServiceRatePerMin": z.base_service_rate_per_min,
                "isManualFallback": z.is_manual_fallback,
                "plannedRitualPause": z.planned_ritual_pause,
                "occupancy": occ,
                "occupancyPct": occ_pct,
                "entryCount": latest_r.entry_count if latest_r else 0,
                "exitCount": latest_r.exit_count if latest_r else 0,
                "netAccumulation": latest_r.net_accumulation if latest_r else 0,
                "flowRatio": latest_r.flow_ratio if latest_r else 0.0,
                "movementSpeedMps": latest_r.movement_speed_mps if latest_r else 0.0,
                "estimatedWaitMinutes": est_wait,
                "queueState": latest_q.queue_state if latest_q else "NORMAL",
                "causeClassification": latest_q.cause_classification if latest_q else "STEADY_FLOW",
                "recommendedAction": latest_a.recommended_action if latest_a else "CONTINUE",
                "recommendationReason": latest_a.reason if latest_a else "Nominal flow capacity.",
                "sensorOk": (latest_r.sensor_ok if latest_r else True) and health.sensor_feed_ok,
                "sourceMode": latest_r.source_mode if latest_r else "SIMULATED",
                "activeAlertsCount": len(zone_alerts),
                "recordedAt": (latest_r.recorded_at if latest_r else z.updated_at).isoformat(),
            }
        )
    return results


def recompute_recommendations_and_alerts(db: Session, settings: Settings) -> None:
    """Re-evaluate queue diagnoses, downstream-aware recommendations, and deduplicated alerts."""
    zones = db.query(Zone).order_by(Zone.sequence_order.asc()).all()
    health = get_system_health(db)
    open_incidents = db.query(Incident).filter(Incident.status != "RESOLVED").all()

    snapshots: list[ZoneSnapshotInput] = []
    for z in zones:
        latest_r = (
            db.query(CrowdReading)
            .filter(CrowdReading.zone_id == z.id)
            .order_by(desc(CrowdReading.recorded_at))
            .first()
        )
        if not latest_r:
            continue

        metrics = evaluate_crowd_metrics(
            zone_id=z.id,
            occupancy=latest_r.occupancy,
            capacity=z.demo_capacity,
            entries=latest_r.entry_count,
            exits=latest_r.exit_count,
            movement_speed_mps=latest_r.movement_speed_mps,
            service_rate_per_min=z.base_service_rate_per_min,
            planned_ritual_pause=z.planned_ritual_pause,
        )
        sensor_effective = latest_r.sensor_ok and (health.sensor_feed_ok or z.is_manual_fallback)
        stop_secs = 120 if (latest_r.exit_count == 0 and latest_r.movement_speed_mps < 0.1 and latest_r.occupancy > 0) else 0
        diag = classify_queue_state(
            zone_id=z.id,
            occupancy=metrics.occupancy,
            entries=metrics.entries,
            exits=metrics.exits,
            flow_ratio=metrics.flow_ratio,
            movement_speed_mps=metrics.movement_speed_mps,
            sensor_ok=sensor_effective,
            planned_ritual_pause=z.planned_ritual_pause,
            stoppage_duration_seconds=stop_secs,
            stoppage_window_seconds=settings.stoppage_window_seconds,
        )
        db.add(
            QueueEvent(
                zone_id=z.id,
                queue_state=diag.queue_state,
                cause_classification=diag.cause_classification,
                window_seconds=settings.stoppage_window_seconds,
            )
        )

        # Deduplicated alert generation
        candidates = evaluate_zone_alerts(
            zone_id=z.id,
            occupancy_pct=metrics.occupancy_pct,
            net_accumulation=metrics.net_accumulation,
            queue_state=diag.queue_state,
            sensor_ok=sensor_effective,
            network_ok=health.network_ok,
            critical_threshold_pct=z.critical_threshold_pct,
        )
        for cand in candidates:
            existing = next(
                (inc for inc in open_incidents if inc.zone_id == cand.zone_id and inc.category == cand.category),
                None,
            )
            if not existing:
                inc = Incident(
                    incident_code=f"INC-{uuid4().hex[:6].upper()}",
                    zone_id=cand.zone_id,
                    category=cand.category,
                    severity=cand.severity,
                    status="OPEN",
                    title=cand.title,
                    description=cand.description,
                    action_history_json=json.dumps(
                        [{"action": "AUTO_DETECTED", "at": datetime.now(timezone.utc).isoformat()}]
                    ),
                )
                db.add(inc)
                db.flush()
                open_incidents.append(inc)

        has_emergency = any(
            inc.zone_id == z.id and inc.category in ("EMERGENCY", "PERSON_FALL")
            for inc in open_incidents
        )
        snapshots.append(
            ZoneSnapshotInput(
                zone_id=z.id,
                sequence_order=z.sequence_order,
                occupancy_pct=metrics.occupancy_pct,
                net_accumulation=metrics.net_accumulation,
                queue_state=diag.queue_state,
                sensor_ok=sensor_effective,
                has_active_emergency=has_emergency,
            )
        )

    for idx, snap in enumerate(snapshots):
        zone_cfg = next(z for z in zones if z.id == snap.zone_id)
        guidance = recommend_admission(
            target_zone=snap,
            downstream_zones=snapshots[idx + 1 :],
            network_ok=health.network_ok,
            warning_threshold_pct=zone_cfg.warning_threshold_pct,
            critical_threshold_pct=zone_cfg.critical_threshold_pct,
        )
        latest_dec = (
            db.query(AdmissionDecision)
            .filter(AdmissionDecision.zone_id == snap.zone_id)
            .order_by(desc(AdmissionDecision.recommended_at))
            .first()
        )
        if (
            not latest_dec
            or latest_dec.recommended_action != guidance.recommended_action
            or latest_dec.reason != guidance.reason
        ):
            db.add(
                AdmissionDecision(
                    zone_id=snap.zone_id,
                    recommended_action=guidance.recommended_action,
                    reason=guidance.reason,
                    downstream_zone_id=guidance.downstream_zone_id,
                    operator_decision="PENDING",
                    resulting_state="AWAITING_HUMAN_REVIEW",
                )
            )
    db.commit()


def build_token_instructions(status: str, zone_id: str, wait_min: int, needs_accessibility: bool) -> tuple[str, str]:
    acc_en = " Wheelchair/senior volunteer desk is available at East Rajagopuram Ramp." if needs_accessibility else ""
    acc_ta = " முதியோர் மற்றும் மாற்றுத்திறனாளி உதவி மையம் கிழக்கு இராஜகோபுர சாய்வில் உள்ளது." if needs_accessibility else ""
    messages = {
        "REGISTERED": (
            f"Demo token registered for Zone {zone_id}. Estimated wait ~{wait_min} min (Simulated).{acc_en}",
            f"மண்டலம் {zone_id}-க்கு மாதிரி டோக்கன் பதிவு செய்யப்பட்டது. தோராய காத்திருப்பு ~{wait_min} நிமிடம் (மாதிரி).{acc_ta}",
        ),
        "WAITING": (
            f"Please wait comfortably in shaded outer Zone {zone_id} until REPORT NOW appears. Estimated wait ~{wait_min} min.{acc_en}",
            f"REPORT NOW அறிவிப்பு வரும் வரை நிழலான வெளி மண்டலம் {zone_id}-ல் அமைதியாகக் காத்திருக்கவும். தோராய நேரம் ~{wait_min} நிமிடம்.{acc_ta}",
        ),
        "REPORT_NOW": (
            f"Please proceed calmly to Zone {zone_id} entry gate and follow volunteer instructions.{acc_en}",
            f"மண்டலம் {zone_id} நுழைவு வாயிலுக்கு அமைதியாகச் சென்று தன்னார்வலர் வழிகாட்டுதலைப் பின்பற்றவும்.{acc_ta}",
        ),
        "ADMITTED": (
            "Entered temple darshan queue. Phones are not permitted inside; follow public display boards.",
            "தரிசன வரிசையில் அனுமதிக்கப்பட்டது. கோவிலுக்குள் கைபேசி அனுமதி இல்லை; தகவல் பலகைகளைப் பார்க்கவும்.",
        ),
        "COMPLETED": (
            "Demo darshan cycle completed. May your visit be peaceful.",
            "மாதிரி தரிசன சுழற்சி நிறைவடைந்தது. உங்கள் பயணம் அமைதியாக அமையட்டும்.",
        ),
        "CANCELLED": (
            "Demo token cancelled. You may request a fresh demo slot or use physical counters.",
            "மாதிரி டோக்கன் ரத்து செய்யப்பட்டது. புதிய டோக்கன் அல்லது நேரடி கவுண்டரைப் பயன்படுத்தலாம்.",
        ),
    }
    return messages.get(status, messages["REGISTERED"])


def export_readings_csv(db: Session, limit: int = 300) -> str:
    rows = (
        db.query(CrowdReading)
        .order_by(desc(CrowdReading.recorded_at))
        .limit(limit)
        .all()
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "reading_id",
            "zone_id",
            "occupancy_simulated",
            "entry_count",
            "exit_count",
            "net_accumulation",
            "flow_ratio",
            "movement_speed_mps",
            "sensor_ok",
            "source_mode",
            "recorded_at_utc",
        ]
    )
    for r in rows:
        writer.writerow(
            [
                r.id,
                r.zone_id,
                r.occupancy,
                r.entry_count,
                r.exit_count,
                r.net_accumulation,
                r.flow_ratio,
                r.movement_speed_mps,
                r.sensor_ok,
                r.source_mode,
                r.recorded_at.isoformat(),
            ]
        )
    return buf.getvalue()
