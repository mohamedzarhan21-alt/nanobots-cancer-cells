"""Enumerations shared by models, schemas and services."""

from __future__ import annotations

from enum import StrEnum


class Role(StrEnum):
    USER = "user"
    DOCTOR = "doctor"
    ADMIN = "admin"


class UserStatus(StrEnum):
    ACTIVE = "active"
    DISABLED = "disabled"


class RequestStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    DECLINED = "declined"


class PublishStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"


class ReviewStatus(StrEnum):
    NOT_REQUIRED = "not_required"
    PENDING = "pending"
    ACCURATE = "accurate"
    NEEDS_CHANGES = "needs_changes"


class Language(StrEnum):
    EN = "en"
    AR = "ar"
