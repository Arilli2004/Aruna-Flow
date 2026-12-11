"""Deterministic 4-zone crowd simulation & Baseline vs. ARUNA FLOW comparator."""

from dataclasses import dataclass
from typing import Any
from app.engines.admission_engine import ZoneSnapshotInput, recommend_admission
from app.engines.crowd_engine import compute_occupancy_pct
from app.engines.queue_engine import classify_queue_state

ZONE_ORDER = ["Z1", "Z2", "Z3", "Z4"]
DEFAULT_CAPACITIES = {"Z1": 600, "Z2": 420, "Z3": 260, "Z4": 140}


@dataclass(frozen=True, slots=True)
class ScenarioPreset:
    id: str
    label: str
    description: str
    incoming_per_min: float
    outgoing_per_min: float
    stoppage_start_min: int
    stoppage_duration_min: int
    movement_speed_mps: float
    planned_ritual_pause: bool = False
    reverse_movement: bool = False
    sensor_failure: bool = False
    network_outage: bool = False
    emergency_incident: bool = False
    surge_multiplier: float = 1.0


SCENARIO_PRESETS: dict[str, ScenarioPreset] = {
    "normal_weekday": ScenarioPreset(
        id="normal_weekday",
        label="Normal Weekday",
        description="Steady weekday devotee arrival (~22/min) balanced with sanctum darshan rate.",
        incoming_per_min=22.0,
        outgoing_per_min=22.0,
        stoppage_start_min=0,
        stoppage_duration_min=0,
        movement_speed_mps=0.80,
    ),
    "weekend_crowd": ScenarioPreset(
        id="weekend_crowd",
        label="Weekend Crowd",
        description="Elevated Saturday/Sunday inflow (~34/min) testing intermediate queue buffering.",
        incoming_per_min=34.0,
        outgoing_per_min=24.0,
        stoppage_start_min=0,
        stoppage_duration_min=0,
        movement_speed_mps=0.62,
    ),
    "pournami_crowd": ScenarioPreset(
        id="pournami_crowd",
        label="Pournami Crowd",
        description="Heavy full-moon Girivalam arrival pulse (~52/min) converging on inner prakarams.",
        incoming_per_min=52.0,
        outgoing_per_min=25.0,
        stoppage_start_min=0,
        stoppage_duration_min=0,
        movement_speed_mps=0.48,
        surge_multiplier=1.25,
    ),
    "sudden_surge": ScenarioPreset(
        id="sudden_surge",
        label="Sudden Crowd Surge",
        description="Sharp bus/Girivalam wave doubling outer arrival rate mid-window.",
        incoming_per_min=44.0,
        outgoing_per_min=24.0,
        stoppage_start_min=0,
        stoppage_duration_min=0,
        movement_speed_mps=0.52,
        surge_multiplier=1.7,
    ),
    "sanctum_stoppage": ScenarioPreset(
        id="sanctum_stoppage",
        label="Sanctum Queue Stoppage",
        description="Unexpected 8-minute sanctum outflow halt requiring upstream pause.",
        incoming_per_min=30.0,
        outgoing_per_min=24.0,
        stoppage_start_min=10,
        stoppage_duration_min=8,
        movement_speed_mps=0.55,
    ),
    "planned_ritual_pause": ScenarioPreset(
        id="planned_ritual_pause",
        label="Planned Ritual Pause",
        description="Authorized 10-minute Abhishekam/Deeparadhana pause without false emergency alarm.",
        incoming_per_min=28.0,
        outgoing_per_min=23.0,
        stoppage_start_min=10,
        stoppage_duration_min=10,
        movement_speed_mps=0.60,
        planned_ritual_pause=True,
    ),
    "reverse_movement": ScenarioPreset(
        id="reverse_movement",
        label="Reverse Movement",
        description="Simulated counter-flow friction inside Z3 slowing inner throughput.",
        incoming_per_min=32.0,
        outgoing_per_min=22.0,
        stoppage_start_min=12,
        stoppage_duration_min=5,
        movement_speed_mps=0.35,
        reverse_movement=True,
    ),
    "sensor_failure": ScenarioPreset(
        id="sensor_failure",
        label="Sensor Failure",
        description="Zone Z3 counter drops offline at minute 10; triggers MANUAL_REVIEW & fallback.",
        incoming_per_min=26.0,
        outgoing_per_min=22.0,
        stoppage_start_min=10,
        stoppage_duration_min=8,
        movement_speed_mps=0.68,
        sensor_failure=True,
    ),
    "network_outage": ScenarioPreset(
        id="network_outage",
        label="Network Outage",
        description="Telemetry link drops mid-run; system enters degraded manual mode safely.",
        incoming_per_min=28.0,
        outgoing_per_min=22.0,
        stoppage_start_min=12,
        stoppage_duration_min=8,
        movement_speed_mps=0.65,
        network_outage=True,
    ),
    "emergency_incident": ScenarioPreset(
        id="emergency_incident",
        label="Emergency Incident",
        description="Person-fall / medical incident in Z3 requiring immediate upstream hold & review.",
        incoming_per_min=30.0,
        outgoing_per_min=23.0,
        stoppage_start_min=10,
        stoppage_duration_min=7,
        movement_speed_mps=0.50,
        emergency_incident=True,
    ),
}


def _simulate_mode(
    *,
    mode_name: str,
    use_aruna_control: bool,
    preset: ScenarioPreset,
    duration_minutes: int,
    inflow_schedule: list[int],
    outgoing_per_min: float,
    capacities: dict[str, int],
    stoppage_duration_min: int,
    base_speed: float,
) -> dict[str, Any]:
    """Run deterministic minute-by-minute 4-zone queue simulation under identical arrival curves."""
    occ = {"Z1": 160, "Z2": 130, "Z3": 90, "Z4": 50}
    total_admitted_sanctum = 0
    stoppage_minutes = 0
    peak_inner_occ_pct = 0.0
    peak_total_queue = 0
    wait_samples: list[int] = []
    series: list[dict[str, Any]] = []
    alerts_log: list[dict[str, Any]] = []

    stop_end = preset.stoppage_start_min + stoppage_duration_min

    for minute in range(1, duration_minutes + 1):
        inflow_z1 = inflow_schedule[minute - 1]
        in_window = stoppage_duration_min > 0 and preset.stoppage_start_min <= minute < stop_end

        sensor_ok_z3 = not (preset.sensor_failure and in_window)
        network_ok = not (preset.network_outage and in_window)
        ritual_active = preset.planned_ritual_pause and in_window
        emergency_z3 = preset.emergency_incident and in_window

        # Effective sanctum outflow (Fruin crowding collapse applies identically to both if Z4 > 92%)
        z4_pct_pre = compute_occupancy_pct(occ["Z4"], capacities["Z4"])
        if ritual_active or (in_window and preset.id == "sanctum_stoppage") or emergency_z3:
            z4_out_cap = 0
        else:
            # High density in Z4 degrades clearance efficiency (Fruin LoS E/F effect)
            crowding_factor = 0.65 if z4_pct_pre >= 92.0 else (0.85 if z4_pct_pre >= 80.0 else 1.0)
            z4_out_cap = int(round(outgoing_per_min * crowding_factor))

        # Compute downstream snapshots before transfer decisions
        z_snaps = []
        for idx, zid in enumerate(ZONE_ORDER, start=1):
            pct = compute_occupancy_pct(occ[zid], capacities[zid])
            z_sensor = sensor_ok_z3 if zid == "Z3" else True
            z_ritual = ritual_active if zid == "Z4" else False
            z_stop_sec = 120 if (in_window and zid == "Z4" and z4_out_cap == 0 and not z_ritual) else 0
            diag = classify_queue_state(
                zone_id=zid,
                occupancy=occ[zid],
                entries=inflow_z1 if zid == "Z1" else int(outgoing_per_min),
                exits=z4_out_cap if zid == "Z4" else int(outgoing_per_min),
                flow_ratio=0.9 if z4_out_cap > 0 else 0.0,
                movement_speed_mps=0.05 if z_stop_sec > 0 else (base_speed * (0.7 if preset.reverse_movement and in_window else 1.0)),
                sensor_ok=z_sensor,
                planned_ritual_pause=z_ritual,
                stoppage_duration_seconds=z_stop_sec,
                stoppage_window_seconds=90,
            )
            z_snaps.append(
                ZoneSnapshotInput(
                    zone_id=zid,
                    sequence_order=idx,
                    occupancy_pct=pct,
                    net_accumulation=0,
                    queue_state=diag.queue_state,
                    sensor_ok=z_sensor,
                    has_active_emergency=(emergency_z3 and zid == "Z3"),
                )
            )

        # Transfer rates Z1->Z2, Z2->Z3, Z3->Z4
        rec_z1 = recommend_admission(
            target_zone=z_snaps[0],
            downstream_zones=z_snaps[1:],
            network_ok=network_ok,
        )
        rec_z2 = recommend_admission(
            target_zone=z_snaps[1],
            downstream_zones=z_snaps[2:],
            network_ok=network_ok,
        )

        nominal_gate = max(10, int(round(outgoing_per_min * 1.15)))
        if use_aruna_control:
            # Adaptive pacing throttles upstream release when downstream saturates
            scale_12 = {"CONTINUE": 1.0, "REDUCE": 0.55, "PAUSE": 0.0, "MANUAL_REVIEW": 0.35}[rec_z1.recommended_action]
            scale_23 = {"CONTINUE": 1.0, "REDUCE": 0.55, "PAUSE": 0.0, "MANUAL_REVIEW": 0.35}[rec_z2.recommended_action]
            flow_12 = min(occ["Z1"], int(round(nominal_gate * scale_12)))
            flow_23 = min(occ["Z2"], int(round(nominal_gate * scale_23)))
            flow_34 = min(occ["Z3"], int(round(outgoing_per_min)) if (z4_out_cap > 0 or occ["Z4"] < capacities["Z4"] * 0.85) else 0)
        else:
            # Baseline unthrottled flow pushes up to physical hard corridor limit (115% capacity cap)
            flow_12 = min(occ["Z1"], max(0, min(nominal_gate + 14, int(capacities["Z2"] * 1.15) - occ["Z2"])))
            flow_23 = min(occ["Z2"], max(0, min(nominal_gate + 10, int(capacities["Z3"] * 1.15) - occ["Z3"])))
            flow_34 = min(occ["Z3"], max(0, min(nominal_gate + 6, int(capacities["Z4"] * 1.15) - occ["Z4"])))

        # Apply flows
        occ["Z1"] = max(0, occ["Z1"] + inflow_z1 - flow_12)
        occ["Z2"] = max(0, occ["Z2"] + flow_12 - flow_23)
        occ["Z3"] = max(0, occ["Z3"] + flow_23 - flow_34)
        z4_exits = min(occ["Z4"], z4_out_cap)
        occ["Z4"] = max(0, occ["Z4"] + flow_34 - z4_exits)

        total_admitted_sanctum += z4_exits
        total_queue = sum(occ.values())
        peak_total_queue = max(peak_total_queue, total_queue)

        z3_pct = compute_occupancy_pct(occ["Z3"], capacities["Z3"])
        z4_pct = compute_occupancy_pct(occ["Z4"], capacities["Z4"])
        peak_inner_occ_pct = max(peak_inner_occ_pct, z3_pct, z4_pct)

        if z4_exits == 0 or z4_pct >= 92.0:
            stoppage_minutes += 1

        effective_clear = max(outgoing_per_min * (0.65 if z4_pct >= 92.0 else 1.0), 4.0)
        est_wait = int(round(total_queue / effective_clear))
        wait_samples.append(est_wait)

        if minute in (1, preset.stoppage_start_min, duration_minutes) and rec_z1.recommended_action != "CONTINUE":
            alerts_log.append(
                {
                    "minute": minute,
                    "action": rec_z1.recommended_action if use_aruna_control else "UNTHROTTLED",
                    "detail": rec_z1.reason,
                }
            )

        series.append(
            {
                "minute": minute,
                "z1": occ["Z1"],
                "z2": occ["Z2"],
                "z3": occ["Z3"],
                "z4": occ["Z4"],
                "z3Pct": z3_pct,
                "z4Pct": z4_pct,
                "totalQueue": total_queue,
                "estimatedWaitMin": est_wait,
                "sanctumOutflow": z4_exits,
                "recommendation": rec_z1.recommended_action,
            }
        )

    avg_wait = round(sum(wait_samples) / len(wait_samples), 1) if wait_samples else 0.0
    return {
        "mode": mode_name,
        "summary": {
            "finalTotalQueue": sum(occ.values()),
            "peakTotalQueue": peak_total_queue,
            "peakInnerOccupancyPct": round(peak_inner_occ_pct, 1),
            "avgEstimatedWaitMinutes": avg_wait,
            "stoppageOrCongestionMinutes": stoppage_minutes,
            "safeThroughputDevotees": total_admitted_sanctum,
            "finalZones": dict(occ),
        },
        "series": series,
        "alerts": alerts_log,
    }


def run_simulation_experiment(
    *,
    scenario: str,
    mode: str,
    duration_minutes: int,
    incoming_per_min: float | None = None,
    outgoing_per_min: float | None = None,
    stoppage_duration_min: int | None = None,
    movement_speed_mps: float | None = None,
    zone_capacities: dict[str, int] | None = None,
) -> dict[str, Any]:
    preset = SCENARIO_PRESETS.get(scenario, SCENARIO_PRESETS["pournami_crowd"])
    inflow = incoming_per_min if incoming_per_min is not None else preset.incoming_per_min
    outflow = outgoing_per_min if outgoing_per_min is not None else preset.outgoing_per_min
    stop_dur = stoppage_duration_min if stoppage_duration_min is not None else preset.stoppage_duration_min
    speed = movement_speed_mps if movement_speed_mps is not None else preset.movement_speed_mps

    capacities = dict(DEFAULT_CAPACITIES)
    if zone_capacities:
        for k, v in zone_capacities.items():
            if k in capacities and v >= 20:
                capacities[k] = int(v)

    # Identical deterministic arrival schedule for both Baseline and ARUNA FLOW
    inflow_schedule: list[int] = []
    for m in range(1, duration_minutes + 1):
        in_surge = preset.surge_multiplier > 1.0 and (duration_minutes // 4) <= m <= (duration_minutes * 3 // 4)
        rate = inflow * (preset.surge_multiplier if in_surge else 1.0)
        inflow_schedule.append(int(round(rate)))

    aruna_result = _simulate_mode(
        mode_name="ARUNA_FLOW",
        use_aruna_control=True,
        preset=preset,
        duration_minutes=duration_minutes,
        inflow_schedule=inflow_schedule,
        outgoing_per_min=outflow,
        capacities=capacities,
        stoppage_duration_min=stop_dur,
        base_speed=speed,
    )

    baseline_result = None
    if mode == "COMPARISON":
        baseline_result = _simulate_mode(
            mode_name="BASELINE",
            use_aruna_control=False,
            preset=preset,
            duration_minutes=duration_minutes,
            inflow_schedule=inflow_schedule,
            outgoing_per_min=outflow,
            capacities=capacities,
            stoppage_duration_min=stop_dur,
            base_speed=speed,
        )

    return {
        "isSimulatedExperiment": True,
        "disclaimer": "Simulated laboratory experiment using deterministic rules; not actual temple measurements.",
        "scenario": {
            "id": preset.id,
            "label": preset.label,
            "description": preset.description,
        },
        "parameters": {
            "durationMinutes": duration_minutes,
            "incomingPerMin": inflow,
            "outgoingPerMin": outflow,
            "stoppageDurationMin": stop_dur,
            "movementSpeedMps": speed,
            "zoneCapacities": capacities,
        },
        "arunaFlow": aruna_result,
        "baseline": baseline_result,
    }
