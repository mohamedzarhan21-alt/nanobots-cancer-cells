"""Public Learn content and the staff content workflow."""

from __future__ import annotations

from fastapi import APIRouter
from sqlalchemy import select

from app.core.deps import AdminUser, DbSession, DoctorUser, StaffUser
from app.core.errors import ApiError
from app.models import ContentItem, PublishStatus
from app.schemas.content import (
    ContentPatch,
    ContentWrite,
    ManagedContentOut,
    PublicContentOut,
    ReviewIn,
)
from app.services import content as content_service

public_router = APIRouter(prefix="/api/content", tags=["content"])
manage_router = APIRouter(prefix="/api/manage/content", tags=["content-management"])


@public_router.get("")
def list_published(db: DbSession) -> list[PublicContentOut]:
    rows = db.scalars(
        select(ContentItem)
        .where(ContentItem.status == PublishStatus.PUBLISHED)
        .order_by(ContentItem.published_at)
    )
    return [PublicContentOut.model_validate(row) for row in rows]


@public_router.get("/{slug}")
def get_published(slug: str, db: DbSession) -> PublicContentOut:
    item = db.scalar(
        select(ContentItem).where(
            ContentItem.slug == slug, ContentItem.status == PublishStatus.PUBLISHED
        )
    )
    if item is None:
        raise ApiError(404, "not_found", "Page not found")
    return PublicContentOut.model_validate(item)


@manage_router.get("")
def list_managed(actor: StaffUser, db: DbSession) -> list[ManagedContentOut]:
    return [ManagedContentOut.model_validate(i) for i in content_service.list_for_staff(db, actor)]


@manage_router.get("/{item_id}")
def get_managed(item_id: int, actor: StaffUser, db: DbSession) -> ManagedContentOut:
    return ManagedContentOut.model_validate(content_service.get_item_for_staff(db, actor, item_id))


@manage_router.post("", status_code=201)
def create_managed(body: ContentWrite, actor: StaffUser, db: DbSession) -> ManagedContentOut:
    return ManagedContentOut.model_validate(content_service.create_item(db, actor, body))


@manage_router.patch("/{item_id}")
def edit_managed(
    item_id: int, body: ContentPatch, actor: StaffUser, db: DbSession
) -> ManagedContentOut:
    item = content_service.get_item_for_staff(db, actor, item_id)
    return ManagedContentOut.model_validate(content_service.edit_item(db, actor, item, body))


@manage_router.post("/{item_id}/review")
def review_managed(
    item_id: int, body: ReviewIn, doctor: DoctorUser, db: DbSession
) -> ManagedContentOut:
    item = content_service.get_item_for_staff(db, doctor, item_id)
    return ManagedContentOut.model_validate(content_service.review_item(db, doctor, item, body))


@manage_router.post("/{item_id}/publish")
def publish_managed(item_id: int, admin: AdminUser, db: DbSession) -> ManagedContentOut:
    item = content_service.get_item_for_staff(db, admin, item_id)
    return ManagedContentOut.model_validate(content_service.publish_item(db, admin, item))


@manage_router.post("/{item_id}/unpublish")
def unpublish_managed(item_id: int, admin: AdminUser, db: DbSession) -> ManagedContentOut:
    item = content_service.get_item_for_staff(db, admin, item_id)
    return ManagedContentOut.model_validate(content_service.unpublish_item(db, admin, item))


@manage_router.delete("/{item_id}", status_code=204)
def delete_managed(item_id: int, admin: AdminUser, db: DbSession) -> None:
    item = content_service.get_item_for_staff(db, admin, item_id)
    content_service.delete_item(db, admin, item)
