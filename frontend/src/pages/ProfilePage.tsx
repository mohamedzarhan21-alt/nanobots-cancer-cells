import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { profileApi } from "../api/endpoints";
import type { Lang } from "../api/types";
import { useAuth } from "../app/AuthContext";
import { useAsync, useErrorText, usePageTitle } from "../app/hooks";
import { TextField } from "../components/Field";
import { Overlay } from "../components/Overlay";
import { useToast } from "../components/Toast";
import { useFormatters, setLanguage } from "../i18n";

const MIN_PASSWORD = 10;

export function ProfilePage() {
  const { t } = useTranslation();
  usePageTitle(t("profile.title"));
  const fmt = useFormatters();
  const { user, refresh, logout, doctorRequest } = useAuth();
  const { notify } = useToast();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const requests = useAsync(profileApi.myRequests, []);
  const [name, setName] = useState(user?.name ?? "");
  const [language, setLang] = useState<Lang>(user?.language ?? "en");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  if (!user) return null;

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await profileApi.update({ name: name.trim(), language });
      setLanguage(language);
      await refresh();
      notify(t("profile.saved"));
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    if (next.length < MIN_PASSWORD) return setPasswordError(t("auth.errors.password", { count: MIN_PASSWORD }));
    try {
      await profileApi.changePassword(current, next);
      setCurrent("");
      setNext("");
      notify(t("profile.passwordChanged"));
    } catch (error) {
      setPasswordError(errorText(error));
    }
  };

  const requestDoctor = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await profileApi.requestDoctor(note.trim());
      setNote("");
      await refresh();
      requests.reload();
      notify(t("profile.requestSent"));
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  const deleteAccount = async (event: FormEvent) => {
    event.preventDefault();
    setDeleteError(null);
    try {
      await profileApi.deleteAccount(deletePassword);
      await logout().catch(() => undefined);
      navigate("/");
    } catch (error) {
      setDeleteError(errorText(error));
    }
  };

  const latest = requests.data?.[0];

  return (
    <div className="profile">
      <header className="reveal">
        <p className="eyebrow">{t(`roles.${user.role}`)}</p>
        <h1>{t("profile.title")}</h1>
        <p className="muted">{user.email} · {t("profile.since", { date: fmt.date(user.created_at) })}</p>
      </header>

      <div className="profile__grid">
        <form className="glass glass--pad reveal" style={{ ["--i" as string]: 1 }} onSubmit={saveProfile}>
          <h2>{t("profile.details")}</h2>
          <TextField label={t("auth.name")} value={name} onChange={setName} />
          <div className="field">
            <label htmlFor="profile-lang">{t("profile.language")}</label>
            <select id="profile-lang" className="select" value={language} onChange={(e) => setLang(e.target.value as Lang)}>
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
          </div>
          <button className="btn btn--primary" type="submit" disabled={!name.trim()}>{t("common.save")}</button>
        </form>

        <form className="glass glass--pad reveal" style={{ ["--i" as string]: 2 }} onSubmit={changePassword}>
          <h2>{t("profile.password")}</h2>
          {passwordError && <div className="form-error" role="alert">{passwordError}</div>}
          <TextField label={t("profile.currentPassword")} type="password" autoComplete="current-password" value={current} onChange={setCurrent} />
          <TextField label={t("profile.newPassword")} type="password" autoComplete="new-password" value={next} onChange={setNext} hint={t("auth.passwordHint", { count: MIN_PASSWORD })} />
          <button className="btn btn--primary" type="submit" disabled={!current || !next}>{t("profile.changePassword")}</button>
        </form>

        {user.role === "user" && (
          <section className="glass glass--pad reveal" style={{ ["--i" as string]: 3 }}>
            <h2>{t("profile.doctorTitle")}</h2>
            <p className="muted">{t("profile.doctorLead")}</p>
            {doctorRequest === "pending" && <p className="badge badge--warm">{t("profile.doctorPending")}</p>}
            {doctorRequest === "declined" && <p className="badge badge--bad">{t("profile.doctorDeclined")}</p>}
            {doctorRequest !== "pending" && (
              <form onSubmit={requestDoctor} className="stack">
                <div className="field">
                  <label htmlFor="doctor-note">{t("profile.doctorNote")}</label>
                  <textarea id="doctor-note" className="textarea" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
                  <span className="field-hint">{t("profile.doctorNoteHint")}</span>
                </div>
                <button className="btn" type="submit">{t("profile.doctorRequest")}</button>
              </form>
            )}
            {latest && <p className="field-hint">{t("profile.lastRequest", { date: fmt.date(latest.created_at) })}</p>}
          </section>
        )}

        <section className="glass glass--pad reveal" style={{ ["--i" as string]: 4 }}>
          <h2>{t("profile.dangerTitle")}</h2>
          <p className="muted">{t("profile.dangerText")}</p>
          <button className="btn btn--danger" type="button" onClick={() => setDeleting(true)}>{t("profile.deleteAccount")}</button>
        </section>
      </div>

      {deleting && (
        <Overlay title={t("profile.deleteAccount")} onClose={() => setDeleting(false)}>
          <form onSubmit={deleteAccount}>
            <p>{t("profile.deleteConfirm")}</p>
            {deleteError && <div className="form-error" role="alert">{deleteError}</div>}
            <TextField label={t("auth.password")} type="password" autoComplete="current-password" value={deletePassword} onChange={setDeletePassword} />
            <div className="cluster">
              <button className="btn btn--danger" type="submit" disabled={!deletePassword}>{t("profile.deleteAccount")}</button>
              <button className="btn btn--ghost" type="button" onClick={() => setDeleting(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        </Overlay>
      )}
    </div>
  );
}
