"""Own profile, password, account deletion and Doctor-role requests."""

from __future__ import annotations

from fastapi import APIRouter, Response
from sqlalchemy import select

from app.core.config import get_settings
from app.core.deps import CurrentSession, CurrentUser, DbSession, RegularUser
from app.core.errors import ApiError
from app.core.security import get_password_service
from app.models import DoctorRequest, RequestStatus
from app.schemas.common import (
    DeleteAccountIn,
    DoctorRequestIn,
    DoctorRequestOut,
    PasswordChangeIn,
    ProfileUpdateIn,
    UserOut,
)
from app.services import accounts
from app.services.logs import record_audit

router = APIRouter(prefix="/api", tags=["profile"])


@router.patch("/profile")
def update_profile(body: ProfileUpdateIn, user: CurrentUser, db: DbSession) -> UserOut:
    if body.name is not None:
        user.name = body.name
    if body.language is not None:
        user.language = body.language
    db.commit()
    return UserOut.model_validate(user)


@router.post("/profile/password", status_code=204)
def change_password(
    body: PasswordChangeIn, user: CurrentUser, session: CurrentSession, db: DbSession
) -> None:
    if not get_password_service().verify(user.password_hash, body.current_password):
        raise ApiError(400, "wrong_password", "The current password is not correct")
    accounts.change_password(db, user, body.new_password, keep_session_id=session.id)
    db.commit()


@router.post("/profile/delete-account", status_code=204)
def delete_account(
    body: DeleteAccountIn, user: CurrentUser, response: Response, db: DbSession
) -> None:
    if not get_password_service().verify(user.password_hash, body.password):
        raise ApiError(400, "wrong_password", "The password is not correct")
    accounts.assert_not_last_admin(db, user)
    record_audit(db, user, "account.self_delete", "user", user.id)
    db.delete(user)
    db.commit()
    response.delete_cookie(get_settings().session_cookie_name, path="/")


@router.post("/doctor-requests", status_code=201)
def request_doctor_role(
    body: DoctorRequestIn, user: RegularUser, db: DbSession
) -> DoctorRequestOut:
    existing = db.scalar(
        select(DoctorRequest.id).where(
            DoctorRequest.user_id == user.id, DoctorRequest.status == RequestStatus.PENDING
        )
    )
    if existing is not None:
        raise ApiError(409, "request_pending", "You already have a pending request")
    request_row = DoctorRequest(user_id=user.id, note=body.note)
    db.add(request_row)
    db.commit()
    return DoctorRequestOut.model_validate(request_row)


@router.get("/doctor-requests/mine")
def my_doctor_requests(user: CurrentUser, db: DbSession) -> list[DoctorRequestOut]:
    rows = db.scalars(
        select(DoctorRequest)
        .where(DoctorRequest.user_id == user.id)
        .order_by(DoctorRequest.id.desc())
    )
    return [DoctorRequestOut.model_validate(row) for row in rows]
