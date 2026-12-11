import base64
import hashlib
import hmac
import secrets

PBKDF2_ITERATIONS = 310_000
ALGORITHM_TAG = "pbkdf2_sha256"


def hash_password(password: str) -> str:
    """Hash a password with a per-user 128-bit cryptographic salt using PBKDF2-SHA256."""
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters long")
    salt = secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    salt_b64 = base64.urlsafe_b64encode(salt).decode("ascii")
    hash_b64 = base64.urlsafe_b64encode(derived).decode("ascii")
    return f"{ALGORITHM_TAG}${PBKDF2_ITERATIONS}${salt_b64}${hash_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification of a plaintext password against a stored PBKDF2 hash."""
    try:
        tag, iter_str, salt_b64, hash_b64 = stored_hash.split("$", 3)
        if tag != ALGORITHM_TAG:
            return False
        iterations = int(iter_str)
        salt = base64.urlsafe_b64decode(salt_b64.encode("ascii"))
        expected = base64.urlsafe_b64decode(hash_b64.encode("ascii"))
    except (ValueError, TypeError):
        return False

    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(actual, expected)
