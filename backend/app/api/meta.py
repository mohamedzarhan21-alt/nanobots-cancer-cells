"""Public metadata: health, site settings and the model socket status."""

from __future__ import annotations

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.deps import DbSession
from app.schemas.common import SettingsOut
from app.services import site_settings
from app.services.detection import model_status

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/settings")
def public_settings(db: DbSession) -> SettingsOut:
    return site_settings.read(db)


@router.get("/model/status")
def get_model_status() -> dict[str, object]:
    status = model_status(get_settings().model_provider)
    return {"provider": status.provider, "connected": status.connected}
