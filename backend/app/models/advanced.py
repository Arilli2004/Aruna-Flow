from datetime import datetime
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.entities import new_id, utc_now


class RoleModel(Base):
    __tablename__ = "roles"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class PermissionModel(Base):
    __tablename__ = "permissions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    description: Mapped[str] = mapped_column(String(255), nullable=False)


class StaffUser(Base):
    __tablename__ = "staff_users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("stf"))
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role_id: Mapped[str] = mapped_column(String(32), ForeignKey("roles.id"), nullable=False)
    assigned_checkpoint_id: Mapped[str | None] = mapped_column(String(16), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class DevoteeAccount(Base):
    __tablename__ = "devotees"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("dev"))
    mobile_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    needs_accessibility: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    accessibility_notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    emergency_contact: Mapped[str | None] = mapped_column(String(32), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class DarshanCategory(Base):
    __tablename__ = "darshan_categories"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)  # GENERAL, SPECIAL_50
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(160), nullable=False)
    fee_inr: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    requires_payment_verification: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    separate_lane_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    daily_demo_quota_pct: Mapped[float] = mapped_column(Float, default=80.0, nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class RitualSchedule(Base):
    __tablename__ = "ritual_schedules"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("rit"))
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(160), nullable=False)
    start_time_hm: Mapped[str] = mapped_column(String(8), nullable=False)  # "12:30"
    end_time_hm: Mapped[str] = mapped_column(String(8), nullable=False)    # "15:30"
    affects_darshan_admission: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[str] = mapped_column(String(255), default="Configured temple ritual window", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SystemSettings(Base):
    __tablename__ = "system_settings"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)  # "temple_ops"
    temple_open_hm: Mapped[str] = mapped_column(String(8), default="05:30", nullable=False)
    temple_close_hm: Mapped[str] = mapped_column(String(8), default="20:30", nullable=False)
    slot_duration_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    default_slot_capacity: Mapped[int] = mapped_column(Integer, default=180, nullable=False)
    safety_buffer_pct: Mapped[float] = mapped_column(Float, default=15.0, nullable=False)
    admission_batch_size: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    senior_citizen_min_age: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    is_demo_config: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class TimeSlot(Base):
    __tablename__ = "time_slots"
    __table_args__ = (
        UniqueConstraint("slot_date", "start_time_hm", "category_id", name="uq_slot_date_time_cat"),
        Index("idx_time_slots_date_start", "slot_date", "start_time_hm"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("slt"))
    slot_date: Mapped[str] = mapped_column(String(16), nullable=False)  # YYYY-MM-DD
    start_time_hm: Mapped[str] = mapped_column(String(8), nullable=False)
    end_time_hm: Mapped[str] = mapped_column(String(8), nullable=False)
    category_id: Mapped[str] = mapped_column(String(32), ForeignKey("darshan_categories.id"), nullable=False)
    configured_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    safety_buffer_seats: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    allocated_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    girivalam_allocated: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    direct_allocated: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    senior_assistance_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_ritual_paused: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="OPEN", nullable=False)  # OPEN, FULL, RITUAL_PAUSED, CLOSED


class DevoteeGroup(Base):
    __tablename__ = "devotee_groups"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("grp"))
    leader_devotee_id: Mapped[str] = mapped_column(String(32), ForeignKey("devotees.id"), nullable=False)
    group_type: Mapped[str] = mapped_column(String(24), nullable=False)  # INDIVIDUAL, FAMILY, GROUP
    total_members: Mapped[int] = mapped_column(Integer, nullable=False)
    has_senior_citizen: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    has_accessibility_need: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    caregiver_linked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    members: Mapped[list["GroupMember"]] = relationship(back_populates="group", cascade="all, delete-orphan")


class GroupMember(Base):
    __tablename__ = "group_members"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("mem"))
    group_id: Mapped[str] = mapped_column(String(32), ForeignKey("devotee_groups.id", ondelete="CASCADE"), nullable=False)
    member_name: Mapped[str] = mapped_column(String(120), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    age_category: Mapped[str] = mapped_column(String(24), nullable=False)  # CHILD, ADULT, SENIOR
    needs_accessibility: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    guardian_name: Mapped[str | None] = mapped_column(String(120), nullable=True)

    group: Mapped[DevoteeGroup] = relationship(back_populates="members")


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        Index("idx_bookings_devotee_created", "devotee_id", "created_at"),
        Index("idx_bookings_status", "token_status"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("bkg"))
    booking_ref: Mapped[str] = mapped_column(String(24), unique=True, nullable=False, index=True)
    devotee_id: Mapped[str] = mapped_column(String(32), ForeignKey("devotees.id"), nullable=False)
    group_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("devotee_groups.id"), nullable=True)
    category_id: Mapped[str] = mapped_column(String(32), ForeignKey("darshan_categories.id"), nullable=False)
    party_size: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)

    # Girivalam journey fields
    is_girivalam: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    girivalam_start_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    girivalam_est_duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    girivalam_expected_completion: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rest_duration_min: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    girivalam_status: Mapped[str] = mapped_column(String(32), default="NOT_STARTED", nullable=False)

    # Accessibility & category compliance
    senior_citizen_assistance: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    accessibility_assistance: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    accessibility_details: Mapped[str | None] = mapped_column(String(255), nullable=True)
    payment_verification_status: Mapped[str] = mapped_column(String(32), default="NOT_APPLICABLE", nullable=False)

    # Scheduling output
    assigned_slot_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("time_slots.id"), nullable=True)
    assigned_window_label: Mapped[str | None] = mapped_column(String(32), nullable=True)
    allocation_reason: Mapped[str] = mapped_column(Text, default="", nullable=False)
    allocation_status: Mapped[str] = mapped_column(String(32), default="ALLOCATED", nullable=False)  # ALLOCATED, CAPACITY_SHORTAGE_PENDING
    token_status: Mapped[str] = mapped_column(String(24), default="REGISTERED", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class SlotAllocation(Base):
    __tablename__ = "slot_allocations"
    __table_args__ = (
        Index("idx_slot_alloc_slot_booking", "slot_id", "booking_id"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("sal"))
    slot_id: Mapped[str] = mapped_column(String(32), ForeignKey("time_slots.id", ondelete="CASCADE"), nullable=False)
    booking_id: Mapped[str] = mapped_column(String(32), ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False)
    seats_reserved: Mapped[int] = mapped_column(Integer, nullable=False)
    allocation_reason: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class GirivalamCheckpoint(Base):
    __tablename__ = "girivalam_checkpoints"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)  # G1..G5
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(160), nullable=False)
    sequence_order: Mapped[int] = mapped_column(Integer, nullable=False)
    configurable_location_note: Mapped[str] = mapped_column(String(255), nullable=False)
    is_offline_mode: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class GirivalamScan(Base):
    __tablename__ = "girivalam_scans"
    __table_args__ = (
        UniqueConstraint("booking_id", "checkpoint_id", name="uq_booking_checkpoint_scan"),
        Index("idx_girivalam_scans_booking", "booking_id", "scanned_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("gsc"))
    booking_id: Mapped[str] = mapped_column(String(32), ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False)
    checkpoint_id: Mapped[str] = mapped_column(String(16), ForeignKey("girivalam_checkpoints.id"), nullable=False)
    staff_username: Mapped[str] = mapped_column(String(64), nullable=False)
    sync_source: Mapped[str] = mapped_column(String(24), default="ONLINE", nullable=False)  # ONLINE, OFFLINE_SYNC, MANUAL_ASSIST
    client_scan_id: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    scanned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class QRToken(Base):
    __tablename__ = "qr_tokens"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("qrt"))
    booking_id: Mapped[str] = mapped_column(String(32), ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    member_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("group_members.id"), nullable=True)
    token_uid: Mapped[str] = mapped_column(String(48), unique=True, nullable=False, index=True)
    opaque_payload: Mapped[str] = mapped_column(String(256), unique=True, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="ACTIVE", nullable=False)  # ACTIVE, VERIFIED, ADMITTED, EXPIRED, REVOKED
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class AdmissionRecord(Base):
    __tablename__ = "admissions"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("ent"))
    booking_id: Mapped[str] = mapped_column(String(32), ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False)
    qr_token_id: Mapped[str] = mapped_column(String(32), ForeignKey("qr_tokens.id"), nullable=False)
    verified_by: Mapped[str] = mapped_column(String(64), nullable=False)
    gate_zone_id: Mapped[str] = mapped_column(String(16), default="Z1", nullable=False)
    assisted_admission_used: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    override_used: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    decision_reason: Mapped[str] = mapped_column(String(255), nullable=False)
    admitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        Index("idx_audit_logs_created", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: new_id("log"))
    actor_username: Mapped[str] = mapped_column(String(64), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(32), nullable=False)
    event_type: Mapped[str] = mapped_column(String(48), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(32), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(64), nullable=False)
    outcome: Mapped[str] = mapped_column(String(24), default="SUCCESS", nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    ip_address: Mapped[str] = mapped_column(String(64), default="127.0.0.1", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
