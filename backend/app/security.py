import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import jwt

_ITERATIONS = 200_000


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), _ITERATIONS)
    return f"{salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    salt, expected = stored_hash.split("$", 1)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), _ITERATIONS)
    return hmac.compare_digest(digest.hex(), expected)


def create_access_token(subject: str, secret: str, algorithm: str, minutes: int) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    return jwt.encode({"sub": subject, "exp": expires_at}, secret, algorithm=algorithm)


def decode_access_token(token: str, secret: str, algorithm: str) -> str | None:
    """Return the token subject, or None when the token is invalid or expired."""
    try:
        return jwt.decode(token, secret, algorithms=[algorithm])["sub"]
    except jwt.PyJWTError:
        return None
