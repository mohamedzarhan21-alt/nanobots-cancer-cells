"""Chat assistant providers: a built-in help provider and (when configured) an AI provider.

The AI provider lives in chat_ai.py. Both answer through the same `ChatProvider` interface, so the
API and the chat window do not care which one is active, and the AI provider falls back to the
built-in one whenever it cannot answer.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Literal, Protocol

from app.services.chat_knowledge import (
    FALLBACK_AR,
    FALLBACK_EN,
    FOLLOW_UP_TEXT,
    SUGGESTIONS,
    TOPICS,
    Topic,
)

Language = Literal["en", "ar"]
_ARABIC_MARKS = re.compile("[ً-ٰٟـ]")
_NOT_WORD = re.compile(r"[^\w\s]", re.UNICODE)
_ARABIC_LETTER = re.compile("[؀-ۿ]")


@dataclass(frozen=True)
class ChatTurn:
    """One earlier message of the conversation."""

    role: Literal["user", "assistant"]
    text: str


@dataclass(frozen=True)
class ChatContext:
    """What the assistant may know about the person: role, current page and the recent turns."""

    role: str = "visitor"
    page: str = ""
    history: tuple[ChatTurn, ...] = ()


@dataclass(frozen=True)
class ChatReply:
    text: str
    suggestions: list[str] = field(default_factory=list)
    topic: str = ""


class ChatProvider(Protocol):
    """Anything that can answer one chat message."""

    name: str

    def reply(
        self, message: str, language: Language, context: ChatContext | None = None
    ) -> ChatReply: ...


def normalize(text: str, language: Language) -> str:
    """Lower-case, drop punctuation, and fold Arabic letter variants so spellings match."""
    value = _NOT_WORD.sub(" ", text.lower())
    if language == "ar":
        value = _ARABIC_MARKS.sub("", value)
        for source, target in (
            ("أ", "ا"),
            ("إ", "ا"),
            ("آ", "ا"),
            ("ى", "ي"),
            ("ة", "ه"),
            ("ؤ", "و"),
            ("ئ", "ي"),
        ):
            value = value.replace(source, target)
    return " ".join(value.split())


def detect_language(message: str, hint: Language | None) -> Language:
    if _ARABIC_LETTER.search(message):
        return "ar"
    return hint or "en"


def _matches(keyword: str, text: str, language: Language) -> bool:
    if language == "ar":
        return keyword in text
    return re.search(rf"\b{re.escape(keyword)}", text) is not None


class FaqProvider:
    """Keyword-based answers about the website. No external service, no invented content."""

    name = "faq"

    def reply(
        self, message: str, language: Language, context: ChatContext | None = None
    ) -> ChatReply:
        language = detect_language(message, language)
        text = normalize(message, language)
        best: Topic | None = None
        best_score = 0
        for topic in TOPICS:
            keywords = topic.keywords_ar if language == "ar" else topic.keywords_en
            hits = sum(
                1 for word in keywords if _matches(normalize(word, language), text, language)
            )
            score = hits * topic.weight
            if score > best_score:
                best, best_score = topic, score
        if best is None:
            fallback = FALLBACK_AR if language == "ar" else FALLBACK_EN
            return ChatReply(fallback, list(SUGGESTIONS[language]), "fallback")
        answer = best.answer_ar if language == "ar" else best.answer_en
        index = 1 if language == "ar" else 0
        follow = [FOLLOW_UP_TEXT[key][index] for key in best.follow_ups]
        return ChatReply(answer, follow or list(SUGGESTIONS[language]), best.key)


_cache: dict[str, ChatProvider] = {}


def get_chat_provider(name: str) -> ChatProvider | None:
    """Resolve the configured provider. `none` turns the chat off; `sovereign` needs an API key and
    otherwise quietly uses the built-in provider."""
    if name == "none":
        return None
    if name == "faq":
        return FaqProvider()
    if name == "sovereign":
        from app.services.chat_ai import SovereignProvider, ai_is_configured

        if not ai_is_configured():
            return FaqProvider()
        if name not in _cache:
            _cache[name] = SovereignProvider(FaqProvider())
        return _cache[name]
    raise ValueError(f"Unknown chat provider: {name}")
