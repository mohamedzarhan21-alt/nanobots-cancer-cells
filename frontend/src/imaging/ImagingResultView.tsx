import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { RegionMark, ScanView } from "./ScanView";
import type { ImagingResult, RegionKind } from "./types";
import { gradeText, stageText } from "./format";
import { SeverityLegend, SeverityMeter } from "./Severity";
import { gradeLevel, stageLevel } from "./severityLevel";
import { useSample } from "./useSample";

interface Props {
  result: ImagingResult;
  title?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

const KINDS: RegionKind[] = ["tumor", "lung_field"];

function Fact({ label, value, hint, level, kind }: { label: string; value: string; hint?: string; level?: number | null; kind?: "grade" | "stage" }) {
  return (
    <div className="stat">
      <div className="stat__label">{label}</div>
      <div className="stat__value stat__value--text" style={level ? { color: `var(--lv${level})` } : undefined}>{value}</div>
      {kind && level ? <SeverityMeter kind={kind} level={level} /> : null}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

/** Plain-words result of the lung CT sample: type, grade, stage, marked areas and what they mean. */
export function ImagingResultView({ result, title, actions, children }: Props) {
  const { t } = useTranslation();
  const sample = useSample();
  const notStated = t("imaging.notStated");
  const typeName = result.cancer_type
    ? t(`imaging.types.${result.cancer_type}`, { defaultValue: result.cancer_type })
    : notStated;
  const tumors = result.regions.filter((region) => region.kind === "tumor").length;

  return (
    <article className="result">
      <header className="result__head reveal">
        {title && <p className="eyebrow">{title}</p>}
        <h1 className="result__headline">{t("imaging.headline", { type: typeName })}</h1>
        <p className="result__sub">{t("imaging.subline", { count: tumors })}</p>
      </header>

      <div className="result__grid">
        <section className="glass glass--pad reveal" style={{ ["--i" as string]: 1 }}>
          <ScanView result={result} label={t("imaging.imageLabel")} />
          <p className="field-hint">{t("imaging.sideHint")}</p>
        </section>
        <aside className="glass glass--pad reveal" style={{ ["--i" as string]: 2 }}>
          <section className="legend" aria-labelledby="scan-legend">
            <h3 id="scan-legend" className="legend__title">{t("legend.title")}</h3>
            <ul className="legend__list">
              {KINDS.map((kind) => (
                <li key={kind} className="legend__item">
                  <RegionMark kind={kind} />
                  <span>
                    <strong>{t(`imaging.legend.${kind}.name`)}</strong>
                    <small>{t(`imaging.legend.${kind}.hint`)}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <section className="stats stats--three reveal" style={{ ["--i" as string]: 3 }} aria-label={t("imaging.factsLabel")}>
        <Fact label={t("imaging.type")} value={typeName} hint={t("imaging.typeHint")} />
        <Fact label={t("imaging.grade")} value={gradeText(t, result)} hint={result.grade ? undefined : t("imaging.gradeHint")} level={gradeLevel(result.grade)} kind="grade" />
        <Fact label={t("imaging.stage")} value={stageText(t, result)} hint={result.stage ? undefined : t("imaging.stageHint")} level={stageLevel(result.stage)} kind="stage" />
      </section>

      <section className="severity-legends reveal" style={{ ["--i" as string]: 4 }}>
        <div className="glass glass--pad"><SeverityLegend kind="grade" active={gradeLevel(result.grade)} /></div>
        <div className="glass glass--pad"><SeverityLegend kind="stage" active={stageLevel(result.stage)} /></div>
      </section>

      {sample && (
        <p className="muted credit">
          {t("imaging.credit", { title: sample.source.title, author: sample.source.author, license: sample.source.license })}{" "}
          <a href={sample.source.page_url} target="_blank" rel="noreferrer noopener">{t("imaging.creditLink")}</a>
        </p>
      )}
      {actions && <div className="result__actions cluster">{actions}</div>}
      {children}
    </article>
  );
}

