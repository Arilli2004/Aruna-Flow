from datetime import datetime, timezone
from app.engines.scheduling_engine import (
    AllocationRequest,
    SlotCandidate,
    select_optimal_slot,
)
from app.security.qr_signer import generate_opaque_qr_token, verify_opaque_qr_signature


def _sample_slots(cap: int = 100, buf: int = 15, alloc_overrides: dict[str, int] | None = None) -> list[SlotCandidate]:
    allocs = alloc_overrides or {}
    windows = [
        ("S1", "05:30", "06:30", False),
        ("S2", "06:30", "07:30", False),
        ("S3", "07:30", "08:30", False),
        ("S4", "12:30", "13:30", True),  # Ritual pause
        ("S5", "15:30", "16:30", False),
    ]
    return [
        SlotCandidate(
            slot_id=sid,
            start_time_hm=st,
            end_time_hm=en,
            category_id="GENERAL",
            configured_capacity=cap,
            safety_buffer_seats=buf,
            allocated_count=allocs.get(sid, 0),
            is_ritual_paused=paused,
            status="RITUAL_PAUSED" if paused else "OPEN",
        )
        for sid, st, en, paused in windows
    ]


def test_girivalam_midnight_completion_and_recovery_allocates_morning_window():
    # Scenario 1: 22yo registers at 00:00, 4h Girivalam -> 04:00, + 60m rest -> ready 05:00
    req = AllocationRequest(
        slot_date="2026-12-11",
        registered_at=datetime(2026, 12, 11, 0, 0, tzinfo=timezone.utc),
        party_size=1,
        category_id="GENERAL",
        is_girivalam=True,
        girivalam_expected_completion=datetime(2026, 12, 11, 4, 0, tzinfo=timezone.utc),
        rest_duration_min=60,
        needs_senior_assistance=False,
        needs_accessibility=False,
        current_inner_zone_occupancy_pct=40.0,
    )
    res = select_optimal_slot(req, _sample_slots())
    assert res.allocated is True
    assert res.allocation_status == "ALLOCATED"
    assert res.window_label == "05:30–06:30"
    assert "Girivalam" in res.reason


def test_rush_spreading_shifts_to_less_congested_slot():
    # S1 already 80% full and inner zone rush >= 80% -> should distribute to S2
    slots = _sample_slots(cap=100, buf=15, alloc_overrides={"S1": 72, "S2": 10})
    req = AllocationRequest(
        slot_date="2026-12-11",
        registered_at=datetime(2026, 12, 11, 5, 0, tzinfo=timezone.utc),
        party_size=2,
        category_id="GENERAL",
        is_girivalam=False,
        girivalam_expected_completion=None,
        rest_duration_min=0,
        needs_senior_assistance=False,
        needs_accessibility=False,
        current_inner_zone_occupancy_pct=85.0,
    )
    res = select_optimal_slot(req, slots)
    assert res.allocated is True
    assert res.slot_id == "S2"


def test_ritual_pause_slots_are_skipped_without_error():
    slots = [
        SlotCandidate("S4", "12:30", "13:30", "GENERAL", 100, 15, 0, True, "RITUAL_PAUSED"),
        SlotCandidate("S5", "15:30", "16:30", "GENERAL", 100, 15, 0, False, "OPEN"),
    ]
    req = AllocationRequest(
        slot_date="2026-12-11",
        registered_at=datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc),
        party_size=3,
        category_id="GENERAL",
        is_girivalam=False,
        girivalam_expected_completion=None,
        rest_duration_min=0,
        needs_senior_assistance=False,
        needs_accessibility=False,
        current_inner_zone_occupancy_pct=30.0,
    )
    res = select_optimal_slot(req, slots)
    assert res.allocated is True
    assert res.slot_id == "S5"


def test_capacity_exhaustion_blocks_overbooking_and_flags_shortage():
    slots = [
        SlotCandidate("S5", "15:30", "16:30", "GENERAL", 100, 15, 83, False, "OPEN"),  # only 2 seats left
    ]
    req = AllocationRequest(
        slot_date="2026-12-11",
        registered_at=datetime(2026, 12, 11, 14, 0, tzinfo=timezone.utc),
        party_size=5,
        category_id="GENERAL",
        is_girivalam=False,
        girivalam_expected_completion=None,
        rest_duration_min=0,
        needs_senior_assistance=True,
        needs_accessibility=True,
        current_inner_zone_occupancy_pct=60.0,
    )
    res = select_optimal_slot(req, slots)
    assert res.allocated is False
    assert res.allocation_status == "CAPACITY_SHORTAGE_PENDING"
    assert "Overbooking blocked" in res.reason


def test_opaque_qr_contains_zero_pii_and_detects_tampering():
    secret = "test-secret-minimum-thirty-two-characters"
    uid, payload = generate_opaque_qr_token(secret)
    assert payload.startswith("AF1.")
    assert uid in payload

    ok, parsed_uid = verify_opaque_qr_signature(payload, secret)
    assert ok is True
    assert parsed_uid == uid

    tampered = payload[:-2] + ("00" if not payload.endswith("00") else "FF")
    ok_bad, _ = verify_opaque_qr_signature(tampered, secret)
    assert ok_bad is False
