"""Account lifecycle: registration, login, sessions, password changes and role rules."""

from __future__ import annotations

from datetime import timedelta

from fastapi import Request
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import utcnow
from app.core.errors import ApiError
from app.core.security import get_password_service, hash_token, new_token
from app.models import Role, SessionRecord, User, UserStatus
from app.services.logs import record_security


def client_ip(request: Request) -> str:
    return request.client.host if request.client else ""


def normalize_email(email: str) -> str:
    return email.strip().lower()


def find_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == normalize_email(email)))


def register_user(
    db: Session, request: Request, email: str, name: str, password: str, language: str
) -> User:
    """Create a plain User account. The role is never taken from the client."""
    limiter = request.app.state.register_hits
    ip = client_ip(request)
    if limiter.is_blocked(ip):
        record_security(db, "register_throttled", ip=ip, path=request.url.path)
        raise ApiError(429, "too_many_attempts", "Too many attempts. Try again later.")
    limiter.record(ip)
    if find_user_by_email(db, email):
        raise ApiError(409, "email_unavailable", "This email cannot be used")
    user = User(
        email=normalize_email(email),
        name=name.strip(),
        password_hash=get_password_service().hash(password),
        role=Role.USER,
        status=UserStatus.ACTIVE,
        language=language,
    )
    db.add(user)
    db.commit()
    return user


def authenticate(db: Session, request: Request, email: str, password: str) -> User:
    """Check credentials. Every failure returns the same error and is throttled."""
    limiter = request.app.state.login_failures
    ip = client_ip(request)
    address = normalize_email(email)
    key = f"{ip}|{address}"
    if limiter.is_blocked(key):
        record_security(db, "login_throttled", email=address, ip=ip, path=request.url.path)
        raise ApiError(429, "too_many_attempts", "Too many attempts. Try again later.")
    passwords = get_password_service()
    user = find_user_by_email(db, address)
    verified = False
    if user is None:
        passwords.burn_time(password)
    else:
        verified = (
            passwords.verify(user.password_hash, password) and user.status == UserStatus.ACTIVE
        )
    if user is None or not verified:
        limiter.record(key)
        record_security(
            db,
            "login_failed",
            user_id=user.id if user else None,
            email=address,
            ip=ip,
            path=request.url.path,
        )
        raise ApiError(401, "invalid_credentials", "Email or password is incorrect")
    limiter.reset(key)
    return user


def create_session(db: Session, user: User) -> tuple[str, SessionRecord]:
    """Create a login session; only the token hash is stored."""
    settings = get_settings()
    token = new_token()
    record = SessionRecord(
        token_hash=hash_token(token),
        csrf_token=new_token(),
        user_id=user.id,
        expires_at=utcnow() + timedelta(hours=settings.session_ttl_hours),
    )
    db.add(record)
    db.commit()
    return token, record


def revoke_sessions(db: Session, user_id: int, keep_session_id: int | None = None) -> None:
    """Delete a user's sessions (all of them, or all but the current one)."""
    statement = delete(SessionRecord).where(SessionRecord.user_id == user_id)
    if keep_session_id is not None:
        statement = statement.where(SessionRecord.id != keep_session_id)
    db.execute(statement)


def count_active_admins(db: Session) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(User)
            .where(User.role == Role.ADMIN, User.status == UserStatus.ACTIVE)
        )
        or 0
    )


def assert_not_last_admin(db: Session, user: User) -> None:
    """Block any change that would leave the site without an active Admin."""
    if (
        user.role == Role.ADMIN
        and user.status == UserStatus.ACTIVE
        and count_active_admins(db) <= 1
    ):
        raise ApiError(409, "last_admin", "The last remaining Admin cannot be removed or disabled")


def change_password(
    db: Session, user: User, new_password: str, keep_session_id: int | None
) -> None:
    user.password_hash = get_password_service().hash(new_password)
    user.reset_token_hash = None
    user.reset_expires_at = None
    revoke_sessions(db, user.id, keep_session_id)
