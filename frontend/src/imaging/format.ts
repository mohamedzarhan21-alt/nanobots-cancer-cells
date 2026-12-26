import type { TFunction } from "i18next";

import type { ImagingResult } from "./types";

/** Human text for grade and stage; empty values read as "not stated". */
export function gradeText(t: TFunction, result: ImagingResult): string {
  return result.grade ? t("imaging.gradeValue", { value: result.grade }) : t("imaging.notStated");
}

export function stageText(t: TFunction, result: ImagingResult): string {
  return result.stage ? t("imaging.stageValue", { value: result.stage }) : t("imaging.notStated");
}
