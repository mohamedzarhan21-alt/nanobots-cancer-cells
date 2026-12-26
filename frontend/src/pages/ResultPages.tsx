import { Download, Pencil, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";

import { runsApi } from "../api/endpoints";
import { useAuth } from "../app/AuthContext";
import { useAsync, useErrorText, usePageTitle } from "../app/hooks";
import { useTheme } from "../app/ThemeContext";
import { TextField } from "../components/Field";
import { Overlay } from "../components/Overlay";
import { ShareDialog } from "../components/ShareDialog";
import { renderImagingImage } from "../imaging/exportImaging";
import { ImagingResultView } from "../imaging/ImagingResultView";
import { ScanView } from "../imaging/ScanView";
import { gradeText, stageText } from "../imaging/format";
import { useSample } from "../imaging/useSample";
import { useToast } from "../components/Toast";
import { useFormatters } from "../i18n";
import { downloadBlob } from "../visual/exportImage";

function RenameDialog({ initial, onSave, onClose }: { initial: string; onSave: (name: string) => Promise<void>; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onSave(name.trim());
    } finally {
      setBusy(false);
    }
  };
  return (
    <Overlay title={t("results.rename")} onClose={onClose}>
      <form onSubmit={submit}>
        <TextField label={t("results.name")} value={name} onChange={setName} maxLength={120} />
        <div className="cluster">
          <button className="btn btn--primary" type="submit" disabled={busy || !name.trim()}>{t("common.save")}</button>
          <button className="btn btn--ghost" type="button" onClick={onClose}>{t("common.cancel")}</button>
        </div>
      </form>
    </Overlay>
  );
}

function ConfirmDialog({ title, text, confirmLabel, onConfirm, onClose }: { title: string; text: string; confirmLabel: string; onConfirm: () => Promise<void>; onClose: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  return (
    <Overlay title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="cluster">
        <button className="btn btn--danger" type="button" disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmLabel}</button>
        <button className="btn btn--ghost" type="button" onClick={onClose}>{t("common.cancel")}</button>
      </div>
    </Overlay>
  );
}

export { ConfirmDialog };

export function MyResultsPage() {
  const { t } = useTranslation();
  usePageTitle(t("results.title"));
  const fmt = useFormatters();
  const errorText = useErrorText();
  const { notify } = useToast();
  const { data, loading, reload } = useAsync(runsApi.list, []);
  const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null);
  const runs = (data ?? []).filter((run) => run.result_json.kind === "imaging" && run.result_json.imaging);

  return (
    <div>
      <header className="reveal">
        <p className="eyebrow">{t("results.eyebrow")}</p>
        <h1>{t("results.title")}</h1>
      </header>
      {loading && <div className="spinner" role="status" aria-label={t("common.loading")} />}
      {!loading && runs.length === 0 && (
        <div className="glass empty">
          <p>{t("results.empty")}</p>
          <Link to="/simulation" className="btn btn--primary">{t("results.emptyCta")}</Link>
        </div>
      )}
      <ul className="runs">
        {runs.map((run, index) => (
          <li key={run.id} className="run glass reveal" style={{ ["--i" as string]: index }}>
            <Link to={`/results/${run.id}`} className="run__thumb" aria-label={run.name}>
              {run.result_json.imaging && <ScanView result={run.result_json.imaging} label={run.name} />}
            </Link>
            <div className="run__body">
              <h2><Link to={`/results/${run.id}`}>{run.name}</Link></h2>
              <p className="muted">{t("imaging.title")} · {fmt.dateTime(run.created_at)}</p>
              <p className="num">
                {t("results.imagingLine", {
                  type: t(`imaging.types.${run.result_json.imaging?.cancer_type ?? ""}`, { defaultValue: t("imaging.notStated") }),
                })}
              </p>
              <div className="row-actions">
                <button className="btn btn--sm" type="button" onClick={() => setRenaming({ id: run.id, name: run.name })}><Pencil size={16} aria-hidden="true" /> {t("results.rename")}</button>
                <button className="btn btn--sm btn--danger" type="button" onClick={() => setDeleting({ id: run.id, name: run.name })}><Trash2 size={16} aria-hidden="true" /> {t("common.delete")}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {renaming && (
        <RenameDialog
          initial={renaming.name}
          onClose={() => setRenaming(null)}
          onSave={async (name) => {
            try {
              await runsApi.rename(renaming.id, name);
              setRenaming(null);
              reload();
            } catch (error) {
              notify(errorText(error), "bad");
            }
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("results.deleteTitle")}
          text={t("results.deleteText", { name: deleting.name })}
          confirmLabel={t("common.delete")}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await runsApi.remove(deleting.id);
              setDeleting(null);
              reload();
            } catch (error) {
              notify(errorText(error), "bad");
            }
          }}
        />
      )}
    </div>
  );
}

export function ResultPage() {
  const { id } = useParams();
  const runId = Number(id);
  const { t, i18n } = useTranslation();
  const fmt = useFormatters();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { palette } = useTheme();
  const { notify } = useToast();
  const errorText = useErrorText();
  const run = useAsync(() => runsApi.get(runId), [runId]);
  const comments = useAsync(() => runsApi.comments(runId), [runId]);
  const [sharing, setSharing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [draft, setDraft] = useState("");
  const sample = useSample();
  usePageTitle(run.data?.name ?? t("results.title"));

  if (run.loading) return <div className="spinner" role="status" aria-label={t("common.loading")} />;
  if (run.error || !run.data) {
    return (
      <div className="glass glass--pad notice">
        <h1>{t("errors.not_found")}</h1>
        <Link to="/results" className="btn">{t("results.back")}</Link>
      </div>
    );
  }
  const detail = run.data;
  const imagingResult = detail.result.kind === "imaging" ? detail.result.imaging : undefined;
  if (!imagingResult) {
    return (
      <div className="glass glass--pad notice">
        <h1>{t("errors.not_found")}</h1>
        <Link to="/results" className="btn">{t("results.back")}</Link>
      </div>
    );
  }
  const isDoctorViewer = user?.role === "doctor" && !detail.is_owner;

  const download = async () => {
    if (sample) {
      const found = imagingResult;
      const typeName = found.cancer_type ? t(`imaging.types.${found.cancer_type}`, { defaultValue: found.cancer_type }) : t("imaging.notStated");
      const imageBlob = await renderImagingImage(found, palette, {
        headline: t("imaging.headline", { type: typeName }),
        lines: [`${t("imaging.grade")}: ${gradeText(t, found)}`, `${t("imaging.stage")}: ${stageText(t, found)}`],
        tumorName: t("imaging.legend.tumor.name"),
        fieldName: t("imaging.legend.lung_field.name"),
        credit: t("imaging.credit", { title: sample.source.title, author: sample.source.author, license: sample.source.license }),
        rtl: i18n.language === "ar",
        fontFamily: getComputedStyle(document.body).fontFamily,
      });
      downloadBlob(imageBlob, `lung-ct-sample-result-${detail.id}.png`);
      return;
    }
  };

  const sendComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    try {
      await runsApi.comment(runId, draft.trim());
      setDraft("");
      comments.reload();
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  const viewTitle = detail.is_owner ? detail.name : t("results.sharedBy", { name: detail.owner_name, email: detail.owner_email ?? "", title: detail.name });
  const viewActions = (
          detail.is_owner ? (
      <>
        <button type="button" className="btn" onClick={() => setRenaming(true)}><Pencil size={18} aria-hidden="true" /> {t("results.rename")}</button>
        <button type="button" className="btn" onClick={() => setSharing(true)}><Share2 size={18} aria-hidden="true" /> {t("result.share")}</button>
        <button type="button" className="btn" onClick={download}><Download size={18} aria-hidden="true" /> {t("result.download")}</button>
        <button type="button" className="btn btn--danger" onClick={() => setDeleting(true)}><Trash2 size={18} aria-hidden="true" /> {t("common.delete")}</button>
      </>
    ) : (
      <button type="button" className="btn" onClick={download}><Download size={18} aria-hidden="true" /> {t("result.download")}</button>
    )
  );
  const viewExtras = (
    <>
        {!detail.is_owner && <p className="badge">{t("results.readOnly")}</p>}
        <section className="glass glass--pad comments" aria-labelledby="comments-title">
          <h2 id="comments-title">{t("comments.title")}</h2>
          {(comments.data ?? []).length === 0 && <p className="muted">{t("comments.none")}</p>}
          <ul className="comment-list">
            {(comments.data ?? []).map((comment) => (
              <li key={comment.id}>
                <strong>{comment.author_name}</strong> <span className="muted">{fmt.dateTime(comment.created_at)}</span>
                <p>{comment.body}</p>
              </li>
            ))}
          </ul>
          {isDoctorViewer && (
            <form onSubmit={sendComment} className="stack">
              <div className="field">
                <label htmlFor="comment-body">{t("comments.write")}</label>
                <textarea id="comment-body" className="textarea" maxLength={1000} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <span className="field-hint">{t("comments.visibleToOwner")}</span>
              </div>
              <button type="submit" className="btn btn--primary" disabled={!draft.trim()}>{t("comments.send")}</button>
            </form>
          )}
        </section>
    </>
  );

  return (
    <div>
      <Link to={detail.is_owner ? "/results" : "/staff/results"} className="muted">{t("results.back")}</Link>
      <ImagingResultView result={imagingResult} title={viewTitle} actions={viewActions}>
        {viewExtras}
      </ImagingResultView>
      {sharing && <ShareDialog runId={runId} onClose={() => setSharing(false)} />}
      {renaming && (
        <RenameDialog
          initial={detail.name}
          onClose={() => setRenaming(false)}
          onSave={async (name) => {
            try {
              await runsApi.rename(runId, name);
              setRenaming(false);
              run.reload();
            } catch (error) {
              notify(errorText(error), "bad");
            }
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("results.deleteTitle")}
          text={t("results.deleteText", { name: detail.name })}
          confirmLabel={t("common.delete")}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            try {
              await runsApi.remove(runId);
              navigate("/results");
            } catch (error) {
              notify(errorText(error), "bad");
            }
          }}
        />
      )}
    </div>
  );
}
