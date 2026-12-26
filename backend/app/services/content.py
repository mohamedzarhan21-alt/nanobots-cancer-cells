"""Content workflow: drafts, Doctor review and publishing, with separation of duty."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import utcnow
from app.core.errors import ApiError
from app.models import ContentItem, PublishStatus, ReviewStatus, Role, User
from app.schemas.content import ContentPatch, ContentWrite, ReviewIn
from app.services.logs import record_audit


def get_item_for_staff(db: Session, actor: User, item_id: int) -> ContentItem:
    """Admins see every item; Doctors only medical ones."""
    item = db.get(ContentItem, item_id)
    if item is None or (actor.role == Role.DOCTOR and not item.is_medical):
        raise ApiError(404, "not_found", "Content item not found")
    return item


def list_for_staff(db: Session, actor: User) -> list[ContentItem]:
    statement = select(ContentItem).order_by(ContentItem.updated_at.desc())
    if actor.role == Role.DOCTOR:
        statement = statement.where(ContentItem.is_medical.is_(True))
    return list(db.scalars(statement))


def create_item(db: Session, actor: User, data: ContentWrite) -> ContentItem:
    if actor.role == Role.DOCTOR and not data.is_medical:
        raise ApiError(403, "forbidden", "Doctors can only write medical content")
    if db.scalar(select(ContentItem.id).where(ContentItem.slug == data.slug)):
        raise ApiError(409, "slug_taken", "This address name is already used")
    item = ContentItem(
        **data.model_dump(),
        status=PublishStatus.DRAFT,
        review_status=ReviewStatus.PENDING if data.is_medical else ReviewStatus.NOT_REQUIRED,
        author_id=actor.id,
        last_edited_by=actor.id,
    )
    db.add(item)
    db.flush()
    record_audit(db, actor, "content.create", "content", item.id, item.slug)
    db.commit()
    return item


def edit_item(db: Session, actor: User, item: ContentItem, patch: ContentPatch) -> ContentItem:
    """Any edit to medical text clears its review and takes it back to draft."""
    for field, value in patch.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(item, field, value)
    item.last_edited_by = actor.id
    if item.is_medical:
        item.review_status = ReviewStatus.PENDING
        item.reviewed_by = None
        item.reviewed_at = None
        item.status = PublishStatus.DRAFT
        item.published_at = None
    record_audit(db, actor, "content.edit", "content", item.id, item.slug)
    db.commit()
    return item


def review_item(db: Session, doctor: User, item: ContentItem, review: ReviewIn) -> ContentItem:
    if not item.is_medical:
        raise ApiError(400, "not_medical", "Only medical content is reviewed")
    if item.last_edited_by == doctor.id:
        record_audit(db, doctor, "content.review", "content", item.id, "own edit", "denied")
        db.commit()
        raise ApiError(403, "self_review", "You cannot review your own edits")
    if not review.accurate and not review.comment:
        raise ApiError(422, "comment_required", "A comment is required when changes are needed")
    item.review_status = ReviewStatus.ACCURATE if review.accurate else ReviewStatus.NEEDS_CHANGES
    item.review_comment = review.comment
    item.reviewed_by = doctor.id
    item.reviewed_at = utcnow()
    record_audit(db, doctor, "content.review", "content", item.id, item.review_status)
    db.commit()
    return item


def publish_item(db: Session, admin: User, item: ContentItem) -> ContentItem:
    missing = not all([item.title_en, item.title_ar, item.body_en, item.body_ar])
    if missing:
        raise ApiError(422, "both_languages_required", "Fill English and Arabic before publishing")
    if item.is_medical and item.review_status != ReviewStatus.ACCURATE:
        record_audit(
            db, admin, "content.publish", "content", item.id, "no Doctor approval", "denied"
        )
        db.commit()
        raise ApiError(409, "doctor_approval_required", "A Doctor must approve this content first")
    item.status = PublishStatus.PUBLISHED
    item.published_at = utcnow()
    record_audit(db, admin, "content.publish", "content", item.id, item.slug)
    db.commit()
    return item


def unpublish_item(db: Session, admin: User, item: ContentItem) -> ContentItem:
    item.status = PublishStatus.DRAFT
    item.published_at = None
    record_audit(db, admin, "content.unpublish", "content", item.id, item.slug)
    db.commit()
    return item


def delete_item(db: Session, admin: User, item: ContentItem) -> None:
    record_audit(db, admin, "content.delete", "content", item.id, item.slug)
    db.delete(item)
    db.commit()
