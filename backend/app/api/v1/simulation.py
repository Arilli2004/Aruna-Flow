import json
from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import SimulationRun
from app.schemas.contracts import SimulationRequest
from app.simulator.simulation_runner import SCENARIO_PRESETS, run_simulation_experiment

router = APIRouter(prefix="/simulation", tags=["Crowd Simulation Lab"])


@router.get("/presets")
def list_scenario_presets():
    return {
        "data": [
            {
                "id": p.id,
                "label": p.label,
                "description": p.description,
                "defaultIncomingPerMin": p.incoming_per_min,
                "defaultOutgoingPerMin": p.outgoing_per_min,
                "defaultStoppageDurationMin": p.stoppage_duration_min,
                "defaultMovementSpeedMps": p.movement_speed_mps,
            }
            for p in SCENARIO_PRESETS.values()
        ]
    }


@router.post("/run")
def execute_simulation(payload: SimulationRequest, db: Session = Depends(get_db)):
    result = run_simulation_experiment(
        scenario=payload.scenario,
        mode=payload.mode,
        duration_minutes=payload.durationMinutes,
        incoming_per_min=payload.incomingPerMin,
        outgoing_per_min=payload.outgoingPerMin,
        stoppage_duration_min=payload.stoppageDurationMin,
        movement_speed_mps=payload.movementSpeedMps,
        zone_capacities=payload.zoneCapacities,
    )

    run = SimulationRun(
        scenario_name=payload.scenario,
        mode=payload.mode,
        params_json=json.dumps(result["parameters"]),
        baseline_summary_json=json.dumps(result["baseline"]["summary"]) if result["baseline"] else None,
        aruna_summary_json=json.dumps(result["arunaFlow"]["summary"]),
        timeseries_json=json.dumps(result["arunaFlow"]["series"]),
        created_by="simulation_lab",
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    return {"data": {"runId": run.id, **result}}


@router.get("/runs")
def list_recent_runs(limit: int = 15, db: Session = Depends(get_db)):
    rows = (
        db.query(SimulationRun)
        .order_by(desc(SimulationRun.created_at))
        .limit(min(max(limit, 1), 50))
        .all()
    )
    return {
        "data": [
            {
                "id": r.id,
                "scenarioName": r.scenario_name,
                "mode": r.mode,
                "params": json.loads(r.params_json),
                "baselineSummary": json.loads(r.baseline_summary_json) if r.baseline_summary_json else None,
                "arunaSummary": json.loads(r.aruna_summary_json),
                "createdAt": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }
