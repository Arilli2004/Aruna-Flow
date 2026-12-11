from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class CrowdMetrics:
    zone_id: str
    occupancy: int
    capacity: int
    occupancy_pct: float
    entries: int
    exits: int
    net_accumulation: int
    flow_ratio: float
    movement_speed_mps: float
    estimated_wait_minutes: int


def compute_net_accumulation(entries: int, exits: int) -> int:
    """Compute net crowd change (Entries - Exits) for an observation interval."""
    if entries < 0 or exits < 0:
        raise ValueError("entries and exits must be non-negative")
    return entries - exits


def compute_flow_ratio(entries: int, exits: int) -> float:
    """Compute Exits / Entries ratio with safe zero-entry handling."""
    if entries < 0 or exits < 0:
        raise ValueError("entries and exits must be non-negative")
    if entries == 0:
        return 1.0 if exits > 0 else 0.0
    return round(exits / entries, 3)


def compute_occupancy_pct(occupancy: int, capacity: int) -> float:
    """Compute percentage of configured demonstration capacity."""
    if occupancy < 0:
        raise ValueError("occupancy must be non-negative")
    if capacity <= 0:
        raise ValueError("capacity must be positive")
    return round((occupancy / capacity) * 100.0, 1)


def estimate_wait_minutes(
    cumulative_occupancy: int,
    effective_service_rate_per_min: float,
    planned_ritual_pause: bool = False,
    ritual_buffer_minutes: int = 15,
) -> int:
    """Estimate waiting window in minutes from occupancy and downstream clearance rate."""
    if cumulative_occupancy <= 0:
        return ritual_buffer_minutes if planned_ritual_pause else 0
    safe_rate = max(effective_service_rate_per_min, 2.0)
    base_minutes = int(round(cumulative_occupancy / safe_rate))
    if planned_ritual_pause:
        base_minutes += ritual_buffer_minutes
    return max(1, min(base_minutes, 480))


def evaluate_crowd_metrics(
    *,
    zone_id: str,
    occupancy: int,
    capacity: int,
    entries: int,
    exits: int,
    movement_speed_mps: float,
    service_rate_per_min: float,
    planned_ritual_pause: bool = False,
) -> CrowdMetrics:
    net_acc = compute_net_accumulation(entries, exits)
    ratio = compute_flow_ratio(entries, exits)
    occ_pct = compute_occupancy_pct(occupancy, capacity)
    wait = estimate_wait_minutes(
        cumulative_occupancy=occupancy,
        effective_service_rate_per_min=service_rate_per_min,
        planned_ritual_pause=planned_ritual_pause,
    )
    return CrowdMetrics(
        zone_id=zone_id,
        occupancy=occupancy,
        capacity=capacity,
        occupancy_pct=occ_pct,
        entries=entries,
        exits=exits,
        net_accumulation=net_acc,
        flow_ratio=ratio,
        movement_speed_mps=round(max(0.0, movement_speed_mps), 2),
        estimated_wait_minutes=wait,
    )
