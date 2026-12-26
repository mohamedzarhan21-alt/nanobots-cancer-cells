"""FastAPI application factory."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from sqlalchemy.engine import Engine
from starlette.exceptions import HTTPException as StarletteHTTPException

import app.models  # noqa: F401  (registers tables)
from app.api import admin, auth, chat, content, meta, profile, runs
from app.core.config import Settings, get_settings
from app.core.db import build_engine, build_session_factory
from app.core.deps import csrf_guard
from app.core.errors import error_body, http_error_handler, validation_error_handler
from app.core.ratelimit import SlidingWindowCounter
from app.services import site_settings
from app.services.logs import record_security

logger = logging.getLogger("nanobots")
UNSAFE_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})
LOGGED_DENIALS = frozenset({401, 403})


def create_app(settings: Settings | None = None, engine: Engine | None = None) -> FastAPI:
    """Build the app. Tests pass their own settings and in-memory engine."""
    settings = settings or get_settings()
    engine = engine or build_engine(settings.database_url)
    session_factory = build_session_factory(engine)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        with session_factory() as db:
            site_settings.ensure_defaults(db)
        yield

    app = FastAPI(
        title="Nanobots and Cancer Cells",
        lifespan=lifespan,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
    )
    app.state.engine = engine
    app.state.session_factory = session_factory
    app.state.login_failures = SlidingWindowCounter(
        settings.login_max_failures, settings.login_window_seconds
    )
    app.state.register_hits = SlidingWindowCounter(settings.register_max_per_hour, 3600)
    app.state.chat_hits = SlidingWindowCounter(settings.chat_max_per_minute, 60)

    app.add_exception_handler(StarletteHTTPException, http_error_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)

    @app.middleware("http")
    async def security_middleware(request: Request, call_next):  # type: ignore[no-untyped-def]
        origin = request.headers.get("origin")
        same_site = origin is not None and urlparse(origin).netloc == request.headers.get("host")
        if (
            request.method in UNSAFE_METHODS
            and origin
            and not same_site
            and origin not in settings.allowed_origins
        ):
            with session_factory() as db:
                record_security(
                    db,
                    "origin_rejected",
                    ip=request.client.host if request.client else "",
                    path=request.url.path,
                    detail=origin[:200],
                )
            return JSONResponse(error_body("origin_invalid", "Request origin not allowed"), 403)
        response: Response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "same-origin")
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        if response.status_code in LOGGED_DENIALS and request.url.path.startswith("/api/"):
            with session_factory() as db:
                record_security(
                    db,
                    "access_denied" if response.status_code == 403 else "unauthenticated",
                    user_id=getattr(request.state, "user_id", None),
                    ip=request.client.host if request.client else "",
                    path=request.url.path,
                    detail=request.method,
                )
        return response

    guard = [Depends(csrf_guard)]
    for router in (
        meta.router,
        auth.router,
        profile.router,
        runs.router,
        admin.router,
        chat.router,
    ):
        app.include_router(router, dependencies=guard)
    app.include_router(content.public_router, dependencies=guard)
    app.include_router(content.manage_router, dependencies=guard)
    return app


def get_app() -> FastAPI:
    """Entry point for uvicorn: `uvicorn app.main:get_app --factory`."""
    return create_app()
