import type { ImagingResult } from "./types";

/** Whether the scan shows cancer: a stated cancer type, or any region marked as a tumor. */
export function cancerFound(result: Pick<ImagingResult, "cancer_type" | "regions">): boolean {
  return Boolean(result.cancer_type) || result.regions.some((region) => region.kind === "tumor");
}
