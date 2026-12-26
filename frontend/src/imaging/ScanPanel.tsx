import { Download, Play, RotateCcw, Share2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { runsApi } from "../api/endpoints";
import type { RunDetail } from "../api/types";
import { useErrorText, useReducedMotion } from "../app/hooks";
import { announceScanResult } from "../app/nanoEvents";
import { useTheme } from "../app/ThemeContext";
import { ShareDialog } from "../components/ShareDialog";
import { useToast } from "../components/Toast";
import { useFormatters } from "../i18n";
import { downloadBlob } from "../visual/exportImage";
import { renderImagingImage } from "./exportImaging";
import { cancerFound } from "./finding";
import { gradeText, stageText } from "./format";
import { ImagingResultView } from "./ImagingResultView";
import { ScanView } from "./ScanView";
import { IMAGING_MODEL_VERSION, IMAGING_SCENARIO, toResult } from "./types";
import { useSample } from "./useSample";

const SCAN_MS = 3600;
type Stage = "ready" | "scanning" | "done";

/** Lung CT sample: press Analyze, watch the scan, read the result. The result saves itself. */
export function ScanPanel() {
  const { t, i18n } = useTranslation();
  const fmt = useFormatters();
  const { palette } = useTheme();
  const { notify } = useToast();
  const errorText = useErrorText();
  const reduced = useReducedMotion();
  const sample = useSample();
  const [stage, setStage] = useState<Stage>("ready");
  const [progress, setProgress] = useState(0);
  const [saved, setSaved] = useState<RunDetail | null>(null);
  const [sharing, setSharing] = useState(false);
  const frame = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const autoSave = useCallback(async () => {
    if (!sample) return;
    try {
      const params = await runsApi.prepare({ scenario: IMAGING_SCENARIO });
      const run = await runsApi.save(`${t("imaging.runName")} ${fmt.date(new Date())}`, params, {
        kind: "imaging",
        imaging: toResult(sample),
        model_version: IMAGING_MODEL_VERSION,
      });
      setSaved(run);
      notify(t("imaging.savedToast"));
    } catch (error) {
      notify(errorText(error), "bad");
    }
  }, [sample, t, fmt, notify, errorText]);

  const analyze = () => {
    if (!sample) return;
    setSaved(null);
    setProgress(0);
    if (reduced) {
      setStage("done");
      void autoSave();
      return;
    }
    setStage("scanning");
    const start = performance.now();
    const tick = (now: number) => {
      const value = Math.min(1, (now - start) / SCAN_MS);
      setProgress(value);
      if (value < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        setStage("done");
        void autoSave();
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (stage !== "done" || !sample) return;
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    announceScanResult(cancerFound(sample));
  }, [stage, sample]);

  const download = async () => {
    if (!sample) return;
    const typeName = sample.cancer_type
      ? t(`imaging.types.${sample.cancer_type}`, { defaultValue: sample.cancer_type })
      : t("imaging.notStated");
    const blob = await renderImagingImage(toResult(sample), palette, {
      headline: t("imaging.headline", { type: typeName }),
      lines: [
        `${t("imaging.grade")}: ${gradeText(t, sample)}`,
        `${t("imaging.stage")}: ${stageText(t, sample)}`,
      ],
      tumorName: t("imaging.legend.tumor.name"),
      fieldName: t("imaging.legend.lung_field.name"),
      credit: t("imaging.credit", { title: sample.source.title, author: sample.source.author, license: sample.source.license }),
      rtl: i18n.language === "ar",
      fontFamily: getComputedStyle(document.body).fontFamily,
    });
    downloadBlob(blob, "lung-ct-sample-result.png");
  };

  if (!sample) return <div className="spinner" role="status" aria-label={t("common.loading")} />;

  const caption =
    stage === "ready"
      ? t("imaging.caption.ready")
      : stage === "scanning"
        ? t(progress < 0.5 ? "imaging.caption.looking" : "imaging.caption.marking")
        : t("imaging.caption.done");

  return (
    <div className="scanpanel">
      <p className="muted">{t("imaging.lead")}</p>
      <section className="glass glass--pad scanpanel__stage" aria-label={t("imaging.stageLabel")}>
        <ScanView
          result={toResult(sample)}
          label={t("imaging.imageLabel")}
          reveal={stage === "done" ? 1 : stage === "scanning" ? Math.max(0, (progress - 0.5) * 2) : 0}
          scan={stage === "scanning" ? progress : null}
        />
        <p className="caption" role="status" aria-live="polite">{caption}</p>
        {stage === "scanning" && (
          <div className="stat__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t("imaging.progress")}>
            <span className="stat__fill stat__fill--treated" style={{ inlineSize: `${progress * 100}%` }} />
          </div>
        )}
        <div className="controls cluster">
          <button type="button" className="btn btn--primary btn--lg" onClick={analyze} disabled={stage === "scanning"} title={t("imaging.analyzeHint")}>
            <Play size={22} aria-hidden="true" /> {stage === "done" ? t("imaging.again") : t("imaging.analyze")}
          </button>
        </div>
        <p className="field-hint">{t("imaging.noUpload")}</p>
      </section>

      {stage === "done" && (
        <div ref={resultRef} className="sim__result">
          <ImagingResultView
            result={toResult(sample)}
            title={t("sim.resultTitle")}
            actions={
              <>
                <span className={saved ? "badge badge--ok" : "badge"}>{saved ? t("imaging.saved") : t("imaging.saving")}</span>
                <button type="button" className="btn" onClick={() => setStage("ready")}>
                  <RotateCcw size={18} aria-hidden="true" /> {t("result.runAgain")}
                </button>
                <button type="button" className="btn" onClick={() => setSharing(true)} disabled={!saved}>
                  <Share2 size={18} aria-hidden="true" /> {t("result.share")}
                </button>
                <button type="button" className="btn" onClick={download}>
                  <Download size={18} aria-hidden="true" /> {t("result.download")}
                </button>
                {saved && <Link className="btn btn--ghost" to={`/results/${saved.id}`}>{t("result.openSaved")}</Link>}
              </>
            }
          />
        </div>
      )}
      {sharing && saved && <ShareDialog runId={saved.id} onClose={() => setSharing(false)} />}
    </div>
  );
}
