"""Deterministic, explainable Girivalam-aware & rush-balanced darshan slot scheduling engine."""

from dataclasses import dataclass
from datetime import datetime, time, timedelta, timezone


@dataclass(frozen=True, slots=True)
class SlotCandidate:
    slot_id: str
    start_time_hm: str
    end_time_hm: str
    category_id: str
    configured_capacity: int
    safety_buffer_seats: int
    allocated_count: int
    is_ritual_paused: bool
    status: str

    @property
    def usable_capacity(self) -> int:
        return max(0, self.configured_capacity - self.safety_buffer_seats)

    @property
    def remaining_seats(self) -> int:
        if self.is_ritual_paused or self.status in ("RITUAL_PAUSED", "CLOSED"):
            return 0
        return max(0, self.usable_capacity - self.allocated_count)

    @property
    def utilization_ratio(self) -> float:
        if self.usable_capacity <= 0:
            return 1.0
        return min(1.0, self.allocated_count / self.usable_capacity)


@dataclass(frozen=True, slots=True)
class AllocationRequest:
    slot_date: str  # YYYY-MM-DD
    registered_at: datetime
    party_size: int
    category_id: str
    is_girivalam: bool
    girivalam_expected_completion: datetime | None
    rest_duration_min: int
    needs_senior_assistance: bool
    needs_accessibility: bool
    current_inner_zone_occupancy_pct: float
    temple_open_hm: str = "05:30"
    temple_close_hm: str = "20:30"


@dataclass(frozen=True, slots=True)
class AllocationDecisionResult:
    allocated: bool
    slot_id: str | None
    window_label: str | None
    allocation_status: str  # ALLOCATED or CAPACITY_SHORTAGE_PENDING
    reason: str
    earliest_ready_hm: str


def _parse_hm(hm: str) -> time:
    parts = hm.split(":")
    return time(hour=int(parts[0]), minute=int(parts[1]))


def _hm_to_minutes(hm: str) -> int:
    t = _parse_hm(hm)
    return t.hour * 60 + t.minute


def compute_earliest_ready_datetime(req: AllocationRequest) -> datetime:
    """Compute the earliest dignified time a devotee/group can report for darshan."""
    base_date = datetime.strptime(req.slot_date, "%Y-%m-%d").date()
    open_dt = datetime.combine(base_date, _parse_hm(req.temple_open_hm), tzinfo=timezone.utc)

    if req.is_girivalam and req.girivalam_expected_completion is not None:
        ready_dt = req.girivalam_expected_completion + timedelta(minutes=max(0, req.rest_duration_min))
    else:
        # Direct darshan gets a short 15-minute staging buffer
        ready_dt = req.registered_at + timedelta(minutes=15)

    return max(ready_dt, open_dt)


def select_optimal_slot(
    req: AllocationRequest,
    slots: list[SlotCandidate],
) -> AllocationDecisionResult:
    """
    Deterministically select a feasible same-day reporting window without ever overbooking.
    Distributes arrivals across adjacent windows during rush periods while preserving group unity.
    """
    if req.party_size <= 0:
        raise ValueError("party_size must be at least 1")

    ready_dt = compute_earliest_ready_datetime(req)
    ready_hm = ready_dt.strftime("%H:%M")
    ready_minutes = ready_dt.hour * 60 + ready_dt.minute

    category_slots = [s for s in sorted(slots, key=lambda x: _hm_to_minutes(x.start_time_hm)) if s.category_id == req.category_id]
    feasible: list[tuple[float, SlotCandidate]] = []

    for idx, slot in enumerate(category_slots):
        slot_end_min = _hm_to_minutes(slot.end_time_hm)
        slot_start_min = _hm_to_minutes(slot.start_time_hm)

        # Slot must still be reachable after devotee is ready (allow joining up to 15 min before slot ends)
        if slot_end_min - 15 < ready_minutes:
            continue

        if slot.remaining_seats < req.party_size:
            continue

        # Deterministic score: lower is better.
        # Balances earliness against rush-hour congestion and current inner-zone load.
        wait_delay_hours = max(0.0, (slot_start_min - ready_minutes) / 60.0)
        rush_penalty = 0.0
        if slot.utilization_ratio >= 0.75:
            rush_penalty += 2.2 * slot.utilization_ratio
        if idx == 0 and req.current_inner_zone_occupancy_pct >= 80.0 and slot.utilization_ratio >= 0.55:
            # Spread arrivals into the next healthy window when inner prakarams are already congested
            rush_penalty += 2.5

        score = wait_delay_hours + rush_penalty + (slot.utilization_ratio * 0.6)
        feasible.append((score, slot))

    if not feasible:
        return AllocationDecisionResult(
            allocated=False,
            slot_id=None,
            window_label=None,
            allocation_status="CAPACITY_SHORTAGE_PENDING",
            reason=(
                f"No remaining safe capacity for {req.party_size} devotee(s) in {req.category_id} "
                f"after {ready_hm} on {req.slot_date}. Overbooking blocked; authorized supervisor review requested."
            ),
            earliest_ready_hm=ready_hm,
        )

    feasible.sort(key=lambda pair: (pair[0], _hm_to_minutes(pair[1].start_time_hm)))
    chosen = feasible[0][1]
    window_label = f"{chosen.start_time_hm}–{chosen.end_time_hm}"

    journey_part = (
        f"expected Girivalam completion + {req.rest_duration_min}m recovery (ready {ready_hm})"
        if req.is_girivalam
        else f"direct darshan staging readiness ({ready_hm})"
    )
    access_part = (
        " with senior-citizen/accessibility ramp coordination"
        if (req.needs_senior_assistance or req.needs_accessibility)
        else ""
    )
    group_part = f" for group of {req.party_size} kept together" if req.party_size > 1 else ""

    reason = (
        f"Assigned to {window_label} ({req.category_id}) based on {journey_part}, "
        f"available safe capacity ({chosen.remaining_seats}/{chosen.usable_capacity} seats free){group_part}{access_part}."
    )
    return AllocationDecisionResult(
        allocated=True,
        slot_id=chosen.slot_id,
        window_label=window_label,
        allocation_status="ALLOCATED",
        reason=reason,
        earliest_ready_hm=ready_hm,
    )
