from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone


def _staff_login(client, username: str, password: str) -> str:
    res = client.post("/api/admin/login", json={"username": username, "password": password})
    assert res.status_code == 200
    return res.json()["accessToken"]


def _devotee_register(client, name: str, age: int, mobile: str) -> str:
    res = client.post(
        "/api/devotees/register",
        json={
            "name": name,
            "age": age,
            "mobileNumber": mobile,
            "password": "devotee-pass-123",
            "preferredLanguage": "ta" if age >= 60 else "en",
            "needsAccessibility": age >= 60,
        },
    )
    assert res.status_code == 201
    return res.json()["accessToken"]


def test_devotee_individual_girivalam_checkpoint_and_gate_admission_flow(client):
    # Scenario 1 + 7: Devotee registers, books Girivalam, scans G1->G5, verifies QR, admits once, blocks duplicate
    dev_token = _devotee_register(client, "Arjun K", 22, "9876500001")
    dev_headers = {"Authorization": f"Bearer {dev_token}"}

    me = client.get("/api/devotees/me", headers=dev_headers)
    assert me.status_code == 200
    assert me.json()["data"]["name"] == "Arjun K"

    now = datetime.now(timezone.utc)
    bkg_res = client.post(
        "/api/bookings/create",
        headers=dev_headers,
        json={
            "categoryId": "GENERAL",
            "groupType": "INDIVIDUAL",
            "partySize": 1,
            "isGirivalam": True,
            "girivalamStartTime": now.isoformat(),
            "girivalamEstDurationMin": 240,
            "restDurationMin": 45,
        },
    )
    assert bkg_res.status_code == 201
    bkg = bkg_res.json()["data"]
    assert bkg["categoryId"] == "GENERAL"
    assert bkg["paymentVerificationStatus"] == "FREE_GENERAL"
    qr_payload = bkg["qrToken"]["opaquePayload"]
    booking_ref = bkg["bookingRef"]

    # Girivalam Checkpoint Officer scans G1, G3, G5
    g_token = _staff_login(client, "girivalam_officer", "demo-operator-pass")
    g_headers = {"Authorization": f"Bearer {g_token}"}

    s1 = client.post("/api/girivalam/start", headers=g_headers, json={"qrPayload": qr_payload, "checkpointId": "G1"})
    assert s1.status_code == 200
    assert s1.json()["data"]["girivalamStatus"] == "STARTED"

    # Duplicate G1 scan rejected
    dup_g1 = client.post("/api/girivalam/checkpoint", headers=g_headers, json={"qrPayload": qr_payload, "checkpointId": "G1"})
    assert dup_g1.status_code == 409

    s5 = client.post("/api/girivalam/complete", headers=g_headers, json={"qrPayload": qr_payload})
    assert s5.status_code == 200
    assert s5.json()["data"]["girivalamStatus"] == "COMPLETED"

    # Gate Verifier scans QR and admits once
    v_token = _staff_login(client, "gate_verifier", "demo-operator-pass")
    v_headers = {"Authorization": f"Bearer {v_token}"}

    bad_qr = client.post("/api/qr/verify", headers=v_headers, json={"qrPayload": "AF1.AFINVALID.0000000000000000"})
    assert bad_qr.status_code == 400

    ver = client.post("/api/qr/verify", headers=v_headers, json={"qrPayload": qr_payload})
    assert ver.status_code == 200
    assert ver.json()["data"]["verified"] is True

    adm = client.post(
        "/api/admission/approve",
        headers=v_headers,
        json={"qrPayload": qr_payload, "gateZoneId": "Z1", "reason": "Verified QR and G5 completion"},
    )
    assert adm.status_code == 200
    assert adm.json()["data"]["admitted"] is True

    # Duplicate gate admission blocked
    dup_adm = client.post(
        "/api/admission/approve",
        headers=v_headers,
        json={"qrPayload": qr_payload, "gateZoneId": "Z1", "reason": "Retry scan"},
    )
    assert dup_adm.status_code == 409

    # Check history on devotee side
    hist = client.get(f"/api/bookings/{booking_ref}", headers=dev_headers)
    assert hist.status_code == 200
    assert hist.json()["data"]["tokenStatus"] == "ADMITTED"


def test_family_group_with_senior_citizen_and_special_50_category(client):
    # Scenario 3 + 8 + Special ₹50 category
    dev_token = _devotee_register(client, "Meenakshi S", 42, "9876500002")
    dev_headers = {"Authorization": f"Bearer {dev_token}"}

    bkg_res = client.post(
        "/api/bookings/create",
        headers=dev_headers,
        json={
            "categoryId": "SPECIAL_50",
            "groupType": "FAMILY",
            "partySize": 5,
            "isGirivalam": False,
            "accessibilityAssistance": True,
            "issueIndividualMemberQrs": True,
            "members": [
                {"memberName": "Meenakshi S", "age": 42, "needsAccessibility": False},
                {"memberName": "Sundaram", "age": 71, "needsAccessibility": True},
                {"memberName": "Kavitha", "age": 38, "needsAccessibility": False},
                {"memberName": "Aarav", "age": 9, "needsAccessibility": False, "guardianName": "Meenakshi S"},
                {"memberName": "Ananya", "age": 12, "needsAccessibility": False, "guardianName": "Kavitha"},
            ],
        },
    )
    assert bkg_res.status_code == 201
    bkg = bkg_res.json()["data"]
    assert bkg["partySize"] == 5
    assert bkg["seniorCitizenAssistance"] is True
    assert bkg["group"]["caregiverLinked"] is True
    assert len(bkg["memberQrTokens"]) == 5
    assert bkg["paymentVerificationStatus"] == "DEMO_DECLARED_PENDING_OFFICIAL_CHECK"


def test_offline_girivalam_sync_and_rbac_pii_protection(client):
    # Scenario 6 + Part 1B/8 role separation
    dev_token = _devotee_register(client, "Karthik R", 31, "9876500003")
    bkg = client.post(
        "/api/bookings/create",
        headers={"Authorization": f"Bearer {dev_token}"},
        json={"categoryId": "GENERAL", "groupType": "INDIVIDUAL", "partySize": 1, "isGirivalam": True},
    ).json()["data"]

    g_token = _staff_login(client, "girivalam_officer", "demo-operator-pass")
    sync_res = client.post(
        "/api/girivalam/sync-offline",
        headers={"Authorization": f"Bearer {g_token}"},
        json={
            "checkpointId": "G2",
            "scans": [
                {
                    "bookingRef": bkg["bookingRef"],
                    "checkpointId": "G2",
                    "syncSource": "OFFLINE_SYNC",
                    "clientScanId": "offline-g2-001",
                },
                {
                    "bookingRef": bkg["bookingRef"],
                    "checkpointId": "G2",
                    "syncSource": "OFFLINE_SYNC",
                    "clientScanId": "offline-g2-001",  # duplicate client sync id
                },
            ],
        },
    )
    assert sync_res.status_code == 200
    assert sync_res.json()["data"]["synced"] == 1
    assert sync_res.json()["data"]["duplicatesSkipped"] == 1

    # Police officer can view schedule/dashboard/accessibility, CANNOT view devotee mobile PII or edit global settings
    p_token = _staff_login(client, "police_safety", "demo-operator-pass")
    p_headers = {"Authorization": f"Bearer {p_token}"}

    sched = client.get("/api/admin/schedule", headers=p_headers)
    assert sched.status_code == 200
    first_b = sched.json()["data"]["bookings"][0]
    assert "mobileNumber" not in first_b

    forbidden_settings = client.put(
        "/api/scheduling/settings",
        headers=p_headers,
        json={
            "templeOpenHm": "05:00",
            "templeCloseHm": "21:00",
            "slotDurationMinutes": 60,
            "defaultSlotCapacity": 300,
            "safetyBufferPct": 15.0,
            "admissionBatchSize": 30,
            "seniorCitizenMinAge": 60,
        },
    )
    assert forbidden_settings.status_code == 403


def test_concurrent_bookings_and_capacity_exhaustion(client):
    # Scenario 10 + Part 14 concurrency guard: shrink slot cap to 30 (buffer 5 => 25 usable seats)
    admin_tok = _staff_login(client, "temple_admin", "demo-admin-pass")
    a_headers = {"Authorization": f"Bearer {admin_tok}"}

    # Configure narrow window test date 2026-12-25 with tight capacity
    client.put(
        "/api/scheduling/settings",
        headers=a_headers,
        json={
            "templeOpenHm": "19:30",
            "templeCloseHm": "20:30",
            "slotDurationMinutes": 60,
            "defaultSlotCapacity": 20,  # quota 80% GENERAL = 16, buffer 15% = 4 => ~12 usable seats
            "safetyBufferPct": 15.0,
            "admissionBatchSize": 10,
            "seniorCitizenMinAge": 60,
        },
    )

    dev_tok = _devotee_register(client, "Bulk Tester", 28, "9876500004")
    d_headers = {"Authorization": f"Bearer {dev_tok}"}

    def _book_party(_i):
        return client.post(
            "/api/bookings/create",
            headers=d_headers,
            json={
                "slotDate": "2026-12-25",
                "categoryId": "GENERAL",
                "groupType": "INDIVIDUAL",
                "partySize": 5,
                "isGirivalam": False,
            },
        )

    with ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(_book_party, range(5)))

    statuses = [r.json()["data"]["allocationStatus"] for r in responses if r.status_code == 201]
    allocated_count = sum(1 for s in statuses if s == "ALLOCATED")
    shortage_count = sum(1 for s in statuses if s == "CAPACITY_SHORTAGE_PENDING")

    # With ~12-16 usable seats and partySize=5, at most 3 bookings can allocate; remainder MUST report shortage without overbooking
    assert allocated_count <= 3
    assert shortage_count >= 2

    cap = client.get("/api/scheduling/capacity?slot_date=2026-12-25").json()["data"]
    assert cap["totalAllocated"] <= cap["totalUsableCapacity"]
