"""Seed script: demo accounts (passwords from the environment) and starting content.

Run with:  python -m app.seed
Passwords are never printed.
"""

from __future__ import annotations

import logging

from pydantic import SecretStr
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.db import build_engine, build_session_factory, utcnow
from app.core.security import get_password_service
from app.models import ContentItem, PublishStatus, ReviewStatus, Role, User
from app.seed_content import SEED_ITEMS
from app.services import site_settings
from app.services.accounts import find_user_by_email, normalize_email

logger = logging.getLogger("nanobots.seed")


def _seed_account(
    db: Session, email: str | None, password: SecretStr | None, name: str, role: Role
) -> str | None:
    if not email or password is None:
        return None
    if find_user_by_email(db, email):
        return f"{role}: {normalize_email(email)} (already exists)"
    db.add(
        User(
            email=normalize_email(email),
            name=name,
            password_hash=get_password_service().hash(password.get_secret_value()),
            role=role,
        )
    )
    db.commit()
    return f"{role}: {normalize_email(email)} (created)"


def _seed_content(db: Session) -> int:
    created = 0
    for item in SEED_ITEMS:
        exists = db.query(ContentItem.id).filter(ContentItem.slug == item["slug"]).first()
        if exists:
            continue
        published = item["publish"] and not item["is_medical"]
        db.add(
            ContentItem(
                slug=item["slug"],
                title_en=item["title_en"],
                title_ar=item["title_ar"],
                body_en=item["body_en"],
                body_ar=item["body_ar"],
                references=item["references"],
                is_medical=item["is_medical"],
                status=PublishStatus.PUBLISHED if published else PublishStatus.DRAFT,
                review_status=(
                    ReviewStatus.PENDING if item["is_medical"] else ReviewStatus.NOT_REQUIRED
                ),
                published_at=utcnow() if published else None,
            )
        )
        created += 1
    db.commit()
    return created


def run_seed(settings: Settings | None = None, engine: Engine | None = None) -> list[str]:
    """Create demo accounts and content. Returns human-readable lines without passwords."""
    settings = settings or get_settings()
    factory = build_session_factory(engine or build_engine(settings.database_url))
    lines: list[str] = []
    with factory() as db:
        site_settings.ensure_defaults(db)
        for email, password, name, role in (
            (settings.seed_admin_email, settings.seed_admin_password, "Demo Admin", Role.ADMIN),
            (settings.seed_doctor_email, settings.seed_doctor_password, "Demo Doctor", Role.DOCTOR),
            (settings.seed_user_email, settings.seed_user_password, "Demo User", Role.USER),
        ):
            line = _seed_account(db, email, password, name, role)
            lines.append(line or f"{role}: skipped (email or password not set in the environment)")
        lines.append(f"content items created: {_seed_content(db)}")
    return lines


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    for line in run_seed():
        logger.info(line)
