"""Registration, login, logout, session info and password reset."""

from __future__ import annotations

from fastapi import APIRouter, Request, Response
from sqlalchemy import select

from app.core.config import get_settings
from app.core.db import utcnow
from app.core.deps import CurrentSession, CurrentUser, DbSession
from app.core.errors import ApiError
from app.core.security import hash_token
from app.models import DoctorRequest, Role, SessionRecord, User, UserStatus
from app.schemas.common import LoginIn, RegisterIn, ResetPasswordIn, SessionOut, UserOut
from app.services import accounts
from app.services.logs import record_security

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _set_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        settings.session_cookie_name,
        token,
        max_age=settings.session_ttl_hours * 3600,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )


def _latest_request_status(db: DbSession, user: User):  # type: ignore[no-untyped-def]
    if user.role != Role.USER:
        return None
    return db.scalar(
        select(DoctorRequest.status)
        .where(DoctorRequest.user_id == user.id)
        .order_by(DoctorRequest.id.desc())
        .limit(1)
    )


def session_payload(db: DbSession, user: User, record: SessionRecord) -> SessionOut:
    return SessionOut(
        user=UserOut.model_validate(user),
        csrf_token=record.csrf_token,
        doctor_request=_latest_request_status(db, user),
    )


@router.post("/register", status_code=201)
def register(body: RegisterIn, request: Request, response: Response, db: DbSession) -> SessionOut:
    user = accounts.register_user(db, request, body.email, body.name, body.password, body.language)
    token, record = accounts.create_session(db, user)
    _set_cookie(response, token)
    return session_payload(db, user, record)


@router.post("/login")
def login(body: LoginIn, request: Request, response: Response, db: DbSession) -> SessionOut:
    user = accounts.authenticate(db, request, body.email, body.password)
    token, record = accounts.create_session(db, user)
    _set_cookie(response, token)
    return session_payload(db, user, record)


@router.post("/logout", status_code=204)
def logout(response: Response, record: CurrentSession, db: DbSession) -> None:
    db.delete(record)
    db.commit()
    response.delete_cookie(get_settings().session_cookie_name, path="/")


@router.get("/me")
def me(user: CurrentUser, record: CurrentSession, db: DbSession) -> SessionOut:
    return session_payload(db, user, record)


@router.post("/reset-password", status_code=204)
def reset_password(body: ResetPasswordIn, request: Request, db: DbSession) -> None:
    """Finish an Admin-started access reset using the one-time token."""
    user = db.scalar(select(User).where(User.reset_token_hash == hash_token(body.token)))
    expired = user is None or user.reset_expires_at is None or user.reset_expires_at <= utcnow()
    if user is None or expired or user.status != UserStatus.ACTIVE:
        record_security(db, "reset_failed", ip=accounts.client_ip(request), path=request.url.path)
        raise ApiError(400, "invalid_reset_token", "This reset link is not valid or has expired")
    accounts.change_password(db, user, body.new_password, keep_session_id=None)
    db.commit()
