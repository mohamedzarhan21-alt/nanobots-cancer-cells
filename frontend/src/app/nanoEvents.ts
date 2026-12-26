/** A tiny message channel so the scan page can tell Nano how the scan went, without the two knowing each other. */

const SCAN_RESULT_EVENT = "nano:scan-result";

/** A private channel (not the window), so it also works in tests and cannot clash with page events. */
const channel = new EventTarget();

export interface ScanResultDetail {
  /** True when a tumor is marked in the scan. */
  found: boolean;
}

export function announceScanResult(found: boolean): void {
  channel.dispatchEvent(new CustomEvent<ScanResultDetail>(SCAN_RESULT_EVENT, { detail: { found } }));
}

/** Calls `listener` whenever a scan result is announced. Returns the function that stops listening. */
export function onScanResult(listener: (found: boolean) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<ScanResultDetail>).detail.found);
  channel.addEventListener(SCAN_RESULT_EVENT, handle);
  return () => channel.removeEventListener(SCAN_RESULT_EVENT, handle);
}
