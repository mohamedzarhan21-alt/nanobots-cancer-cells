"""Admin-only account management, Doctor-role requests, logs and settings."""

from __future__ import annotations

from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select

from app.core.db import utcnow
from app.core.deps import AdminUser, DbSession, require_roles
from app.core.errors import ApiError
from app.core.security import hash_token, new_token
from app.models import (
    AuditLog,
    DoctorRequest,
    RequestStatus,
    Role,
    SecurityLog,
    Share,
    User,
    UserStatus,
)
from app.schemas.common import (
    AuditLogOut,
    DoctorDecisionIn,
    DoctorRequestAdminOut,
    ResetAccessOut,
    RoleChangeIn,
    SecurityLogOut,
    SettingsIn,
    SettingsOut,
    StatusChangeIn,
    UserOut,
)
from app.services import accounts, site_settings
from app.services.logs import record_audit

router = APIRouter(
    prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_roles(Role.ADMIN))]
)
PageLimit = Annotated[int, Query(ge=1, le=200)]
PageOffset = Annotated[int, Query(ge=0)]
RESET_TOKEN_HOURS = 24


def _get_user(db: DbSession, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise ApiError(404, "not_found", "Account not found")
    return user


@router.get("/users")
def list_users(
    db: DbSession,
    q: Annotated[str, Query(max_length=100)] = "",
    limit: PageLimit = 100,
    offset: PageOffset = 0,
) -> list[UserOut]:
    statement = select(User).order_by(User.id).limit(limit).offset(offset)
    if q:
        pattern = f"%{q.lower()}%"
        statement = statement.where(or_(User.email.like(pattern), User.name.ilike(pattern)))
    return [UserOut.model_validate(row) for row in db.scalars(statement)]


@router.put("/users/{user_id}/status")
def set_status(user_id: int, body: StatusChangeIn, admin: AdminUser, db: DbSession) -> UserOut:
    user = _get_user(db, user_id)
    if body.status == UserStatus.DISABLED:
        accounts.assert_not_last_admin(db, user)
        accounts.revoke_sessions(db, user.id)
    user.status = body.status
    record_audit(db, admin, "account.status", "user", user.id, str(body.status))
    db.commit()
    return UserOut.model_validate(user)


@router.put("/users/{user_id}/role")
def set_role(user_id: int, body: RoleChangeIn, admin: AdminUser, db: DbSession) -> UserOut:
    user = _get_user(db, user_id)
    if user.role == body.role:
        return UserOut.model_validate(user)
    if user.role == Role.ADMIN:
        accounts.assert_not_last_admin(db, user)
    if user.role == Role.DOCTOR:
        for share in db.scalars(
            select(Share).where(Share.doctor_id == user.id, Share.revoked_at.is_(None))
        ):
            share.revoked_at = utcnow()
    previous = user.role
    user.role = body.role
    if body.role == Role.DOCTOR:
        for pending in db.scalars(
            select(DoctorRequest).where(
                DoctorRequest.user_id == user.id, DoctorRequest.status == RequestStatus.PENDING
            )
        ):
            pending.status = RequestStatus.APPROVED
            pending.decided_by = admin.id
            pending.decided_at = utcnow()
    record_audit(db, admin, "account.role", "user", user.id, f"{previous} -> {body.role}")
    db.commit()
    return UserOut.model_validate(user)


@router.post("/users/{user_id}/reset-access")
def reset_access(user_id: int, admin: AdminUser, db: DbSession) -> ResetAccessOut:
    """Sign the account out everywhere and issue a one-time token. Passwords are never readable."""
    user = _get_user(db, user_id)
    token = new_token()
    expires = utcnow() + timedelta(hours=RESET_TOKEN_HOURS)
    user.reset_token_hash = hash_token(token)
    user.reset_expires_at = expires
    accounts.revoke_sessions(db, user.id)
    record_audit(db, admin, "account.reset_access", "user", user.id)
    db.commit()
    return ResetAccessOut(reset_token=token, expires_at=expires)


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: int, admin: AdminUser, db: DbSession) -> None:
    user = _get_user(db, user_id)
    if user.id == admin.id:
        raise ApiError(409, "use_profile", "Delete your own account from your profile")
    accounts.assert_not_last_admin(db, user)
    record_audit(db, admin, "account.delete", "user", user.id, user.email)
    db.delete(user)
    db.commit()


@router.get("/doctor-requests")
def list_doctor_requests(
    db: DbSession, status: RequestStatus | None = None
) -> list[DoctorRequestAdminOut]:
    statement = (
        select(DoctorRequest, User.name, User.email)
        .join(User, User.id == DoctorRequest.user_id)
        .order_by(DoctorRequest.id.desc())
    )
    if status is not None:
        statement = statement.where(DoctorRequest.status == status)
    return [
        DoctorRequestAdminOut(
            id=row.id,
            user_id=row.user_id,
            status=row.status,
            note=row.note,
            created_at=row.created_at,
            decided_at=row.decided_at,
            user_name=name,
            user_email=email,
        )
        for row, name, email in db.execute(statement)
    ]


@router.post("/doctor-requests/{request_id}/decision")
def decide_doctor_request(
    request_id: int, body: DoctorDecisionIn, admin: AdminUser, db: DbSession
) -> DoctorRequestAdminOut:
    row = db.get(DoctorRequest, request_id)
    if row is None:
        raise ApiError(404, "not_found", "Request not found")
    if row.status != RequestStatus.PENDING:
        raise ApiError(409, "already_decided", "This request was already decided")
    user = _get_user(db, row.user_id)
    row.status = RequestStatus.APPROVED if body.approve else RequestStatus.DECLINED
    row.decided_by = admin.id
    row.decided_at = utcnow()
    if body.approve and user.role == Role.USER:
        user.role = Role.DOCTOR
    record_audit(db, admin, "doctor_request.decide", "user", user.id, str(row.status))
    db.commit()
    return DoctorRequestAdminOut(
        id=row.id,
        user_id=row.user_id,
        status=row.status,
        note=row.note,
        created_at=row.created_at,
        decided_at=row.decided_at,
        user_name=user.name,
        user_email=user.email,
    )


@router.get("/audit")
def audit_log(
    db: DbSession,
    action: Annotated[str, Query(max_length=60)] = "",
    limit: PageLimit = 100,
    offset: PageOffset = 0,
) -> list[AuditLogOut]:
    statement = select(AuditLog).order_by(AuditLog.id.desc()).limit(limit).offset(offset)
    if action:
        statement = statement.where(AuditLog.action.startswith(action))
    return [AuditLogOut.model_validate(row) for row in db.scalars(statement)]


@router.get("/security")
def security_log(
    db: DbSession,
    event: Annotated[str, Query(max_length=40)] = "",
    limit: PageLimit = 100,
    offset: PageOffset = 0,
) -> list[SecurityLogOut]:
    statement = select(SecurityLog).order_by(SecurityLog.id.desc()).limit(limit).offset(offset)
    if event:
        statement = statement.where(SecurityLog.event == event)
    return [SecurityLogOut.model_validate(row) for row in db.scalars(statement)]


@router.put("/settings")
def update_settings(body: SettingsIn, admin: AdminUser, db: DbSession) -> SettingsOut:
    site_settings.save(db, body.site_name, body.default_language)
    record_audit(db, admin, "settings.update", "settings", "site", body.site_name)
    db.commit()
    return site_settings.read(db)
