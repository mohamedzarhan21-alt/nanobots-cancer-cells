import { Bell, BellOff, Mic, Pin, PinOff, RotateCcw, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { http } from "../api/client";
import { useReducedMotion } from "../app/hooks";
import { onScanResult } from "../app/nanoEvents";
import {
  dictationSupported,
  startDictation,
} from "../app/speech";
import type { Dictation } from "../app/speech";
import { playCue, setSoundsEnabled, soundsEnabled } from "../visual/nanoSound";
import { NanoAvatar } from "./NanoAvatar";
import type { NanoMood } from "./NanoAvatar";
import { moodForReply, moodForScan } from "./nanoMood";
import { RoamingNano } from "./RoamingNano";

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
}

interface ChatAnswer {
  reply: string;
  suggestions: string[];
  topic: string;
  provider: string;
}

const STORAGE_KEY = "nb.chat";
const NUDGED_KEY = "nb.chat.nudged";
const NUDGE_AFTER_MS = 28_000;
const NUDGE_VISIBLE_MS = 14_000;
const MOOD_HOLD_MS = 5_000;
const HISTORY_SENT = 8;
const REACTION_MS = 9_000;
const PARKED_KEY = "nb.nano.parked";

/** Which kind of page the person is on, to pick relevant starter questions. */
export function pageKind(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/simulation")) return "simulation";
  if (pathname.startsWith("/results/")) return "result";
  if (pathname.startsWith("/results")) return "results";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/staff/results")) return "staff";
  if (pathname.startsWith("/manage/content")) return "content";
  if (pathname.startsWith("/admin/accounts")) return "accounts";
  if (pathname.startsWith("/admin/logs")) return "logs";
  if (pathname.startsWith("/admin/settings")) return "settings";
  if (pathname.startsWith("/login")) return "login";
  if (pathname.startsWith("/register")) return "register";
  return "other";
}

function readParked(): boolean {
  try {
    return localStorage.getItem(PARKED_KEY) === "on";
  } catch {
    return false;
  }
}

function loadSaved(): Message[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Message[]) : [];
  } catch {
    return [];
  }
}

function readNudged(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(NUDGED_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function rememberNudge(kind: string): void {
  try {
    sessionStorage.setItem(NUDGED_KEY, JSON.stringify([...readNudged(), kind]));
  } catch {
    /* storage may be blocked; the hint can then show again */
  }
}

interface BotTextProps {
  text: string;
  animate: boolean;
  onGrow: () => void;
  onDone: () => void;
}

/** An assistant message that types itself out like a person (with a babble of little chirps), unless motion is reduced. */
function BotText({ text, animate, onGrow, onDone }: BotTextProps) {
  const [shown, setShown] = useState(animate ? 0 : text.length);
  // Parents re-render often; keep the latest callbacks in refs so the typing never restarts.
  const growRef = useRef(onGrow);
  const doneRef = useRef(onDone);
  growRef.current = onGrow;
  doneRef.current = onDone;
  useEffect(() => {
    if (!animate) return;
    const step = Math.max(2, Math.ceil(text.length / 55));
    let count = 0;
    const timer = window.setInterval(() => {
      count = Math.min(text.length, count + step);
      setShown(count);
      playCue("babble");
      growRef.current();
      if (count >= text.length) {
        window.clearInterval(timer);
        doneRef.current();
      }
    }, 32);
    return () => window.clearInterval(timer);
  }, [animate, text]);
  return <>{text.slice(0, shown)}</>;
}

/**
 * Nano, the platform assistant. It lives at the bottom-left of every page, knows which page you are on, offers
 * questions that fit it, shows its mood on its face, makes soft sounds and can take your question by voice. Answers come from /api/chat.
 */
export function ChatWidget() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(loadSaved);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [latest, setLatest] = useState(0);
  const [mood, setMood] = useState<NanoMood>("idle");
  const [parked, setParked] = useState(readParked);
  const [reaction, setReaction] = useState<"found" | "clear" | null>(null);
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [soundOn, setSoundOn] = useState(soundsEnabled);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(messages.length + 1);
  const dictation = useRef<Dictation | null>(null);
  const sendRef = useRef<(text: string) => Promise<void>>(async () => undefined);
  const language = i18n.language === "ar" ? "ar" : "en";
  const kind = pageKind(pathname);
  const name = t("chat.name");
  const canListen = dictationSupported();

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* storage may be blocked; the chat still works for this visit */
    }
  }, [messages]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const scrollDown = useCallback(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, []);
  useEffect(() => {
    scrollDown();
  }, [messages, busy, open, scrollDown]);

  const closeChat = useCallback(() => {
    setOpen(false);
    playCue("close");
    dictation.current?.stop();
  }, []);

  const openChat = useCallback(() => {
    setOpen(true);
    setNudge(false);
    playCue("open");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeChat();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeChat]);

  // "?" opens the assistant from anywhere, unless the person is typing in a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inField = target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "?" && !inField && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        openChat();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openChat]);

  // How Nano feels about a scan: it cries when a tumor is marked and cheers when there is none.
  useEffect(
    () =>
      onScanResult((found) => {
        setReaction(found ? "found" : "clear");
        setNudge(false);
        playCue(found ? "cry" : "cheer");
      }),
    [],
  );
  useEffect(() => {
    if (!reaction) return;
    const over = window.setTimeout(() => setReaction(null), REACTION_MS);
    return () => window.clearTimeout(over);
  }, [reaction]);

  const togglePark = () => {
    const next = !parked;
    setParked(next);
    try {
      localStorage.setItem(PARKED_KEY, next ? "on" : "off");
    } catch {
      /* storage may be blocked; the choice then lasts for this visit only */
    }
    playCue(next ? "close" : "open");
  };


  // Offer help once per kind of page when the person stays a while without opening the assistant.
  useEffect(() => {
    setNudge(false);
    if (open || readNudged().includes(kind) || kind === "other") return;
    const show = window.setTimeout(() => {
      rememberNudge(kind);
      setNudge(true);
      playCue("nudge");
    }, NUDGE_AFTER_MS);
    return () => window.clearTimeout(show);
  }, [kind, open]);

  useEffect(() => {
    if (!nudge) return;
    const hide = window.setTimeout(() => setNudge(false), NUDGE_VISIBLE_MS);
    return () => window.clearTimeout(hide);
  }, [nudge]);

  // An expression after an answer fades back to calm after a few seconds.
  useEffect(() => {
    if (mood === "idle") return;
    const calm = window.setTimeout(() => setMood("idle"), MOOD_HOLD_MS);
    return () => window.clearTimeout(calm);
  }, [mood]);

  useEffect(() => () => {
    dictation.current?.stop();
  }, []);

  const push = (role: Message["role"], text: string): number => {
    const id = nextId.current++;
    setMessages((current) => [...current, { id, role, text }]);
    return id;
  };

  const showAnswer = (text: string, topic: string) => {
    setLatest(push("assistant", text));
    const next = moodForReply(topic);
    setMood(next);
    setTyping(!reduced);
    playCue(topic === "error" ? "error" : next === "wave" ? "wave" : "receive");
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    const history = messages.slice(-HISTORY_SENT).map(({ role, text: body }) => ({ role, text: body }));
    playCue("send");
    push("user", message);
    setDraft("");
    setSuggestions([]);
    setBusy(true);
    setMood("thinking");
    try {
      const answer = await http.post<ChatAnswer>("/api/chat", { message, language, page: pathname, history });
      showAnswer(answer.reply, answer.topic);
      setSuggestions(answer.suggestions);
    } catch {
      showAnswer(t("chat.error"), "error");
    } finally {
      setBusy(false);
    }
  };
  sendRef.current = send;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const reset = () => {
    setMessages([]);
    setSuggestions([]);
    setLatest(0);
    setTyping(false);
    setMood("idle");
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundsEnabled(next);
    setSoundOn(next);
    if (next) playCue("receive");
  };

  const toggleMic = () => {
    if (listening) {
      dictation.current?.stop();
      return;
    }
    setMicDenied(false);
    const session = startDictation(
      language,
      (heard, final) => {
        setDraft(heard);
        if (final && heard) void sendRef.current(heard);
      },
      () => {
        setListening(false);
        dictation.current = null;
        setMood((current) => (current === "listening" ? "idle" : current));
      },
      () => setMicDenied(true),
    );
    if (session) {
      dictation.current = session;
      setListening(true);
      setMood("listening");
      playCue("nudge");
    }
  };

  const reactionMood: NanoMood | null = reaction ? moodForScan(reaction === "found") : null;
  const faceMood: NanoMood = listening
    ? "listening"
    : busy
      ? "thinking"
      : (reactionMood ?? (nudge && !open ? "wave" : mood));
  const talking = !busy && !listening && typing;
  const statusKey = listening
    ? "listening"
    : busy
      ? "thinking"
      : reaction
        ? reaction === "found"
          ? "sad"
          : "glad"
        : typing
          ? "typing"
          : "idle";

  const starters = [1, 2, 3].map((n) => t(`chat.ctx.${kind}.${n}`));
  const chips = messages.length === 0 ? starters : suggestions;

  return (
    <>
      {!open && (
        <RoamingNano
          mood={faceMood}
          roam={!reduced}
          pause={nudge || reaction !== null}
          freeze={reaction !== null}
          parked={parked}
          label={t("chat.open", { name })}
          title={`${t("chat.open", { name })} (?)`}
          onOpen={openChat}
        >
          {reaction && (
            <div className={`nano-says glass glass--strong nano-says--${reaction === "found" ? "sad" : "glad"}`} role="status">
              {t(reaction === "found" ? "chat.scan.found" : "chat.scan.clear")}
            </div>
          )}
          {nudge && !reaction && (
            <div className="chat-nudge glass glass--strong" role="status">
              <button type="button" className="chat-nudge__ask" onClick={openChat}>
                {t("chat.nudge", { name })}
              </button>
              <button type="button" className="chat-nudge__x" onClick={() => setNudge(false)} aria-label={t("chat.dismiss")}>
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          )}
        </RoamingNano>
      )}
      {open && (
        <section className="chat glass glass--strong" role="dialog" aria-label={t("chat.title", { name })}>
          <header className="chat__head">
            <NanoAvatar size={44} mood={faceMood} talking={talking} />
            <div>
              <strong>{name}</strong>
              <small className="chat__status" aria-live="polite" data-status={statusKey}>
                {t(`chat.status.${statusKey}`)}
              </small>
            </div>
            <div className="chat__tools">
              <button
                type="button"
                className="btn btn--ghost btn--icon btn--sm chat__tool"
                onClick={toggleSound}
                aria-pressed={soundOn}
                aria-label={soundOn ? t("chat.sound.on") : t("chat.sound.off")}
                title={soundOn ? t("chat.sound.on") : t("chat.sound.off")}
              >
                {soundOn ? <Bell size={17} aria-hidden="true" /> : <BellOff size={17} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--icon btn--sm chat__tool chat__pin"
                onClick={togglePark}
                aria-pressed={parked}
                aria-label={parked ? t("chat.park.release") : t("chat.park.park")}
                title={parked ? t("chat.park.release") : t("chat.park.park")}
              >
                {parked ? <PinOff size={17} aria-hidden="true" /> : <Pin size={17} aria-hidden="true" />}
              </button>
            </div>
            <button type="button" className="btn btn--ghost btn--sm chat__new" onClick={reset} disabled={messages.length === 0} aria-label={t("chat.newChat")} title={t("chat.newChat")}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>{t("chat.newChat")}</span>
            </button>
            <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={closeChat} aria-label={t("chat.close")}>
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="chat__log" ref={logRef} role="log" aria-live="polite">
            <div className="chat__row chat__row--bot">
              <NanoAvatar size={28} mood="happy" still />
              <p className="chat__bubble chat__bubble--bot" dir="auto">{t("chat.welcome", { name })}</p>
            </div>
            {messages.map((message) =>
              message.role === "assistant" ? (
                <div key={message.id} className="chat__row chat__row--bot">
                  <NanoAvatar size={28} mood="idle" still />
                  <p className="chat__bubble chat__bubble--bot" dir="auto">
                    <BotText
                      text={message.text}
                      animate={!reduced && message.id === latest}
                      onGrow={scrollDown}
                      onDone={() => setTyping(false)}
                    />
                  </p>
                </div>
              ) : (
                <div key={message.id} className="chat__row chat__row--me">
                  <p className="chat__bubble chat__bubble--me" dir="auto">{message.text}</p>
                </div>
              ),
            )}
            {busy && (
              <div className="chat__row chat__row--bot">
                <NanoAvatar size={28} mood="thinking" still />
                <p className="chat__bubble chat__bubble--bot chat__typing" aria-label={t("chat.typing", { name })}>
                  <span /> <span /> <span />
                </p>
              </div>
            )}
          </div>

          <div className="chat__chips">
            {chips.map((text) => (
              <button key={text} type="button" className="chat__chip" dir="auto" onClick={() => void send(text)} disabled={busy}>
                {text}
              </button>
            ))}
          </div>

          {micDenied && (
            <p className="chat__note" role="alert">
              {t("chat.mic.denied")}
            </p>
          )}

          <form className="chat__form" onSubmit={submit}>
            <label className="visually-hidden" htmlFor="chat-input">{t("chat.placeholder")}</label>
            <input id="chat-input" ref={inputRef} className="input" value={draft} maxLength={500} placeholder={t("chat.placeholder")} onChange={(event) => setDraft(event.target.value)} autoComplete="off" />
            {canListen && (
              <button
                type="button"
                className="btn btn--ghost btn--icon chat__mic"
                data-on={listening}
                onClick={toggleMic}
                aria-pressed={listening}
                aria-label={listening ? t("chat.mic.stop") : t("chat.mic.start")}
                title={listening ? t("chat.mic.stop") : t("chat.mic.start")}
              >
                <Mic size={18} aria-hidden="true" />
              </button>
            )}
            <button type="submit" className="btn btn--primary btn--icon" disabled={busy || !draft.trim()} aria-label={t("chat.send")}>
              <Send size={18} aria-hidden="true" className="flip-rtl" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
