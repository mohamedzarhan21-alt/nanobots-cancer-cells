"""Authentication, role and CSRF dependencies. Deny by default: routes opt in to being public."""

from __future__ import annotations

import secrets
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db, utcnow
from app.core.errors import ApiError
from app.core.security import hash_token
from app.models import Role, SessionRecord, User, UserStatus
from app.services.logs import record_security

SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
DbSession = Annotated[Session, Depends(get_db)]


def load_session(request: Request, db: Session) -> SessionRecord | None:
    """Return the valid session for the request cookie, cached on the request."""
    if getattr(request.state, "session_loaded", False):
        record_cached: SessionRecord | None = request.state.session_record
        return record_cached
    record: SessionRecord | None = None
    token = request.cookies.get(get_settings().session_cookie_name)
    if token:
        record = db.scalar(
            select(SessionRecord).where(SessionRecord.token_hash == hash_token(token))
        )
        if record is not None and record.expires_at <= utcnow():
            db.delete(record)
            db.commit()
            record = None
    request.state.session_record = record
    request.state.session_loaded = True
    return record


def current_session(request: Request, db: DbSession) -> SessionRecord:
    record = load_session(request, db)
    if record is None:
        raise ApiError(401, "not_authenticated", "Please log in")
    return record


def current_user(request: Request, db: DbSession) -> User:
    """The signed-in user. The role always comes from the database, never from the client."""
    record = current_session(request, db)
    user = db.get(User, record.user_id)
    if user is None or user.status != UserStatus.ACTIVE:
        raise ApiError(401, "not_authenticated", "Please log in")
    request.state.user_id = user.id
    return user


CurrentSession = Annotated[SessionRecord, Depends(current_session)]
CurrentUser = Annotated[User, Depends(current_user)]


def require_roles(*roles: Role) -> Callable[[User], User]:
    """Build a dependency that only lets the listed roles through."""

    def dependency(user: CurrentUser) -> User:
        if user.role not in roles:
            raise ApiError(403, "forbidden", "You do not have permission for this action")
        return user

    return dependency


AdminUser = Annotated[User, Depends(require_roles(Role.ADMIN))]
DoctorUser = Annotated[User, Depends(require_roles(Role.DOCTOR))]
StaffUser = Annotated[User, Depends(require_roles(Role.DOCTOR, Role.ADMIN))]
RegularUser = Annotated[User, Depends(require_roles(Role.USER))]


def csrf_guard(request: Request, db: DbSession) -> None:
    """Require the CSRF header on state-changing requests made with a session cookie."""
    if request.method in SAFE_METHODS:
        return
    record = load_session(request, db)
    if record is None:
        return
    supplied = request.headers.get("x-csrf-token", "")
    if not secrets.compare_digest(supplied, record.csrf_token):
        record_security(
            db,
            "csrf_rejected",
            user_id=record.user_id,
            ip=request.client.host if request.client else "",
            path=request.url.path,
        )
        raise ApiError(403, "csrf_invalid", "Security check failed. Reload the page.")
