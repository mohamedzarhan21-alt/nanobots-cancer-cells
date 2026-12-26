"""Application settings, loaded from environment variables and an optional .env file."""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed configuration. Nothing secret has a default value."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./data/app.db"
    cookie_secure: bool = False
    session_cookie_name: str = "nb_session"
    session_ttl_hours: int = Field(default=12, ge=1, le=168)
    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    login_max_failures: int = Field(default=5, ge=1)
    login_window_seconds: int = Field(default=900, ge=1)
    register_max_per_hour: int = Field(default=10, ge=1)

    argon2_time_cost: int = Field(default=3, ge=1)
    argon2_memory_cost_kib: int = Field(default=65536, ge=32)

    model_provider: Literal["none"] = "none"
    chat_provider: Literal["faq", "sovereign", "none"] = "faq"
    chat_max_per_minute: int = Field(default=20, ge=1)
    chat_assistant_name_en: str = "Nano"
    chat_assistant_name_ar: str = "نانو"

    # AI model for the chat assistant (SovereignEG, OpenAI-compatible).
    # The key comes only from the environment.
    sovereign_api_key: SecretStr | None = None
    sovereign_base_url: str = "https://backend.sovereigneg.com/v1"
    sovereign_model: str = "SovereignEG/Qwen3.8-27B-FP8"
    chat_ai_max_per_minute: int = Field(default=10, ge=1)
    chat_ai_timeout_seconds: float = Field(default=25.0, ge=1.0, le=60.0)
    chat_ai_max_output_tokens: int = Field(default=800, ge=64, le=2000)
    chat_ai_temperature: float = Field(default=0.6, ge=0.0, le=1.5)

    seed_admin_email: str | None = None
    seed_admin_password: SecretStr | None = None
    seed_doctor_email: str | None = None
    seed_doctor_password: SecretStr | None = None
    seed_user_email: str | None = None
    seed_user_password: SecretStr | None = None


@lru_cache
def get_settings() -> Settings:
    """Return the cached settings instance."""
    return Settings()
