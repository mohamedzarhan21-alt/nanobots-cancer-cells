import { useId } from "react";

export type NanoMood =
  | "idle"
  | "happy"
  | "wave"
  | "thinking"
  | "listening"
  | "careful"
  | "puzzled"
  | "sorry"
  | "crying"
  | "joyful";

/** Little performances Nano does on its own while it is not busy. */
export type NanoTrick =
  | "spin"
  | "hop"
  | "dance"
  | "peek"
  | "sleepy"
  | "surprised"
  | "love"
  | "dizzy"
  | "wink"
  | "curious";

interface Props {
  size?: number;
  mood?: NanoMood;
  /** True while Nano is "speaking" (typing a reply). */
  talking?: boolean;
  /** A self-started performance (only shown while the mood is calm). */
  trick?: NanoTrick | null;
  /** Walking direction: -1 left, 1 right, 0 standing. */
  walk?: -1 | 0 | 1;
  /** No animation and no glow: for the small copies next to every message. */
  still?: boolean;
}

/** Where the little stars twinkle when Nano is overjoyed. */
const SPARKLES = [
  [5, 9],
  [59, 8],
  [61, 47],
  [3, 46],
] as const;

const EYES = [
  { side: "l", x: 24 },
  { side: "r", x: 40 },
] as const;

/**
 * Nano's face, drawn in the style of a small desktop companion robot: a dark rounded head with a black
 * screen, two glowing cyan rounded eyes, blue headphone-style ear cups, and two tiny feet. The expression is
 * made by two "eyelids" over each eye (top and bottom) plus the gaze and the glow, and CSS does the motion.
 */
export function NanoAvatar({ size = 40, mood = "idle", talking = false, trick = null, walk = 0, still = false }: Props) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={still ? "nano nano--still" : "nano"}
      data-mood={mood}
      data-talking={talking}
      data-trick={trick ?? undefined}
      data-walk={walk === 0 ? undefined : walk}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3350" />
          <stop offset="1" stopColor="#0c101c" />
        </linearGradient>
        <linearGradient id={`${id}-cup`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d70f0" />
          <stop offset="1" stopColor="#2a2f9a" />
        </linearGradient>
        <linearGradient id={`${id}-foot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3250" />
          <stop offset="1" stopColor="#10141f" />
        </linearGradient>
        {EYES.map(({ side }) => (
          <clipPath key={side} id={`${id}-clip-${side}`}>
            <rect x="-5" y="-6.5" width="10" height="13" rx="4.2" />
          </clipPath>
        ))}
      </defs>

      <g className="nano__feet">
        <rect className="nano__foot nano__foot--l" x="14" y="51" width="16" height="7" rx="3.2" fill={`url(#${id}-foot)`} />
        <rect className="nano__foot nano__foot--r" x="34" y="51" width="16" height="7" rx="3.2" fill={`url(#${id}-foot)`} />
        <rect x="21" y="43" width="22" height="10" rx="3.5" fill="#141927" />
      </g>

      <g className="nano__head">
        <path className="nano__band" d="M8 24 C8 1.5 56 1.5 56 24" fill="none" stroke="#4658d8" strokeWidth="2.6" strokeLinecap="round" />
        <rect className="nano__cup" x="2.5" y="20" width="7.5" height="18" rx="3.6" fill={`url(#${id}-cup)`} />
        <rect className="nano__cup" x="54" y="20" width="7.5" height="18" rx="3.6" fill={`url(#${id}-cup)`} />
        <circle className="nano__ring" cx="6.25" cy="29" r="2.3" fill="none" strokeWidth="1.3" />
        <circle className="nano__ring" cx="57.75" cy="29" r="2.3" fill="none" strokeWidth="1.3" />

        <rect x="8.5" y="6.5" width="47" height="38" rx="14" fill={`url(#${id}-head)`} stroke="#3a4468" strokeWidth="0.7" />
        <path d="M17 9.5 Q32 6.2 47 9.5" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="13.5" y="11" width="37" height="28" rx="10" fill="#03060b" />

        {EYES.map(({ side, x }) => (
          <g key={side} className={`nano__eye nano__eye--${side}`} transform={`translate(${x} 25)`}>
            <g className="nano__track">
              <g className="nano__gaze">
                <g className="nano__shape">
                  <rect className="nano__iris" x="-5" y="-6.5" width="10" height="13" rx="4.2" />
                  <g clipPath={`url(#${id}-clip-${side})`}>
                    <rect className="nano__lid nano__lid--top" x="-11" y="-16" width="22" height="16" />
                    <ellipse className="nano__lid nano__lid--bottom" cx="0" cy="10" rx="9" ry="6" />
                  </g>
                </g>
                <path className="nano__heart" d="M0 6 C-8.5 0.5 -6.5 -6.5 0 -3 C6.5 -6.5 8.5 0.5 0 6Z" />
              </g>
            </g>
            <g transform="translate(0 5.5)">
              <path className="nano__tear" d="M0 0 C-1.7 2.7 -2.2 4 0 5.2 C2.2 4 1.7 2.7 0 0Z" />
            </g>
          </g>
        ))}

        <text className="nano__zzz" x="46" y="12" fontSize="9" fontWeight="700">z</text>
        <path className="nano__frown" d="M28 37.8 Q32 34.4 36 37.8" fill="none" strokeWidth="1.6" strokeLinecap="round" />
        <path className="nano__smile" d="M28.5 34.4 Q32 37.6 35.5 34.4" fill="none" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      {SPARKLES.map(([x, y], index) => (
        <path
          key={index}
          className="nano__sparkle"
          style={{ animationDelay: `${index * 0.18}s` }}
          transform={`translate(${x} ${y})`}
          d="M0 -3.4 L1 -1 L3.4 0 L1 1 L0 3.4 L-1 1 L-3.4 0 L-1 -1Z"
        />
      ))}
    </svg>
  );
}
