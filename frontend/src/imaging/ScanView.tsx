import { useTranslation } from "react-i18next";

import type { ImagingResult, RegionKind } from "./types";

interface Props {
  result: ImagingResult;
  label: string;
  /** 0..1: how much of the marking is revealed (used for the scanning animation). */
  reveal?: number;
  /** Vertical scan line position 0..1, or null for none. */
  scan?: number | null;
}

/** Shared shape language for marked areas; the legend uses the same drawing. */
export function RegionMark({ kind, size = 34 }: { kind: RegionKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {kind === "tumor" ? (
        <>
          <rect x="6" y="6" width="28" height="28" fill="var(--c-cancer)" fillOpacity="0.28" stroke="var(--c-cancer)" strokeWidth="3" />
          <path d="M6 14V6h8M26 6h8v8M34 26v8h-8M14 34H6v-8" fill="none" stroke="var(--c-cancer)" strokeWidth="5" />
        </>
      ) : (
        <rect x="5" y="7" width="30" height="26" rx="9" fill="none" stroke="var(--c-healthy)" strokeWidth="3" strokeDasharray="5 4" />
      )}
    </svg>
  );
}

/** The CT image with the marked areas drawn over it. */
export function ScanView({ result, label, reveal = 1, scan = null }: Props) {
  const { t } = useTranslation();
  const shown = result.regions.filter((region) => reveal >= 1 || reveal > (region.kind === "tumor" ? 0.45 : 0.05));
  return (
    <div className="scan" role="img" aria-label={label}>
      <img src={result.image_url} alt="" className="scan__image" draggable={false} />
      <svg className="scan__overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {shown.map((region) =>
          region.kind === "lung_field" ? (
            <rect key={region.id} x={region.x * 100} y={region.y * 100} width={region.w * 100} height={region.h * 100} rx="3" fill="none" stroke="var(--c-healthy)" strokeWidth="0.7" strokeDasharray="2.2 1.6" vectorEffect="non-scaling-stroke" className="scan__field" />
          ) : (
            <g key={region.id} className="scan__tumor">
              <rect x={region.x * 100} y={region.y * 100} width={region.w * 100} height={region.h * 100} fill="var(--c-cancer)" fillOpacity="0.22" stroke="var(--c-cancer)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
              <path
                d={`M${region.x * 100} ${region.y * 100 + 3}V${region.y * 100}h3M${(region.x + region.w) * 100 - 3} ${region.y * 100}h3v3M${(region.x + region.w) * 100} ${(region.y + region.h) * 100 - 3}v3h-3M${region.x * 100 + 3} ${(region.y + region.h) * 100}h-3v-3`}
                fill="none" stroke="var(--c-cancer)" strokeWidth="4.5" vectorEffect="non-scaling-stroke"
              />
            </g>
          ),
        )}
      </svg>
      {result.regions.filter((r) => r.kind === "tumor" && reveal >= 1).map((region) => (
        <span key={region.id} className="scan__tag" style={{ left: `${region.x * 100}%`, top: `${Math.max(0, region.y * 100 - 8)}%` }}>
          {t("imaging.tumorTag")}
        </span>
      ))}
      {scan !== null && <span className="scan__line" style={{ left: `${scan * 100}%` }} />}
      <span className="scan__side scan__side--left">{t("imaging.patientRight")}</span>
      <span className="scan__side scan__side--right">{t("imaging.patientLeft")}</span>
    </div>
  );
}
