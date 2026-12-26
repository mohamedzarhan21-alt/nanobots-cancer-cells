import { describe, expect, it } from "vitest";

import { CUES } from "../visual/nanoSound";
import type { Cue } from "../visual/nanoSound";
import { cancerFound } from "../imaging/finding";
import { announceScanResult, onScanResult } from "../app/nanoEvents";
import { moodForReply, moodForScan } from "./nanoMood";

describe("moodForReply", () => {
  it("shows care for medical answers and confusion for unknown ones", () => {
    expect(moodForReply("medical")).toBe("careful");
    expect(moodForReply("fallback")).toBe("puzzled");
  });

  it("waves for greetings and thanks, apologizes for errors, and is happy otherwise", () => {
    expect(moodForReply("greeting")).toBe("wave");
    expect(moodForReply("thanks")).toBe("wave");
    expect(moodForReply("error")).toBe("sorry");
    expect(moodForReply("ai")).toBe("happy");
    expect(moodForReply("install")).toBe("happy");
  });
});

describe("sound cues", () => {
  const names = Object.keys(CUES) as Cue[];

  it("defines every cue with short, audible, in-order notes", () => {
    expect(names.sort()).toEqual(["babble", "cheer", "close", "cry", "error", "nudge", "open", "receive", "send", "wave"]);
    for (const name of names) {
      let previousStart = 0;
      for (const note of CUES[name]) {
        expect(note.from).toBeGreaterThan(80);
        expect(note.from).toBeLessThan(4000);
        expect(note.length).toBeGreaterThan(0);
        expect(note.at + note.length).toBeLessThan(1.6);
        expect(note.at).toBeGreaterThanOrEqual(previousStart);
        previousStart = note.at;
      }
    }
  });
});

describe("how Nano feels about a scan", () => {
  it("cries when a tumor is marked and is overjoyed when there is none", () => {
    expect(moodForScan(true)).toBe("crying");
    expect(moodForScan(false)).toBe("joyful");
  });

  it("finds cancer from a stated type or from any tumor region, and not from a healthy lung field alone", () => {
    expect(cancerFound({ cancer_type: "lung_adenocarcinoma", regions: [] })).toBe(true);
    expect(cancerFound({ cancer_type: null, regions: [{ id: "a", kind: "tumor", x: 0, y: 0, w: 1, h: 1 }] })).toBe(true);
    expect(cancerFound({ cancer_type: null, regions: [{ id: "b", kind: "lung_field", x: 0, y: 0, w: 1, h: 1 }] })).toBe(false);
    expect(cancerFound({ cancer_type: null, regions: [] })).toBe(false);
  });

  it("delivers the announcement to listeners until they stop listening", () => {
    const heard: boolean[] = [];
    const stop = onScanResult((found) => heard.push(found));
    announceScanResult(true);
    announceScanResult(false);
    stop();
    announceScanResult(true);
    expect(heard).toEqual([true, false]);
  });
});
