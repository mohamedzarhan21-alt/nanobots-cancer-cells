import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import ar from "./ar.json";
import en from "./en.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : flatten(value, `${prefix}${key}.`),
  );
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !name.endsWith(".test.ts") ? [path] : [];
  });
}

const levels = [1, 2, 3, 4];
const kinds = ["grade", "stage"];
/** Keys built from a template string, with every value they can take. */
const TEMPLATE_KEYS: Record<string, string[]> = {
  "home.steps.${step}.title": ["choose", "start", "read"].map((s) => `home.steps.${s}.title`),
  "home.steps.${step}.text": ["choose", "start", "read"].map((s) => `home.steps.${s}.text`),
  "imaging.legend.${kind}.name": ["tumor", "lung_field"].map((s) => `imaging.legend.${s}.name`),
  "imaging.legend.${kind}.hint": ["tumor", "lung_field"].map((s) => `imaging.legend.${s}.hint`),
  "imaging.severity.${kind}.${level}.name": kinds.flatMap((k) => levels.map((l) => `imaging.severity.${k}.${l}.name`)),
  "imaging.severity.${kind}.${level}.hint": kinds.flatMap((k) => levels.map((l) => `imaging.severity.${k}.${l}.hint`)),
  "imaging.severity.${kind}.title": kinds.map((k) => `imaging.severity.${k}.title`),
  "content.status.${item.status}": ["draft", "published"].map((s) => `content.status.${s}`),
  "content.review.${item.review_status}": ["not_required", "pending", "accurate", "needs_changes"].map((s) => `content.review.${s}`),
  "content.filter.${key}": ["all", "queue", "published"].map((s) => `content.filter.${s}`),
  "chat.status.${statusKey}": ["idle", "thinking", "typing", "listening", "sad", "glad"].map((s) => `chat.status.${s}`),
  "roles.${user.role}": ["user", "doctor", "admin"].map((s) => `roles.${s}`),
  "roles.${role}": ["user", "doctor", "admin"].map((s) => `roles.${s}`),
  "accounts.state.${account.status}": ["active", "disabled"].map((s) => `accounts.state.${s}`),
  "chat.ctx.${kind}.${n}": ["home", "simulation", "results", "result", "profile", "staff", "content", "accounts", "logs", "settings", "login", "register", "other"].flatMap((k) => ["1", "2", "3"].map((n) => `chat.ctx.${k}.${n}`)),
  "install.${platform}.title": ["ios", "android", "desktop"].map((s) => `install.${s}.title`),
  "install.${platform}.${step}": ["ios", "android", "desktop"].flatMap((p) => ["1", "2", "3"].map((n) => `install.${p}.${n}`)),
  "logs.${key}": ["audit", "security"].map((s) => `logs.${s}`),
};
/** Keys looked up with a default value, so a missing one never shows a raw key. */
const OPEN_PREFIXES = ["errors.", "imaging.types."];

describe("translations", () => {
  const enKeys = new Set(flatten(en as Tree));
  const arKeys = new Set(flatten(ar as Tree));

  it("Arabic and English have exactly the same keys", () => {
    expect([...enKeys].filter((key) => !arKeys.has(key))).toEqual([]);
    expect([...arKeys].filter((key) => !enKeys.has(key))).toEqual([]);
  });

  it("every literal key used in the source exists", () => {
    const missing: string[] = [];
    for (const file of sourceFiles(join(__dirname, ".."))) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) {
        if (!enKeys.has(match[1])) missing.push(`${file}: ${match[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("every template key used in the source is known and expands to existing keys", () => {
    const used = new Set<string>();
    for (const file of sourceFiles(join(__dirname, ".."))) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/\bt\(\s*`([^`]+)`/g)) used.add(match[1]);
    }
    const unknown = [...used].filter(
      (pattern) => !(pattern in TEMPLATE_KEYS) && !OPEN_PREFIXES.some((prefix) => pattern.startsWith(prefix)),
    );
    expect(unknown).toEqual([]);
    for (const keys of Object.values(TEMPLATE_KEYS)) for (const key of keys) expect(enKeys.has(key)).toBe(true);
  });
});
