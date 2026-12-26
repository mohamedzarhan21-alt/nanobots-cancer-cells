"""AI chat provider for the SovereignEG OpenAI-compatible API (the free Student-plan model).

It builds the full system prompt (the platform scenario), sends the last few turns, and returns the
model's answer. If anything goes wrong (no key, rate limit, empty allowance, timeout, bad answer)
it returns the built-in provider's answer instead, so the chat never breaks. Medical questions
are never sent to the model.
"""

from __future__ import annotations

import logging
import re
import threading
import time

import httpx

from app.core.config import get_settings
from app.core.ratelimit import SlidingWindowCounter
from app.services.chat import ChatContext, ChatProvider, ChatReply, Language, detect_language
from app.services.chat_scenario import build_system_prompt

logger = logging.getLogger("nanobots.chat")

MAX_HISTORY_TURNS = 8
MAX_TURN_CHARS = 700
MAX_REPLY_CHARS = 1600
_THINK_BLOCK = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


def ai_is_configured() -> bool:
    key = get_settings().sovereign_api_key
    return key is not None and bool(key.get_secret_value().strip())


_SENTENCE_END = re.compile(r"[.!?\u061f\n]")


def end_at_last_sentence(text: str) -> str:
    """For an answer that was cut off by the length limit: keep only whole sentences."""
    matches = list(_SENTENCE_END.finditer(text))
    if not matches:
        return text.rstrip(" ,;:\u060c")
    return text[: matches[-1].end()].strip()


# The chat window shows plain text, so bold/italic/heading/code marks would appear as stray symbols.
_MARKDOWN_MARKS = re.compile(
    r"\*\*|__|`|^#{1,6}\s+|(?<=\s)\*(?=\S)|(?<=\S)\*(?=\s|$)", re.MULTILINE
)


def clean_reply(text: str, cut_off: bool = False) -> str:
    """Remove hidden-reasoning blocks and trim the answer to a sensible length."""
    value = _MARKDOWN_MARKS.sub("", _THINK_BLOCK.sub("", text)).strip()
    value = re.sub(r"\n{3,}", "\n\n", value)
    if cut_off:
        value = end_at_last_sentence(value)
    if len(value) > MAX_REPLY_CHARS:
        value = end_at_last_sentence(value[:MAX_REPLY_CHARS])
    return value


class SovereignProvider:
    """Answers with the AI model; uses `fallback` whenever the model cannot answer."""

    name = "sovereign"

    def __init__(self, fallback: ChatProvider, client: httpx.Client | None = None) -> None:
        self._fallback = fallback
        self._client = client
        self._limiter = SlidingWindowCounter(get_settings().chat_ai_max_per_minute, 60)
        self._paused_until = 0.0
        self._lock = threading.Lock()

    @property
    def connected(self) -> bool:
        return ai_is_configured() and time.monotonic() >= self._paused_until

    def _http(self) -> httpx.Client:
        if self._client is None:
            self._client = httpx.Client(timeout=get_settings().chat_ai_timeout_seconds)
        return self._client

    def _pause(self, seconds: float) -> None:
        with self._lock:
            self._paused_until = max(self._paused_until, time.monotonic() + seconds)

    def _messages(self, message: str, context: ChatContext) -> list[dict[str, str]]:
        settings = get_settings()
        system = build_system_prompt(
            name_en=settings.chat_assistant_name_en,
            name_ar=settings.chat_assistant_name_ar,
            role=context.role,
            page=context.page,
        )
        turns = [
            {"role": turn.role, "content": turn.text[:MAX_TURN_CHARS]}
            for turn in context.history[-MAX_HISTORY_TURNS:]
        ]
        return [{"role": "system", "content": system}, *turns, {"role": "user", "content": message}]

    def reply(
        self, message: str, language: Language, context: ChatContext | None = None
    ) -> ChatReply:
        context = context or ChatContext()
        built_in = self._fallback.reply(message, detect_language(message, language), context)
        if built_in.topic == "medical" or not self.connected:
            return built_in
        if self._limiter.is_blocked("ai"):
            return built_in
        self._limiter.record("ai")
        settings = get_settings()
        key = settings.sovereign_api_key
        assert key is not None
        try:
            response = self._http().post(
                f"{settings.sovereign_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {key.get_secret_value()}"},
                json={
                    "model": settings.sovereign_model,
                    "messages": self._messages(message, context),
                    "temperature": settings.chat_ai_temperature,
                    "max_tokens": settings.chat_ai_max_output_tokens,
                    "stream": False,
                },
            )
        except httpx.HTTPError as error:
            logger.warning("AI request failed: %s", type(error).__name__)
            self._pause(10)
            return built_in
        if response.status_code != 200:
            self._handle_error(response)
            return built_in
        text = self._extract(response)
        if not text:
            return built_in
        return ChatReply(text, built_in.suggestions, "ai")

    def _handle_error(self, response: httpx.Response) -> None:
        status = response.status_code
        retry = response.headers.get("Retry-After", "")
        wait = float(retry) if retry.replace(".", "", 1).isdigit() else 15.0
        if status in (401, 403):
            logger.error("AI key was refused (%s). Check SOVEREIGN_API_KEY.", status)
            self._pause(300)
        elif status in (402, 429):
            logger.warning(
                "AI allowance or rate limit reached (%s); using built-in answers.", status
            )
            self._pause(min(max(wait, 5.0), 300.0))
        else:
            logger.warning("AI returned status %s", status)
            self._pause(10)

    @staticmethod
    def _extract(response: httpx.Response) -> str:
        try:
            body = response.json()
            choice = body["choices"][0]
            content = choice["message"]["content"]
            cut_off = choice.get("finish_reason") == "length"
        except (ValueError, KeyError, IndexError, TypeError, AttributeError):
            return ""
        return clean_reply(content, cut_off) if isinstance(content, str) else ""
