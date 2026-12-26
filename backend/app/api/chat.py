"""Chat assistant endpoints. The answer comes from the configured provider (services/chat.py)."""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field, StringConstraints

from app.core.config import get_settings
from app.core.deps import DbSession, load_session
from app.core.errors import ApiError
from app.models import User, UserStatus
from app.services.accounts import client_ip
from app.services.chat import ChatContext, ChatTurn, get_chat_provider
from app.services.logs import record_security

router = APIRouter(prefix="/api/chat", tags=["chat"])
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=700)]


class HistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    text: Text


class ChatIn(BaseModel):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    language: Literal["en", "ar"] = "en"
    page: Annotated[str, StringConstraints(max_length=120)] = ""
    history: Annotated[list[HistoryItem], Field(max_length=12)] = []


class ChatOut(BaseModel):
    reply: str
    suggestions: list[str]
    topic: str
    provider: str


def _role_of(request: Request, db: DbSession) -> str:
    """The signed-in role, or visitor. A missing or invalid session is not an error here."""
    record = load_session(request, db)
    if record is None:
        return "visitor"
    user = db.get(User, record.user_id)
    return str(user.role) if user is not None and user.status == UserStatus.ACTIVE else "visitor"


@router.get("/status")
def chat_status() -> dict[str, object]:
    provider = get_chat_provider(get_settings().chat_provider)
    connected = bool(provider is not None and getattr(provider, "connected", False))
    return {
        "enabled": provider is not None,
        "provider": provider.name if provider else "none",
        "ai_connected": connected,
    }


@router.post("")
def chat(body: ChatIn, request: Request, db: DbSession) -> ChatOut:
    provider = get_chat_provider(get_settings().chat_provider)
    if provider is None:
        raise ApiError(503, "chat_disabled", "The assistant is turned off")
    limiter = request.app.state.chat_hits
    address = client_ip(request)
    if limiter.is_blocked(address):
        record_security(db, "chat_throttled", ip=address, path=request.url.path)
        raise ApiError(429, "too_many_attempts", "Too many messages. Try again in a minute.")
    limiter.record(address)
    context = ChatContext(
        role=_role_of(request, db),
        page=body.page,
        history=tuple(ChatTurn(item.role, item.text) for item in body.history[-8:]),
    )
    answer = provider.reply(body.message, body.language, context)
    return ChatOut(
        reply=answer.text,
        suggestions=answer.suggestions,
        topic=answer.topic,
        provider=answer.topic == "ai" and "sovereign" or "faq",
    )
