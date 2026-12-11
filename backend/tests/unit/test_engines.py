import pytest
from app.engines.admission_engine import ZoneSnapshotInput, recommend_admission
from app.engines.alert_engine import evaluate_zone_alerts
from app.engines.crowd_engine import (
    compute_flow_ratio,
    compute_net_accumulation,
    compute_occupancy_pct,
    estimate_wait_minutes,
)
from app.engines.queue_engine import classify_queue_state


class TestCrowdEngine:
    def test_net_accumulation_computes_entries_minus_exits(self):
        assert compute_net_accumulation(35, 20) == 15
        assert compute_net_accumulation(10, 25) == -15

    def test_net_accumulation_rejects_negative_counts(self):
        with pytest.raises(ValueError):
            compute_net_accumulation(-1, 5)

    def test_flow_ratio_handles_zero_entries_safely(self):
        assert compute_flow_ratio(0, 0) == 0.0
        assert compute_flow_ratio(0, 12) == 1.0
        assert compute_flow_ratio(20, 10) == 0.5

    def test_occupancy_pct_and_wait_estimate(self):
        assert compute_occupancy_pct(130, 260) == 50.0
        assert estimate_wait_minutes(0, 20.0) == 0
        assert estimate_wait_minutes(100, 20.0, planned_ritual_pause=False) == 5
        assert estimate_wait_minutes(100, 20.0, planned_ritual_pause=True, ritual_buffer_minutes=15) == 20


class TestQueueEngine:
    def test_classifies_normal_flow(self):
        diag = classify_queue_state(
            zone_id="Z3",
            occupancy=90,
            entries=20,
            exits=20,
            flow_ratio=1.0,
            movement_speed_mps=0.75,
            sensor_ok=True,
            planned_ritual_pause=False,
            stoppage_duration_seconds=0,
        )
        assert diag.queue_state == "NORMAL"

    def test_classifies_slow_movement(self):
        diag = classify_queue_state(
            zone_id="Z2",
            occupancy=250,
            entries=35,
            exits=15,
            flow_ratio=0.43,
            movement_speed_mps=0.35,
            sensor_ok=True,
            planned_ritual_pause=False,
            stoppage_duration_seconds=20,
        )
        assert diag.queue_state == "SLOW"

    def test_detects_unexpected_stoppage_after_window(self):
        diag = classify_queue_state(
            zone_id="Z4",
            occupancy=110,
            entries=10,
            exits=0,
            flow_ratio=0.0,
            movement_speed_mps=0.04,
            sensor_ok=True,
            planned_ritual_pause=False,
            stoppage_duration_seconds=95,
            stoppage_window_seconds=90,
        )
        assert diag.queue_state == "STOPPED"
        assert diag.cause_classification == "UNEXPECTED_STOPPAGE"

    def test_differentiates_planned_ritual_pause_from_emergency_stoppage(self):
        diag = classify_queue_state(
            zone_id="Z4",
            occupancy=95,
            entries=0,
            exits=0,
            flow_ratio=0.0,
            movement_speed_mps=0.0,
            sensor_ok=True,
            planned_ritual_pause=True,
            stoppage_duration_seconds=300,
        )
        assert diag.queue_state == "PLANNED_RITUAL_PAUSE"
        assert diag.cause_classification == "AUTHORIZED_RITUAL_SCHEDULE"

    def test_sensor_failure_takes_precedence_over_false_stoppage(self):
        diag = classify_queue_state(
            zone_id="Z3",
            occupancy=120,
            entries=0,
            exits=0,
            flow_ratio=0.0,
            movement_speed_mps=0.0,
            sensor_ok=False,
            planned_ritual_pause=False,
            stoppage_duration_seconds=240,
        )
        assert diag.queue_state == "SENSOR_FAILURE"


class TestAdmissionAndAlertEngines:
    def _snap(self, zid: str, order: int, pct: float, state: str = "NORMAL", acc: int = 0, sensor_ok: bool = True, emergency: bool = False):
        return ZoneSnapshotInput(
            zone_id=zid,
            sequence_order=order,
            occupancy_pct=pct,
            net_accumulation=acc,
            queue_state=state,  # type: ignore[arg-type]
            sensor_ok=sensor_ok,
            has_active_emergency=emergency,
        )

    def test_recommends_continue_when_downstream_healthy(self):
        guidance = recommend_admission(
            target_zone=self._snap("Z1", 1, 40.0),
            downstream_zones=[self._snap("Z2", 2, 45.0), self._snap("Z3", 3, 50.0), self._snap("Z4", 4, 48.0)],
        )
        assert guidance.recommended_action == "CONTINUE"

    def test_recommends_reduce_when_downstream_warning(self):
        guidance = recommend_admission(
            target_zone=self._snap("Z1", 1, 50.0),
            downstream_zones=[self._snap("Z2", 2, 60.0), self._snap("Z3", 3, 78.0)],
        )
        assert guidance.recommended_action == "REDUCE"
        assert guidance.downstream_zone_id == "Z3"

    def test_recommends_pause_when_downstream_stopped_or_critical(self):
        guidance = recommend_admission(
            target_zone=self._snap("Z1", 1, 45.0),
            downstream_zones=[self._snap("Z2", 2, 60.0), self._snap("Z4", 4, 65.0, state="STOPPED")],
        )
        assert guidance.recommended_action == "PAUSE"
        assert guidance.downstream_zone_id == "Z4"

    def test_recommends_manual_review_on_sensor_or_network_failure(self):
        sensor_guidance = recommend_admission(
            target_zone=self._snap("Z1", 1, 45.0),
            downstream_zones=[self._snap("Z3", 3, 55.0, state="SENSOR_FAILURE", sensor_ok=False)],
        )
        assert sensor_guidance.recommended_action == "MANUAL_REVIEW"

        net_guidance = recommend_admission(
            target_zone=self._snap("Z1", 1, 45.0),
            downstream_zones=[self._snap("Z2", 2, 40.0)],
            network_ok=False,
        )
        assert net_guidance.recommended_action == "MANUAL_REVIEW"

    def test_alert_engine_does_not_raise_stoppage_alarm_during_ritual_pause(self):
        alerts = evaluate_zone_alerts(
            zone_id="Z4",
            occupancy_pct=65.0,
            net_accumulation=0,
            queue_state="PLANNED_RITUAL_PAUSE",
            sensor_ok=True,
            network_ok=True,
        )
        assert alerts == []

    def test_alert_engine_raises_sensor_and_network_alerts_cleanly(self):
        alerts = evaluate_zone_alerts(
            zone_id="Z3",
            occupancy_pct=55.0,
            net_accumulation=0,
            queue_state="SENSOR_FAILURE",
            sensor_ok=False,
            network_ok=False,
        )
        categories = {a.category for a in alerts}
        assert categories == {"NETWORK_FAILURE", "SENSOR_FAILURE"}
