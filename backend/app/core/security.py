"""Password hashing (Argon2id) and opaque token helpers."""

from __future__ import annotations

import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import get_settings


class PasswordService:
    """Hashes and verifies passwords with Argon2id. Plain text is never stored."""

    def __init__(self, time_cost: int, memory_cost_kib: int) -> None:
        self._hasher = PasswordHasher(time_cost=time_cost, memory_cost=memory_cost_kib)
        self._dummy_hash = self._hasher.hash(secrets.token_urlsafe(16))

    def hash(self, password: str) -> str:
        return self._hasher.hash(password)

    def verify(self, password_hash: str, password: str) -> bool:
        try:
            return self._hasher.verify(password_hash, password)
        except (VerificationError, InvalidHashError):
            return False

    def burn_time(self, password: str) -> None:
        """Spend the same work as a real check so unknown accounts are not distinguishable."""
        self.verify(self._dummy_hash, password)


_service: PasswordService | None = None


def get_password_service() -> PasswordService:
    """Return the process-wide password service built from settings."""
    global _service
    if _service is None:
        settings = get_settings()
        _service = PasswordService(settings.argon2_time_cost, settings.argon2_memory_cost_kib)
    return _service


def new_token() -> str:
    """Return a new random URL-safe token."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Return the SHA-256 hex digest used to store tokens at rest."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
