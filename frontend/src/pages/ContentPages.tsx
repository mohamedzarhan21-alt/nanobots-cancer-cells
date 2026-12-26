import { Plus } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";

import { contentApi } from "../api/endpoints";
import type { ManagedContent } from "../api/types";
import { useAuth } from "../app/AuthContext";
import { useAsync, useErrorText, usePageTitle } from "../app/hooks";
import { TextField } from "../components/Field";
import { useToast } from "../components/Toast";
import { useFormatters } from "../i18n";
import { ConfirmDialog } from "./ResultPages";

type Filter = "all" | "queue" | "published";

function StatusBadges({ item }: { item: ManagedContent }) {
  const { t } = useTranslation();
  return (
    <span className="cluster">
      <span className={item.status === "published" ? "badge badge--ok" : "badge"}>{t(`content.status.${item.status}`)}</span>
      {item.is_medical && <span className="badge badge--warm">{t(`content.review.${item.review_status}`)}</span>}
    </span>
  );
}

export function ContentManagePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  usePageTitle(t("content.title"));
  const fmt = useFormatters();
  const { data, loading } = useAsync(contentApi.managed, []);
  const [filter, setFilter] = useState<Filter>("all");
  const items = (data ?? []).filter((item) => {
    if (filter === "queue") return item.is_medical && item.review_status === "pending";
    if (filter === "published") return item.status === "published";
    return true;
  });
  const isDoctor = user?.role === "doctor";

  return (
    <div>
      <header className="reveal page-head">
        <div>
          <p className="eyebrow">{isDoctor ? t("content.doctorEyebrow") : t("content.adminEyebrow")}</p>
          <h1>{isDoctor ? t("content.doctorTitle") : t("content.title")}</h1>
          <p className="muted">{isDoctor ? t("content.doctorLead") : t("content.adminLead")}</p>
        </div>
        <Link to="/manage/content/new" className="btn btn--primary"><Plus size={18} aria-hidden="true" /> {t("content.new")}</Link>
      </header>
      <div className="tabs" role="tablist" aria-label={t("content.filters")}>
        {(["all", "queue", "published"] as const).map((key) => (
          <button key={key} type="button" role="tab" className="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>
            {t(`content.filter.${key}`)}
          </button>
        ))}
      </div>
      {loading && <div className="spinner" role="status" aria-label={t("common.loading")} />}
      {!loading && items.length === 0 && <div className="glass empty">{t("content.empty")}</div>}
      {items.length > 0 && (
        <div className="glass table-wrap">
          <table className="table table--stack">
            <thead>
              <tr>
                <th>{t("content.fields.title")}</th>
                <th>{t("content.type")}</th>
                <th>{t("content.statusLabel")}</th>
                <th>{t("content.updated")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label={t("content.fields.title")}><Link to={`/manage/content/${item.id}`}>{(i18n.language === "ar" ? item.title_ar : item.title_en) || item.slug}</Link></td>
                  <td data-label={t("content.type")}>{item.is_medical ? t("content.medical") : t("content.general")}</td>
                  <td data-label={t("content.statusLabel")}><StatusBadges item={item} /></td>
                  <td data-label={t("content.updated")}>{fmt.dateTime(item.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface FormState {
  slug: string;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  references: string;
  is_medical: boolean;
}

const EMPTY: FormState = { slug: "", title_en: "", title_ar: "", body_en: "", body_ar: "", references: "", is_medical: false };
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function ContentEditorPage() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const { t } = useTranslation();
  usePageTitle(t("content.editor"));
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const errorText = useErrorText();
  const fmt = useFormatters();
  const item = useAsync(() => (isNew ? Promise.resolve(null) : contentApi.one(Number(id))), [id]);
  const [form, setForm] = useState<FormState | null>(null);
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);

  const isDoctor = user?.role === "doctor";
  const isAdmin = user?.role === "admin";
  const loaded: ManagedContent | null = item.data;
  const state: FormState | null =
    form ??
    (isNew
      ? { ...EMPTY, is_medical: isDoctor }
      : loaded && {
          slug: loaded.slug,
          title_en: loaded.title_en,
          title_ar: loaded.title_ar,
          body_en: loaded.body_en,
          body_ar: loaded.body_ar,
          references: loaded.references.join("\n"),
          is_medical: loaded.is_medical,
        });

  if (item.loading || !state) {
    return item.error ? (
      <div className="glass glass--pad notice"><h1>{t("errors.not_found")}</h1><Link className="btn" to="/manage/content">{t("results.back")}</Link></div>
    ) : (
      <div className="spinner" role="status" aria-label={t("common.loading")} />
    );
  }
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm({ ...state, [key]: value });
  const references = state.references.split("\n").map((line) => line.trim()).filter(Boolean);

  const run = async (action: () => Promise<unknown>, success: string, after?: () => void) => {
    try {
      await action();
      notify(success);
      after?.();
      item.reload();
      setForm(null);
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (isNew) {
      if (!SLUG_PATTERN.test(state.slug)) return setSlugError(t("content.slugError"));
      setSlugError(null);
      try {
        const created = await contentApi.create({ ...state, references, is_medical: isDoctor ? true : state.is_medical });
        notify(t("content.saved"));
        navigate(`/manage/content/${created.id}`, { replace: true });
      } catch (error) {
        notify(errorText(error), "bad");
      }
      return;
    }
    await run(() => contentApi.edit(Number(id), { title_en: state.title_en, title_ar: state.title_ar, body_en: state.body_en, body_ar: state.body_ar, references }), t("content.saved"));
  };

  const ownEdit = loaded !== null && loaded.last_edited_by === user?.id;
  const canPublish = loaded !== null && (!loaded.is_medical || loaded.review_status === "accurate");

  return (
    <div className="editor">
      <Link to="/manage/content" className="muted">{t("results.back")}</Link>
      <h1 className="reveal">{isNew ? t("content.new") : t("content.editor")}</h1>

      {loaded && (
        <section className="glass glass--pad editor__status reveal" style={{ ["--i" as string]: 1 }}>
          <StatusBadges item={loaded} />
          <p className="muted">{t("content.updatedAt", { date: fmt.dateTime(loaded.updated_at) })}</p>
          {loaded.is_medical && loaded.review_comment && (
            <p><strong>{t("content.reviewComment")}:</strong> {loaded.review_comment}</p>
          )}
          {isDoctor && loaded.is_medical && (
            <div className="stack">
              <h2>{t("content.reviewTitle")}</h2>
              {ownEdit && <p className="form-error">{t("content.ownEdit")}</p>}
              <div className="field">
                <label htmlFor="review-comment">{t("content.reviewComment")}</label>
                <textarea id="review-comment" className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} disabled={ownEdit} />
                <span className="field-hint">{t("content.reviewHint")}</span>
              </div>
              <div className="cluster">
                <button type="button" className="btn btn--primary" disabled={ownEdit} onClick={() => run(() => contentApi.review(loaded.id, true, comment), t("content.reviewed"))}>{t("content.accurate")}</button>
                <button type="button" className="btn" disabled={ownEdit || !comment.trim()} onClick={() => run(() => contentApi.review(loaded.id, false, comment), t("content.reviewed"))}>{t("content.needsChanges")}</button>
              </div>
            </div>
          )}
          {isAdmin && (
            <div className="cluster">
              {loaded.status === "draft" ? (
                <button type="button" className="btn btn--primary" disabled={!canPublish} onClick={() => run(() => contentApi.publish(loaded.id), t("content.published"))}>{t("content.publish")}</button>
              ) : (
                <button type="button" className="btn" onClick={() => run(() => contentApi.unpublish(loaded.id), t("content.unpublished"))}>{t("content.unpublish")}</button>
              )}
              <button type="button" className="btn btn--danger" onClick={() => setConfirmDelete(true)}>{t("common.delete")}</button>
              {!canPublish && <span className="field-hint">{t("content.needsApproval")}</span>}
            </div>
          )}
        </section>
      )}

      <form className="glass glass--pad stack reveal" style={{ ["--i" as string]: 2 }} onSubmit={save}>
        {isNew && (
          <>
            <TextField label={t("content.fields.slug")} value={state.slug} onChange={(v) => set("slug", v.toLowerCase())} error={slugError} hint={t("content.fields.slugHint")} dir="ltr" />
            {isAdmin && (
              <label className="check">
                <input type="checkbox" checked={state.is_medical} onChange={(e) => set("is_medical", e.target.checked)} />
                <span>{t("content.fields.medical")}</span>
              </label>
            )}
          </>
        )}
        <div className="editor__langs">
          <div className="stack">
            <h2>English</h2>
            <TextField label={t("content.fields.title")} value={state.title_en} onChange={(v) => set("title_en", v)} dir="ltr" maxLength={200} />
            <div className="field"><label htmlFor="body-en">{t("content.fields.body")}</label><textarea id="body-en" className="textarea" dir="ltr" value={state.body_en} onChange={(e) => set("body_en", e.target.value)} /></div>
          </div>
          <div className="stack">
            <h2>العربية</h2>
            <TextField label={t("content.fields.title")} value={state.title_ar} onChange={(v) => set("title_ar", v)} dir="rtl" maxLength={200} />
            <div className="field"><label htmlFor="body-ar">{t("content.fields.body")}</label><textarea id="body-ar" className="textarea" dir="rtl" value={state.body_ar} onChange={(e) => set("body_ar", e.target.value)} /></div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="refs">{t("content.fields.references")}</label>
          <textarea id="refs" className="textarea" dir="ltr" value={state.references} onChange={(e) => set("references", e.target.value)} />
          <span className="field-hint">{t("content.fields.referencesHint")}</span>
        </div>
        <p className="field-hint">{state.is_medical ? t("content.medicalNote") : t("content.generalNote")}</p>
        <button type="submit" className="btn btn--primary">{t("common.save")}</button>
      </form>

      {confirmDelete && loaded && (
        <ConfirmDialog
          title={t("content.deleteTitle")}
          text={t("content.deleteText", { name: loaded.slug })}
          confirmLabel={t("common.delete")}
          onClose={() => setConfirmDelete(false)}
          onConfirm={async () => {
            try {
              await contentApi.remove(loaded.id);
              navigate("/manage/content");
            } catch (error) {
              notify(errorText(error), "bad");
            }
          }}
        />
      )}
    </div>
  );
}
