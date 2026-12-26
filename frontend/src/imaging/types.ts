/** Imaging sample: a public-license CT image with hand-marked areas. No model is involved. */

export type RegionKind = "tumor" | "lung_field";

export interface ImagingRegion {
  id: string;
  kind: RegionKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ImagingSource {
  title: string;
  author: string;
  license: string;
  license_url: string;
  page_url: string;
  caption: string;
}

export interface ImagingResult {
  sample_id: string;
  image_url: string;
  cancer_type: string | null;
  grade: string | null;
  stage: string | null;
  regions: ImagingRegion[];
  is_sample: true;
  annotation_source: "hand_marked_sample";
}

export interface ImagingSample extends ImagingResult {
  source: ImagingSource;
}

export const IMAGING_SCENARIO = "lung_ct_sample";
export const IMAGING_MODEL_VERSION = "sample-annotation-1";

export async function loadSample(): Promise<ImagingSample> {
  const response = await fetch("/samples/lung-adenocarcinoma-ct.json");
  if (!response.ok) throw new Error("Sample not available");
  return (await response.json()) as ImagingSample;
}

/** The part that gets saved with the run (the source credit stays with the static sample). */
export function toResult(sample: ImagingSample): ImagingResult {
  return {
    sample_id: sample.sample_id,
    image_url: sample.image_url,
    cancer_type: sample.cancer_type,
    grade: sample.grade,
    stage: sample.stage,
    regions: sample.regions,
    is_sample: true,
    annotation_source: sample.annotation_source,
  };
}
