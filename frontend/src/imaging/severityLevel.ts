/** Maps a grade ("2") or a stage ("IIIA") to a level from 1 (mildest) to 4 (most severe). */

export function gradeLevel(grade: string | null): number | null {
  const level = Number.parseInt(grade ?? "", 10);
  return level >= 1 && level <= 4 ? level : null;
}

export function stageLevel(stage: string | null): number | null {
  const match = /^(IV|III|II|I)/i.exec((stage ?? "").trim());
  if (!match) return null;
  return { I: 1, II: 2, III: 3, IV: 4 }[match[1].toUpperCase() as "I" | "II" | "III" | "IV"] ?? null;
}
