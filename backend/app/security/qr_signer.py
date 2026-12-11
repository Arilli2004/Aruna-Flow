import hashlib
import hmac
import secrets


def generate_opaque_qr_token(secret: str) -> tuple[str, str]:
    """
    Generate an opaque, HMAC-SHA256 signed QR token containing zero personal data.
    Format: AF1.<token_uid>.<sig16>
    """
    token_uid = f"AF{secrets.token_hex(6).upper()}"
    sig = hmac.new(secret.encode("utf-8"), token_uid.encode("ascii"), hashlib.sha256).hexdigest()[:16].upper()
    opaque_payload = f"AF1.{token_uid}.{sig}"
    return token_uid, opaque_payload


def verify_opaque_qr_signature(opaque_payload: str, secret: str) -> tuple[bool, str | None]:
    """Validate opaque QR structure and cryptographic signature in constant time."""
    parts = opaque_payload.strip().split(".")
    if len(parts) != 3 or parts[0] != "AF1":
        return False, None
    _, token_uid, provided_sig = parts
    if not token_uid.startswith("AF") or len(provided_sig) != 16:
        return False, None
    expected_sig = (
        hmac.new(secret.encode("utf-8"), token_uid.encode("ascii"), hashlib.sha256)
        .hexdigest()[:16]
        .upper()
    )
    if not hmac.compare_digest(provided_sig.upper(), expected_sig):
        return False, None
    return True, token_uid
