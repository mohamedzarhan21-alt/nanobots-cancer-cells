"""Schemas for website content and its Doctor review."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.models import PublishStatus, ReviewStatus

Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=80)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Body = Annotated[str, StringConstraints(max_length=20000)]
Reference = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]


class ContentWrite(BaseModel):
    slug: Slug
    title_en: Title = ""
    title_ar: Title = ""
    body_en: Body = ""
    body_ar: Body = ""
    references: Annotated[list[Reference], Field(max_length=30)] = []
    is_medical: bool = False


class ContentPatch(BaseModel):
    title_en: Title | None = None
    title_ar: Title | None = None
    body_en: Body | None = None
    body_ar: Body | None = None
    references: Annotated[list[Reference], Field(max_length=30)] | None = None


class ReviewIn(BaseModel):
    accurate: bool
    comment: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] = ""


class PublicContentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    slug: str
    title_en: str
    title_ar: str
    body_en: str
    body_ar: str
    references: list[str]
    is_medical: bool
    published_at: datetime | None


class ManagedContentOut(PublicContentOut):
    id: int
    status: PublishStatus
    review_status: ReviewStatus
    review_comment: str
    author_id: int | None
    last_edited_by: int | None
    reviewed_by: int | None
    reviewed_at: datetime | None
    updated_at: datetime
