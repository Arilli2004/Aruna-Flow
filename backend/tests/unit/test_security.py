from datetime import datetime, timedelta, timezone
import pytest
from app.security.passwords import hash_password, verify_password
from app.security.rate_limiter import SlidingWindowRateLimiter
from app.security.rbac import Permission, Role, has_permission
from app.security.tokens import TokenValidationError, create_access_token, decode_access_token


def test_password_hashing_and_verification():
    hashed = hash_password("aruna-demo-secret")
    assert hashed.startswith("pbkdf2_sha256$")
    assert verify_password("aruna-demo-secret", hashed) is True
    assert verify_password("wrong-password", hashed) is False
    assert verify_password("aruna-demo-secret", "malformed-hash") is False


def test_jwt_create_decode_and_expiry_checks():
    secret = "test-secret-minimum-thirty-two-characters"
    now = datetime(2026, 12, 11, 8, 0, tzinfo=timezone.utc)
    token = create_access_token(
        subject="usr_01",
        username="operator_demo",
        role="OPERATOR",
        display_name="Operator",
        secret=secret,
        issuer="aruna-test",
        audience="aruna-clients",
        expire_minutes=30,
        now=now,
    )

    claims = decode_access_token(
        token,
        secret=secret,
        issuer="aruna-test",
        audience="aruna-clients",
        now=now + timedelta(minutes=10),
    )
    assert claims["sub"] == "usr_01"
    assert claims["role"] == "OPERATOR"

    with pytest.raises(TokenValidationError):
        decode_access_token(
            token,
            secret=secret,
            issuer="aruna-test",
            audience="aruna-clients",
            now=now + timedelta(minutes=31),
        )

    with pytest.raises(TokenValidationError):
        decode_access_token(
            token,
            secret="wrong-secret-minimum-thirty-two-characters",
            issuer="aruna-test",
            audience="aruna-clients",
            now=now,
        )


def test_rbac_keeps_gov_reviewer_read_only():
    assert has_permission(Role.GOV_REVIEWER.value, Permission.DASHBOARD_READ) is True
    assert has_permission(Role.GOV_REVIEWER.value, Permission.AUDIT_READ) is True
    assert has_permission(Role.GOV_REVIEWER.value, Permission.ADMISSION_DECIDE) is False
    assert has_permission(Role.GOV_REVIEWER.value, Permission.ZONES_CONFIGURE) is False

    assert has_permission(Role.OPERATOR.value, Permission.ADMISSION_DECIDE) is True
    assert has_permission(Role.OPERATOR.value, Permission.ZONES_CONFIGURE) is False
    assert has_permission(Role.SUPERVISOR.value, Permission.ZONES_CONFIGURE) is True


def test_sliding_window_rate_limiter_blocks_excess_requests():
    limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
    assert limiter.check_and_record("127.0.0.1", now=100.0)[0] is True
    assert limiter.check_and_record("127.0.0.1", now=110.0)[0] is True
    allowed, retry_after = limiter.check_and_record("127.0.0.1", now=120.0)
    assert allowed is False
    assert retry_after >= 1
    assert limiter.check_and_record("127.0.0.1", now=161.0)[0] is True
