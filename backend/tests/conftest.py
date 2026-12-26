"""Shared fixtures: an in-memory app and logged-in actors for every role."""

from __future__ import annotations

import os
from collections.abc import Iterator
from typing import Any

os.environ.update(
    {
        "ARGON2_TIME_COST": "1",
        "ARGON2_MEMORY_COST_KIB": "64",
        "DATABASE_URL": "sqlite://",
        "REGISTER_MAX_PER_HOUR": "1000",
        # Tests must never read the local .env or call the real AI service.
        "CHAT_PROVIDER": "faq",
        "SOVEREIGN_API_KEY": "",
        "CHAT_MAX_PER_MINUTE": "20",
        "CHAT_AI_MAX_PER_MINUTE": "10",
        "CHAT_ASSISTANT_NAME_EN": "Nano",
    }
)

import pytest  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from httpx import Response  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.config import Settings  # noqa: E402
from app.core.db import Base, build_engine  # noqa: E402
from app.core.security import get_password_service  # noqa: E402
from app.main import create_app  # noqa: E402
from app.models import Role, User  # noqa: E402

TEST_PASSWORD = "test-password-123"


class Actor:
    """An HTTP client with its own cookies that adds the CSRF header automatically."""

    def __init__(self, app: FastAPI, email: str = "") -> None:
        self.http = TestClient(app)
        self.email = email
        self.csrf = ""
        self.user_id = 0

    def login(self, password: str = TEST_PASSWORD) -> Response:
        response: Response = self.http.post(
            "/api/auth/login", json={"email": self.email, "password": password}
        )
        if response.status_code == 200:
            self.csrf = response.json()["csrf_token"]
            self.user_id = response.json()["user"]["id"]
        return response

    def call(self, method: str, url: str, **kwargs: Any) -> Response:
        headers = {"x-csrf-token": self.csrf} if self.csrf else {}
        response: Response = self.http.request(method, url, headers=headers, **kwargs)
        return response

    def get(self, url: str, **kw: Any) -> Response:
        return self.call("GET", url, **kw)

    def post(self, url: str, **kw: Any) -> Response:
        return self.call("POST", url, **kw)

    def put(self, url: str, **kw: Any) -> Response:
        return self.call("PUT", url, **kw)

    def patch(self, url: str, **kw: Any) -> Response:
        return self.call("PATCH", url, **kw)

    def delete(self, url: str, **kw: Any) -> Response:
        return self.call("DELETE", url, **kw)


class World:
    """The app plus helpers to create accounts directly in the database."""

    def __init__(self, app: FastAPI) -> None:
        self.app = app

    def db(self) -> Session:
        return self.app.state.session_factory()  # type: ignore[no-any-return]

    def actor(self, role: Role, email: str, login: bool = True) -> Actor:
        with self.db() as session:
            session.add(
                User(
                    email=email,
                    name=email.split("@")[0].title(),
                    password_hash=get_password_service().hash(TEST_PASSWORD),
                    role=role,
                )
            )
            session.commit()
        actor = Actor(self.app, email)
        if login:
            assert actor.login().status_code == 200
        return actor

    def anonymous(self) -> Actor:
        return Actor(self.app)


@pytest.fixture
def world() -> Iterator[World]:
    engine = build_engine("sqlite://")
    Base.metadata.create_all(engine)
    app = create_app(Settings(), engine)
    with TestClient(app):
        yield World(app)
    engine.dispose()


@pytest.fixture
def admin(world: World) -> Actor:
    return world.actor(Role.ADMIN, "admin@site.example.com")


@pytest.fixture
def doctor(world: World) -> Actor:
    return world.actor(Role.DOCTOR, "doctor@site.example.com")


@pytest.fixture
def user(world: World) -> Actor:
    return world.actor(Role.USER, "user@site.example.com")


@pytest.fixture
def other_user(world: World) -> Actor:
    return world.actor(Role.USER, "other@site.example.com")


@pytest.fixture
def visitor(world: World) -> Actor:
    return world.anonymous()


def run_payload(name: str = "Sample run") -> dict[str, Any]:
    """A valid run body as the browser would send it."""
    return {
        "name": name,
        "parameters": {"scenario": "small_tumor", "seed": 7},
        "result": {
            "summary": {
                "cancer_total": 10,
                "cancer_reached": 8,
                "cancer_treated": 6,
                "healthy_total": 40,
                "healthy_affected": 1,
                "ticks": 900,
            },
            "timeline": [{"tick": 0, "targeted": 0, "treated": 0, "affected": 0}],
            "cells": [{"x": 0.5, "y": 0.5, "state": "treated"}],
        },
    }
