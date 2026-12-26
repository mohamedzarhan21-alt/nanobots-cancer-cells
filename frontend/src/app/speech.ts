/** Voice for Nano: take dictation with the browser's own speech recognition. */

const SPEECH_LANG = { en: "en-US", ar: "ar-EG" } as const;

export type SpeechLanguage = keyof typeof SPEECH_LANG;

interface RecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEventLike {
  results: ArrayLike<RecognitionResultLike>;
}
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionCtor = new () => RecognitionLike;

function recognitionCtor(): RecognitionCtor | undefined {
  const scope = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export function dictationSupported(): boolean {
  return typeof window !== "undefined" && recognitionCtor() !== undefined;
}

export interface Dictation {
  stop: () => void;
}

/**
 * Starts listening. `onText` gets the words so far (and `final` once the person stops talking).
 * `onEnd` always runs at the end; `onDenied` runs if the microphone was refused.
 */
export function startDictation(
  language: SpeechLanguage,
  onText: (text: string, final: boolean) => void,
  onEnd: () => void,
  onDenied: () => void,
): Dictation | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = SPEECH_LANG[language];
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    let text = "";
    let final = false;
    for (let index = 0; index < event.results.length; index += 1) {
      text += event.results[index][0].transcript;
      final = event.results[index].isFinal;
    }
    onText(text.trim(), final);
  };
  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") onDenied();
  };
  recognition.onend = onEnd;
  try {
    recognition.start();
  } catch {
    onEnd();
    return null;
  }
  return { stop: () => recognition.stop() };
}
