"""Schemas for accounts, profile, requests, logs and settings."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

from app.models import RequestStatus, Role, UserStatus

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Password = Annotated[str, Field(min_length=10, max_length=128)]
LanguageCode = Literal["en", "ar"]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RegisterIn(BaseModel):
    email: EmailStr
    name: Name
    password: Password
    language: LanguageCode = "en"


class LoginIn(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(min_length=1, max_length=128)]


class ProfileUpdateIn(BaseModel):
    """Only these fields can change. Unknown fields such as `role` are dropped by validation."""

    name: Name | None = None
    language: LanguageCode | None = None


class PasswordChangeIn(BaseModel):
    current_password: Annotated[str, Field(min_length=1, max_length=128)]
    new_password: Password


class DeleteAccountIn(BaseModel):
    password: Annotated[str, Field(min_length=1, max_length=128)]


class ResetPasswordIn(BaseModel):
    token: Annotated[str, Field(min_length=10, max_length=200)]
    new_password: Password


class UserOut(ORMModel):
    id: int
    email: str
    name: str
    role: Role
    status: UserStatus
    language: str
    created_at: datetime


class SessionOut(BaseModel):
    user: UserOut
    csrf_token: str
    doctor_request: RequestStatus | None = None


class DoctorBrief(ORMModel):
    id: int
    name: str


class DoctorRequestIn(BaseModel):
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""


class DoctorRequestOut(ORMModel):
    id: int
    user_id: int
    status: RequestStatus
    note: str
    created_at: datetime
    decided_at: datetime | None


class DoctorRequestAdminOut(DoctorRequestOut):
    user_name: str
    user_email: str


class DoctorDecisionIn(BaseModel):
    approve: bool


class RoleChangeIn(BaseModel):
    role: Role


class StatusChangeIn(BaseModel):
    status: UserStatus


class ResetAccessOut(BaseModel):
    reset_token: str
    expires_at: datetime


class AuditLogOut(ORMModel):
    id: int
    actor_email: str
    action: str
    target_type: str
    target_id: str
    detail: str
    result: str
    created_at: datetime


class SecurityLogOut(ORMModel):
    id: int
    event: str
    user_id: int | None
    email_attempted: str
    ip: str
    path: str
    detail: str
    created_at: datetime


class SettingsOut(BaseModel):
    site_name: str
    default_language: LanguageCode
    model_provider: str
    model_connected: bool


class SettingsIn(BaseModel):
    site_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    default_language: LanguageCode
