"""Site-wide settings stored in the database."""

from __future__ import annotations

from typing import Literal, cast

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import SiteSetting
from app.schemas.common import SettingsOut
from app.services.detection import model_status

DEFAULTS = {"site_name": "Nanobots and Cancer Cells", "default_language": "en"}


def ensure_defaults(db: Session) -> None:
    for key, value in DEFAULTS.items():
        if db.get(SiteSetting, key) is None:
            db.add(SiteSetting(key=key, value=value))
    db.commit()


def _value(db: Session, key: str) -> str:
    row = db.get(SiteSetting, key)
    return row.value if row else DEFAULTS[key]


def save(db: Session, site_name: str, default_language: str) -> None:
    for key, value in (("site_name", site_name), ("default_language", default_language)):
        row = db.get(SiteSetting, key)
        if row is None:
            db.add(SiteSetting(key=key, value=value))
        else:
            row.value = value


def read(db: Session) -> SettingsOut:
    status = model_status(get_settings().model_provider)
    language = _value(db, "default_language")
    return SettingsOut(
        site_name=_value(db, "site_name"),
        default_language=cast(Literal["en", "ar"], language if language in ("en", "ar") else "en"),
        model_provider=status.provider,
        model_connected=status.connected,
    )
