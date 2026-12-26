import type { NanoMood } from "./NanoAvatar";

/** Nano's expression after an answer, from what kind of answer it was. */
export function moodForReply(topic: string): NanoMood {
  switch (topic) {
    case "medical":
      return "careful";
    case "fallback":
      return "puzzled";
    case "greeting":
    case "thanks":
      return "wave";
    case "error":
      return "sorry";
    default:
      return "happy";
  }
}

/** How Nano feels about a scan: sad and crying when a tumor is marked, overjoyed when there is none. */
export function moodForScan(cancerFound: boolean): NanoMood {
  return cancerFound ? "crying" : "joyful";
}
