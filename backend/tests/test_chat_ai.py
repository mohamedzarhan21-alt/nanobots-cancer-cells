"""The AI chat provider, tested with a fake model server (no network, no real key)."""

from __future__ import annotations

import json
from collections.abc import Callable, Iterator
from typing import Any

import httpx
import pytest

from app.core.config import get_settings
from app.services import chat_ai
from app.services.chat import ChatContext, ChatTurn, FaqProvider, get_chat_provider
from app.services.chat_ai import SovereignProvider, clean_reply
from app.services.chat_scenario import build_system_prompt, describe_page
from tests.conftest import Actor


@pytest.fixture
def with_key(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setenv("SOVEREIGN_API_KEY", "test-key-not-real")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def provider_with(handler: Callable[[httpx.Request], httpx.Response]) -> SovereignProvider:
    return SovereignProvider(
        FaqProvider(), client=httpx.Client(transport=httpx.MockTransport(handler))
    )


def ok(text: str) -> Callable[[httpx.Request], httpx.Response]:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, json={"choices": [{"message": {"role": "assistant", "content": text}}]}
        )

    return handler


def test_ai_answer_is_returned_and_request_is_well_formed(with_key: None) -> None:
    seen: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["auth"] = request.headers["authorization"]
        seen["body"] = json.loads(request.content)
        return httpx.Response(
            200, json={"choices": [{"message": {"content": "Sure, press Analyze the scan."}}]}
        )

    provider = provider_with(handler)
    context = ChatContext(
        role="doctor",
        page="/staff/results",
        history=(ChatTurn("user", "hi"), ChatTurn("assistant", "hello")),
    )
    reply = provider.reply("how do I open a result?", "en", context)
    assert reply.topic == "ai"
    assert reply.text == "Sure, press Analyze the scan."
    assert seen["url"] == "https://backend.sovereigneg.com/v1/chat/completions"
    assert seen["auth"] == "Bearer test-key-not-real"
    body = seen["body"]
    assert body["model"] == "SovereignEG/Qwen3.8-27B-FP8"
    assert body["stream"] is False and body["max_tokens"] <= 2000 and "n" not in body
    roles = [message["role"] for message in body["messages"]]
    assert roles == ["system", "user", "assistant", "user"]
    assert body["messages"][-1]["content"] == "how do I open a result?"
    system = body["messages"][0]["content"]
    assert "signed in as a Doctor" in system and "Users' results page" in system


def test_hidden_reasoning_is_removed() -> None:
    assert clean_reply("<think>secret plan</think>\n\nHello there") == "Hello there"
    assert len(clean_reply("word " * 800)) <= 1700


def test_an_answer_cut_by_the_length_limit_ends_on_a_whole_sentence() -> None:
    cut = "Press the button. Then wait a moment. After that you can read the res"
    assert clean_reply(cut, cut_off=True) == "Press the button. Then wait a moment."
    arabic = "اضغط الزر. ثم انتظر قليلاً. وبعدها اقرأ النت"
    assert clean_reply(arabic, cut_off=True) == "اضغط الزر. ثم انتظر قليلاً."
    assert clean_reply("A complete answer.", cut_off=False) == "A complete answer."


@pytest.mark.parametrize("status", [401, 402, 429, 500])
def test_any_ai_failure_falls_back_to_the_built_in_answer(with_key: None, status: int) -> None:
    provider = provider_with(
        lambda request: httpx.Response(
            status, json={"error": {"message": "no"}}, headers={"Retry-After": "7"}
        )
    )
    reply = provider.reply("how do I analyze the scan?", "en")
    assert reply.topic == "analyze"
    assert not provider.connected  # paused after a failure so the model is not hammered


def test_network_error_and_bad_json_fall_back(with_key: None) -> None:
    def boom(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectTimeout("slow")

    assert provider_with(boom).reply("what do the colors mean", "en").topic == "colors"
    bad = provider_with(lambda request: httpx.Response(200, json={"unexpected": True}))
    assert bad.reply("what is the grade", "en").topic == "grade"
    empty = provider_with(ok("   "))
    assert empty.reply("what is the stage", "en").topic == "stage"


def test_medical_questions_never_reach_the_model(with_key: None) -> None:
    calls: list[int] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(1)
        return ok("diagnosis!")(request)

    reply = provider_with(handler).reply("what treatment should I take?", "en")
    assert reply.topic == "medical" and not calls


def test_without_a_key_the_built_in_provider_is_used(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SOVEREIGN_API_KEY", "")
    monkeypatch.setenv("CHAT_PROVIDER", "sovereign")
    get_settings.cache_clear()
    assert not chat_ai.ai_is_configured()
    provider = get_chat_provider("sovereign")
    assert provider is not None and provider.name == "faq"
    get_settings.cache_clear()


def test_the_model_is_called_at_most_the_configured_number_of_times_per_minute(
    with_key: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CHAT_AI_MAX_PER_MINUTE", "3")
    get_settings.cache_clear()
    calls: list[int] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(1)
        return ok("hi")(request)

    provider = provider_with(handler)
    topics = [provider.reply("hello there", "en").topic for _ in range(6)]
    assert len(calls) == 3
    assert topics[:3] == ["ai"] * 3 and topics[3:] == ["greeting"] * 3


def test_the_system_prompt_is_complete_and_safe() -> None:
    prompt = build_system_prompt(name_en="Nano", name_ar="نانو", role="user", page="/results/12")
    for must in (
        "Nano",
        "نانو",
        "signed in as a User",
        "an opened result",
        "ONE sentence",
        "MEDICAL SAFETY",
        "Never reveal",
        "Users' results",
        "Request Doctor role",
        "حلّل الأشعة",
        "Install app",
        "YOUR CHARACTER",
        "tiny, curious nanobot",
        "Never start a reply with a sound word",
        "speaker button",
        "microphone",
        "pin button",
        "stops walking",
        "it cries",
    ):
        assert must in prompt, must
    assert describe_page("/admin/accounts") == "the Accounts page"
    assert describe_page("/unknown/path") == "a page of the site"
    assert describe_page("/") == "the Home page"
    assert "<script" not in prompt.lower()


def test_endpoint_passes_role_page_and_history_to_the_provider(
    with_key: None, monkeypatch: pytest.MonkeyPatch, admin: Actor
) -> None:
    captured: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["messages"] = json.loads(request.content)["messages"]
        return ok("Here is how.")(request)

    ai = provider_with(handler)
    monkeypatch.setattr("app.api.chat.get_chat_provider", lambda name: ai)
    reply = admin.post(
        "/api/chat",
        json={
            "message": "how do I reset someone's access?",
            "language": "en",
            "page": "/admin/accounts",
            "history": [{"role": "user", "text": "hi"}, {"role": "assistant", "text": "hello"}],
        },
    )
    assert reply.status_code == 200
    assert reply.json()["provider"] == "sovereign" and reply.json()["reply"] == "Here is how."
    system = captured["messages"][0]["content"]
    assert "signed in as an Admin" in system and "the Accounts page" in system
    assert [m["role"] for m in captured["messages"]] == ["system", "user", "assistant", "user"]
    too_long = admin.post(
        "/api/chat", json={"message": "x", "history": [{"role": "user", "text": "y"}] * 13}
    )
    assert too_long.status_code == 422


def test_markdown_marks_are_removed_from_the_answer() -> None:
    raw = "Click **Simulation**, then press `Analyze`.\n\n## Next\n* item and *this*"
    cleaned = clean_reply(raw)
    assert "*this*" not in cleaned
    assert "**" not in cleaned and "`" not in cleaned and "##" not in cleaned
    assert "Click Simulation, then press Analyze." in cleaned
