/**
 * Nano's sounds, made live with the Web Audio API (no sound files). Every cue is short and quiet,
 * and nothing plays until the person has used the page (browsers require that).
 */

export type Cue = "open" | "close" | "send" | "receive" | "babble" | "error" | "nudge" | "wave" | "cry" | "cheer";

interface Note {
  /** Start and end frequency in Hz (a glide when they differ). */
  from: number;
  to?: number;
  /** Start offset and length in seconds. */
  at: number;
  length: number;
  type?: OscillatorType;
  gain?: number;
}

/**
 * The notes of every cue, in the spirit of a small robot pet: short, high, gliding chirps. Kept as data so
 * the sounds are easy to tune and to test. "babble" is replaced by a random chirp each time (see below).
 */
export const CUES: Record<Cue, Note[]> = {
  open: [
    { from: 420, to: 980, at: 0, length: 0.1, type: "triangle" },
    { from: 760, to: 1500, at: 0.11, length: 0.09, type: "triangle" },
    { from: 1500, to: 1250, at: 0.21, length: 0.1, type: "sine", gain: 0.8 },
  ],
  close: [
    { from: 1100, to: 640, at: 0, length: 0.11, type: "triangle" },
    { from: 640, to: 330, at: 0.12, length: 0.16, type: "triangle", gain: 0.8 },
  ],
  send: [
    { from: 700, to: 1350, at: 0, length: 0.07, type: "triangle", gain: 1.1 },
    { from: 1350, to: 1100, at: 0.075, length: 0.04, type: "sine", gain: 0.7 },
  ],
  receive: [
    { from: 800, to: 1250, at: 0, length: 0.08, type: "triangle" },
    { from: 1000, to: 1700, at: 0.1, length: 0.11, type: "triangle" },
  ],
  babble: [{ from: 900, to: 1400, at: 0, length: 0.07, type: "triangle", gain: 0.5 }],
  error: [
    { from: 520, to: 300, at: 0, length: 0.16, type: "triangle", gain: 0.9 },
    { from: 430, to: 200, at: 0.18, length: 0.22, type: "triangle", gain: 0.9 },
  ],
  nudge: [
    { from: 600, to: 1600, at: 0, length: 0.16, type: "sine" },
    { from: 1600, to: 1300, at: 0.17, length: 0.07, type: "sine", gain: 0.7 },
  ],
  wave: [
    { from: 1200, to: 1500, at: 0, length: 0.06, type: "triangle" },
    { from: 1500, to: 1200, at: 0.08, length: 0.06, type: "triangle" },
    { from: 1200, to: 1700, at: 0.16, length: 0.06, type: "triangle" },
    { from: 1700, to: 1350, at: 0.24, length: 0.1, type: "triangle", gain: 0.8 },
  ],
  // Sobbing: slow falling wails with a little hiccup between them.
  cry: [
    { from: 640, to: 380, at: 0, length: 0.3, type: "triangle", gain: 0.9 },
    { from: 520, to: 330, at: 0.38, length: 0.3, type: "triangle", gain: 0.85 },
    { from: 700, to: 560, at: 0.78, length: 0.07, type: "sine", gain: 0.6 },
    { from: 560, to: 600, at: 0.88, length: 0.07, type: "sine", gain: 0.6 },
    { from: 600, to: 300, at: 1.0, length: 0.36, type: "triangle", gain: 0.8 },
  ],
  // Cheering: a fast climbing run of chirps that ends on a happy high note.
  cheer: [
    { from: 700, to: 900, at: 0, length: 0.07, type: "triangle" },
    { from: 900, to: 1150, at: 0.08, length: 0.07, type: "triangle" },
    { from: 1150, to: 1450, at: 0.16, length: 0.07, type: "triangle" },
    { from: 1450, to: 1800, at: 0.24, length: 0.07, type: "triangle" },
    { from: 1500, to: 2000, at: 0.34, length: 0.16, type: "sine", gain: 0.9 },
    { from: 2000, to: 1700, at: 0.5, length: 0.1, type: "sine", gain: 0.6 },
  ],
};

/** One random little chirp, so the "talking" sounds like a pet's babble and never repeats exactly. */
function randomChirp(): Note[] {
  const base = 650 + Math.random() * 900;
  const rise = Math.random() < 0.6;
  const length = 0.05 + Math.random() * 0.06;
  const notes: Note[] = [
    { from: base, to: rise ? base * 1.45 : base * 0.7, at: 0, length, type: "triangle", gain: 0.5 },
  ];
  if (Math.random() < 0.4) {
    notes.push({ from: base * 1.3, to: base * 1.6, at: length + 0.015, length: 0.04, type: "sine", gain: 0.4 });
  }
  return notes;
}

const MASTER_VOLUME = 0.13;
const STORAGE_KEY = "nb.chat.sound";

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let enabled = readPreference();
let lastBabble = 0;

function readPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function soundsEnabled(): boolean {
  return enabled;
}

export function setSoundsEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? "on" : "off");
  } catch {
    /* storage may be blocked; the choice then lasts for this visit only */
  }
}

function audio(): AudioContext | null {
  if (context) return context;
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

/** Plays one cue. Does nothing when sounds are off or the browser cannot play audio. */
export function playCue(cue: Cue): void {
  if (!enabled) return;
  if (cue === "babble") {
    const now = performance.now();
    if (now - lastBabble < 110) return;
    lastBabble = now;
  }
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  const start = ctx.currentTime + 0.005;
  for (const note of cue === "babble" ? randomChirp() : CUES[cue]) {
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    const begin = start + note.at;
    const end = begin + note.length;
    oscillator.type = note.type ?? "sine";
    oscillator.frequency.setValueAtTime(note.from, begin);
    if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
    const peak = MASTER_VOLUME * (note.gain ?? 1);
    volume.gain.setValueAtTime(0.0001, begin);
    volume.gain.exponentialRampToValueAtTime(peak, begin + Math.min(0.012, note.length / 3));
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(volume).connect(ctx.destination);
    oscillator.start(begin);
    oscillator.stop(end + 0.02);
  }
}
