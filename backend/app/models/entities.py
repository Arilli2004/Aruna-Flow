from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:12]}"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("usr"))
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class Zone(Base):
    __tablename__ = "zones"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)  # Z1..Z4
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    sequence_order: Mapped[int] = mapped_column(Integer, nullable=False)
    demo_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    warning_threshold_pct: Mapped[float] = mapped_column(Float, default=75.0, nullable=False)
    critical_threshold_pct: Mapped[float] = mapped_column(Float, default=90.0, nullable=False)
    base_service_rate_per_min: Mapped[float] = mapped_column(Float, default=24.0, nullable=False)
    is_manual_fallback: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    planned_ritual_pause: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    readings: Mapped[list["CrowdReading"]] = relationship(back_populates="zone", cascade="all, delete-orphan")


class CrowdReading(Base):
    __tablename__ = "crowd_readings"
    __table_args__ = (
        Index("idx_crowd_readings_zone_time", "zone_id", "recorded_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("rdg"))
    zone_id: Mapped[str] = mapped_column(String(16), ForeignKey("zones.id", ondelete="CASCADE"), nullable=False)
    occupancy: Mapped[int] = mapped_column(Integer, nullable=False)
    entry_count: Mapped[int] = mapped_column(Integer, nullable=False)
    exit_count: Mapped[int] = mapped_column(Integer, nullable=False)
    net_accumulation: Mapped[int] = mapped_column(Integer, nullable=False)
    flow_ratio: Mapped[float] = mapped_column(Float, nullable=False)
    movement_speed_mps: Mapped[float] = mapped_column(Float, nullable=False)
    sensor_ok: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    source_mode: Mapped[str] = mapped_column(String(24), default="SIMULATED", nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    zone: Mapped[Zone] = relationship(back_populates="readings")


class QueueEvent(Base):
    __tablename__ = "queue_events"
    __table_args__ = (
        Index("idx_queue_events_zone_time", "zone_id", "detected_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("qev"))
    zone_id: Mapped[str] = mapped_column(String(16), ForeignKey("zones.id", ondelete="CASCADE"), nullable=False)
    queue_state: Mapped[str] = mapped_column(String(32), nullable=False)
    cause_classification: Mapped[str] = mapped_column(String(64), nullable=False)
    window_seconds: Mapped[int] = mapped_column(Integer, default=90, nullable=False)
    details_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class AdmissionDecision(Base):
    __tablename__ = "admission_decisions"
    __table_args__ = (
        Index("idx_admission_zone_time", "zone_id", "recommended_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("adm"))
    zone_id: Mapped[str] = mapped_column(String(16), ForeignKey("zones.id", ondelete="CASCADE"), nullable=False)
    recommended_action: Mapped[str] = mapped_column(String(24), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    downstream_zone_id: Mapped[str | None] = mapped_column(String(16), nullable=True)
    operator_decision: Mapped[str] = mapped_column(String(24), default="PENDING", nullable=False)
    operator_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("users.id"), nullable=True)
    operator_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    resulting_state: Mapped[str] = mapped_column(String(64), default="AWAITING_REVIEW", nullable=False)
    recommended_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class DevoteeToken(Base):
    __tablename__ = "devotee_tokens"
    __table_args__ = (
        Index("idx_tokens_status_created", "status", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("tkn"))
    token_number: Mapped[str] = mapped_column(String(24), unique=True, nullable=False, index=True)
    display_label: Mapped[str] = mapped_column(String(80), default="Devotee Party", nullable=False)
    party_size: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    needs_accessibility: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    girivalam_completed_window: Mapped[str | None] = mapped_column(String(48), nullable=True)
    assigned_zone_id: Mapped[str] = mapped_column(String(16), ForeignKey("zones.id"), default="Z1", nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="REGISTERED", nullable=False)
    estimated_wait_minutes: Mapped[int] = mapped_column(Integer, default=35, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class Incident(Base):
    __tablename__ = "incidents"
    __table_args__ = (
        Index("idx_incidents_status_severity", "status", "severity"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("inc"))
    incident_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    zone_id: Mapped[str] = mapped_column(String(16), ForeignKey("zones.id", ondelete="CASCADE"), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    severity: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="OPEN", nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    action_history_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    acknowledged_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class OperatorAction(Base):
    __tablename__ = "operator_actions"
    __table_args__ = (
        Index("idx_operator_actions_created", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("aud"))
    actor_id: Mapped[str] = mapped_column(String(64), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(32), nullable=False)
    action_type: Mapped[str] = mapped_column(String(48), nullable=False)
    target_type: Mapped[str] = mapped_column(String(32), nullable=False)
    target_id: Mapped[str] = mapped_column(String(64), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    ip_address: Mapped[str] = mapped_column(String(64), default="127.0.0.1", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("sim"))
    scenario_name: Mapped[str] = mapped_column(String(64), nullable=False)
    mode: Mapped[str] = mapped_column(String(24), nullable=False)  # SINGLE or COMPARISON
    params_json: Mapped[str] = mapped_column(Text, nullable=False)
    baseline_summary_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    aruna_summary_json: Mapped[str] = mapped_column(Text, nullable=False)
    timeseries_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_by: Mapped[str] = mapped_column(String(64), default="anonymous_demo", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class SystemHealth(Base):
    __tablename__ = "system_health"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    component_name: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="HEALTHY", nullable=False)
    network_ok: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sensor_feed_ok: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    manual_fallback_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_heartbeat_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    details: Mapped[str] = mapped_column(String(255), default="All simulated feeds operational", nullable=False)
