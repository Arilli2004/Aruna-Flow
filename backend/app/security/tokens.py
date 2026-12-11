import base64
import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone
from typing import Any


class TokenValidationError(Exception):
    """Raised when an access token is malformed, expired, or has an invalid signature."""


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * ((4 - len(data) % 4) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


def create_access_token(
    *,
    subject: str,
    username: str,
    role: str,
    display_name: str,
    secret: str,
    issuer: str,
    audience: str,
    expire_minutes: int,
    now: datetime | None = None,
) -> str:
    issued_at = now or datetime.now(timezone.utc)
    expires_at = issued_at + timedelta(minutes=expire_minutes)

    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": subject,
        "username": username,
        "role": role,
        "name": display_name,
        "iss": issuer,
        "aud": audience,
        "iat": int(issued_at.timestamp()),
        "exp": int(expires_at.timestamp()),
    }

    header_segment = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_segment = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_segment}.{payload_segment}".encode("ascii")
    signature = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_segment}.{payload_segment}.{_b64url_encode(signature)}"


def decode_access_token(
    token: str,
    *,
    secret: str,
    issuer: str,
    audience: str,
    now: datetime | None = None,
) -> dict[str, Any]:
    parts = token.split(".")
    if len(parts) != 3:
        raise TokenValidationError("Malformed JWT structure")

    header_segment, payload_segment, sig_segment = parts
    try:
        header = json.loads(_b64url_decode(header_segment))
        payload = json.loads(_b64url_decode(payload_segment))
        provided_sig = _b64url_decode(sig_segment)
    except Exception as exc:
        raise TokenValidationError("Invalid token encoding") from exc

    # Explicitly reject alg:none or unexpected algorithms
    if header.get("alg") != "HS256" or header.get("typ") != "JWT":
        raise TokenValidationError("Unsupported JWT algorithm")

    signing_input = f"{header_segment}.{payload_segment}".encode("ascii")
    expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    if not hmac.compare_digest(provided_sig, expected_sig):
        raise TokenValidationError("Invalid token signature")

    check_time = now or datetime.now(timezone.utc)
    exp = payload.get("exp")
    if not isinstance(exp, int) or int(check_time.timestamp()) >= exp:
        raise TokenValidationError("Token expired")

    if payload.get("iss") != issuer or payload.get("aud") != audience:
        raise TokenValidationError("Invalid token issuer or audience")

    if not payload.get("sub") or not payload.get("role"):
        raise TokenValidationError("Missing required identity claims")

    return payload
