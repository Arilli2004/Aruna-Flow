def _login(client, username: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200
    return res.json()["accessToken"]


def test_health_ready_and_security_headers(client):
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"
    assert h.headers["X-Content-Type-Options"] == "nosniff"
    assert h.headers["X-Frame-Options"] == "DENY"

    r = client.get("/ready")
    assert r.status_code == 200
    assert r.json()["database"] == "connected"


def test_rbac_blocks_unauthenticated_and_readonly_mutations(client):
    # Unauthenticated mutation rejected
    unauth = client.patch(
        "/api/v1/zones/Z1/config",
        json={"demoCapacity": 500, "warningThresholdPct": 70, "criticalThresholdPct": 90, "baseServiceRatePerMin": 24},
    )
    assert unauth.status_code == 401

    # Demo Reviewer session is strictly read-only
    rev_res = client.post("/api/v1/auth/demo-reviewer")
    assert rev_res.status_code == 200
    rev_token = rev_res.json()["accessToken"]

    forbidden = client.patch(
        "/api/v1/zones/Z1/config",
        headers={"Authorization": f"Bearer {rev_token}"},
        json={"demoCapacity": 500, "warningThresholdPct": 70, "criticalThresholdPct": 90, "baseServiceRatePerMin": 24},
    )
    assert forbidden.status_code == 403

    # Supervisor can configure zones
    sup_token = _login(client, "supervisor_demo", "demo-supervisor-pass")
    ok = client.patch(
        "/api/v1/zones/Z1/config",
        headers={"Authorization": f"Bearer {sup_token}"},
        json={"demoCapacity": 550, "warningThresholdPct": 72, "criticalThresholdPct": 88, "baseServiceRatePerMin": 26},
    )
    assert ok.status_code == 200
    z1 = next(z for z in ok.json()["data"] if z["id"] == "Z1")
    assert z1["demoCapacity"] == 550


def test_operator_admission_ritual_pause_and_incident_lifecycle(client):
    op_token = _login(client, "operator_demo", "demo-operator-pass")
    headers = {"Authorization": f"Bearer {op_token}"}

    # Toggle planned ritual pause on Z4
    ritual = client.post(
        "/api/v1/zones/Z4/ritual-pause",
        headers=headers,
        json={"plannedRitualPause": True, "note": "Evening Deeparadhana"},
    )
    assert ritual.status_code == 200
    z4 = next(z for z in ritual.json()["data"] if z["id"] == "Z4")
    assert z4["queueState"] == "PLANNED_RITUAL_PAUSE"

    # Decide admission recommendation
    adm_list = client.get("/api/v1/admission").json()["data"]
    assert len(adm_list) > 0
    dec = client.post(
        f"/api/v1/admission/{adm_list[0]['id']}/decide",
        headers=headers,
        json={"decision": "APPROVED", "operatorNote": "Pacing holding gate per ritual schedule"},
    )
    assert dec.status_code == 200
    assert dec.json()["data"]["operatorDecision"] == "APPROVED"

    # Create, acknowledge, and resolve incident
    inc_res = client.post(
        "/api/v1/incidents",
        headers=headers,
        json={
            "zoneId": "Z3",
            "category": "OBSTRUCTION",
            "severity": "HIGH",
            "title": "Barricade misalignment near North Mandapam",
            "description": "Temporary queue barrier shifted; volunteers clearing path.",
        },
    )
    assert inc_res.status_code == 201
    inc_id = inc_res.json()["data"]["id"]

    ack = client.post(f"/api/v1/incidents/{inc_id}/acknowledge", headers=headers, json={"note": "Team dispatched"})
    assert ack.status_code == 200
    assert ack.json()["data"]["status"] == "ACKNOWLEDGED"

    res = client.post(f"/api/v1/incidents/{inc_id}/resolve", headers=headers, json={"note": "Barrier secured"})
    assert res.status_code == 200
    assert res.json()["data"]["status"] == "RESOLVED"


def test_network_and_sensor_failure_triggers_manual_fallback(client):
    sup_token = _login(client, "supervisor_demo", "demo-supervisor-pass")
    headers = {"Authorization": f"Bearer {sup_token}"}

    degraded = client.patch(
        "/api/v1/telemetry/health",
        headers=headers,
        json={
            "networkOk": False,
            "sensorFeedOk": False,
            "manualFallbackActive": True,
            "details": "Simulated power/network outage drill",
        },
    )
    assert degraded.status_code == 200
    assert degraded.json()["data"]["status"] == "DEGRADED"
    assert degraded.json()["data"]["manualFallbackActive"] is True

    # Manual volunteer reading still succeeds during sensor outage
    manual = client.post(
        "/api/v1/zones/Z3/manual-reading",
        headers=headers,
        json={"occupancy": 140, "entryCount": 18, "exitCount": 18, "movementSpeedMps": 0.55, "note": "Clicker tally"},
    )
    assert manual.status_code == 200
    z3 = next(z for z in manual.json()["data"] if z["id"] == "Z3")
    assert z3["sourceMode"] == "MANUAL"


def test_devotee_token_registration_lookup_and_status_progression(client):
    created = client.post(
        "/api/v1/tokens",
        json={
            "displayLabel": "Elder Devotee Group",
            "partySize": 3,
            "preferredLanguage": "ta",
            "needsAccessibility": True,
            "girivalamCompletedWindow": "Completed ~07:00 AM",
        },
    )
    assert created.status_code == 201
    tok = created.json()["data"]
    assert tok["tokenNumber"].startswith("DEMO-")
    assert tok["isDemo"] is True

    fetched = client.get(f"/api/v1/tokens/{tok['tokenNumber']}")
    assert fetched.status_code == 200
    assert fetched.json()["data"]["needsAccessibility"] is True

    op_token = _login(client, "operator_demo", "demo-operator-pass")
    progressed = client.patch(
        f"/api/v1/tokens/{tok['tokenNumber']}/status",
        headers={"Authorization": f"Bearer {op_token}"},
        json={"status": "ADMITTED"},
    )
    assert progressed.status_code == 200
    assert progressed.json()["data"]["status"] == "ADMITTED"


def test_simulation_comparison_csv_export_and_websocket(client):
    presets = client.get("/api/v1/simulation/presets")
    assert presets.status_code == 200
    assert len(presets.json()["data"]) == 10

    sim = client.post(
        "/api/v1/simulation/run",
        json={"scenario": "pournami_crowd", "mode": "COMPARISON", "durationMinutes": 25},
    )
    assert sim.status_code == 200
    data = sim.json()["data"]
    assert data["isSimulatedExperiment"] is True
    assert data["baseline"] is not None
    assert data["arunaFlow"]["summary"]["peakInnerOccupancyPct"] <= data["baseline"]["summary"]["peakInnerOccupancyPct"]

    csv_res = client.get("/api/v1/analytics/export.csv")
    assert csv_res.status_code == 200
    assert "occupancy_simulated" in csv_res.text

    with client.websocket_connect("/ws/live") as ws:
        snapshot = ws.receive_json()
        assert snapshot["type"] == "TELEMETRY_SNAPSHOT"
        assert len(snapshot["zones"]) == 4
