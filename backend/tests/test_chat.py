"""The chat assistant: answers about the site, medical questions are deflected, input is limited."""

from __future__ import annotations

import pytest

from app.services.chat import FaqProvider, get_chat_provider
from tests.conftest import Actor


@pytest.mark.parametrize(
    ("message", "language", "topic"),
    [
        ("How do I analyze the scan?", "en", "analyze"),
        ("what do the colors mean", "en", "colors"),
        ("What is the grade?", "en", "grade"),
        ("explain the stage please", "en", "stage"),
        ("how can I install the app on my phone", "en", "install"),
        ("hello", "en", "greeting"),
        ("كيف أحلل الأشعة؟", "ar", "analyze"),
        ("ماذا تعني الألوان", "ar", "colors"),
        ("ما هي الدرجة", "ar", "grade"),
        ("كيف أثبّت التطبيق على الموبايل", "ar", "install"),
        ("مرحبا", "ar", "greeting"),
        ("أريد مشاركة النتيجة مع الطبيب", "ar", "share"),
    ],
)
def test_faq_picks_the_right_topic(message: str, language: str, topic: str) -> None:
    reply = FaqProvider().reply(message, language)  # type: ignore[arg-type]
    assert reply.topic == topic
    assert reply.text


def test_medical_questions_are_not_answered_as_advice() -> None:
    en = FaqProvider().reply("What treatment should I take for my cancer?", "en")
    ar = FaqProvider().reply("ما هو العلاج المناسب لي؟", "ar")
    assert en.topic == ar.topic == "medical"
    assert "cannot give medical advice" in en.text
    assert "لا أقدّم نصائح طبية" in ar.text


def test_unknown_question_gets_a_helpful_fallback() -> None:
    reply = FaqProvider().reply("zzzz qqqq", "en")
    assert reply.topic == "fallback"
    assert reply.suggestions


def test_arabic_text_is_detected_even_when_language_says_english() -> None:
    assert FaqProvider().reply("كيف أحلل الأشعة", "en").topic == "analyze"


def test_a_short_word_does_not_match_inside_another_word() -> None:
    assert FaqProvider().reply("this", "en").topic == "fallback"


def test_provider_resolution() -> None:
    assert get_chat_provider("faq") is not None
    assert get_chat_provider("none") is None
    with pytest.raises(ValueError):
        get_chat_provider("gpt")


def test_chat_endpoint_is_public_and_validates_input(visitor: Actor) -> None:
    ok = visitor.post("/api/chat", json={"message": "How do I analyze the scan?", "language": "en"})
    assert ok.status_code == 200
    body = ok.json()
    assert body["provider"] == "faq" and body["topic"] == "analyze" and body["suggestions"]
    assert visitor.post("/api/chat", json={"message": "   "}).status_code == 422
    assert visitor.post("/api/chat", json={"message": "x" * 501}).status_code == 422
    assert visitor.post("/api/chat", json={"message": "hi", "language": "fr"}).status_code == 422


def test_chat_status_reports_that_no_ai_is_connected(visitor: Actor) -> None:
    status = visitor.get("/api/chat/status").json()
    assert status == {"enabled": True, "provider": "faq", "ai_connected": False}


def test_chat_is_rate_limited(visitor: Actor) -> None:
    codes = [visitor.post("/api/chat", json={"message": "hello"}).status_code for _ in range(23)]
    assert codes[:20] == [200] * 20
    assert 429 in codes[20:]


@pytest.mark.parametrize(
    "question",
    ["ماذا أستطيع أن أفعل في الموقع؟", "ماذا يمكنني أن أفعل هنا", "What can you do?"],
)
def test_overview_questions_are_understood_without_the_ai(question: str) -> None:
    reply = FaqProvider().reply(question, "ar" if question[0] > "z" else "en")
    assert reply.topic == "about"
    assert "will be connected" not in reply.text
