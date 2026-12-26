/** Decides whether the 3D scenes should run at all on this device. */
export function canRender3D(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
  } catch {
    return false;
  }
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory <= 2) return false;
  if (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2) return false;
  return true;
}
