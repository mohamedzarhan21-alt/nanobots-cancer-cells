import { useEffect, useState } from "react";

import { type ImagingSample, loadSample } from "./types";

/** Loads the static sample (image credit and annotation) once. */
export function useSample(): ImagingSample | null {
  const [sample, setSample] = useState<ImagingSample | null>(null);
  useEffect(() => {
    let active = true;
    loadSample()
      .then((value) => active && setSample(value))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return sample;
}
