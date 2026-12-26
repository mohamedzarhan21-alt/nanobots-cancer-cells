import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { ApiError } from "../api/client";
import { useAuth } from "../app/AuthContext";
import { useErrorText, usePageTitle } from "../app/hooks";
import { TextField } from "../components/Field";
import type { Lang } from "../api/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 10;

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/simulation";
}

export function LoginPage() {
  const { t } = useTranslation();
  usePageTitle(t("auth.loginTitle"));
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const errorText = useErrorText();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);
    if (!EMAIL_PATTERN.test(email)) return setEmailError(t("auth.errors.email"));
    setEmailError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate(safeNext(params.get("next")), { replace: true });
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth">
      <div className="auth__aside reveal">
        <p className="eyebrow">{t("auth.eyebrow")}</p>
        <h1>{t("auth.loginHeading")}</h1>
        <p className="muted">{t("auth.loginLead")}</p>
      </div>
      <form className="glass glass--pad auth__form reveal" style={{ ["--i" as string]: 1 }} onSubmit={submit} noValidate>
        {failure && <div className="form-error" role="alert">{failure}</div>}
        <TextField label={t("auth.email")} type="email" autoComplete="email" value={email} onChange={setEmail} error={emailError} />
        <TextField label={t("auth.password")} type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        <button className="btn btn--primary btn--lg" type="submit" disabled={busy || !password}>{t("auth.login")}</button>
        <p className="muted auth__switch">
          {t("auth.noAccount")} <Link to="/register">{t("auth.register")}</Link>
        </p>
      </form>
    </section>
  );
}

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t("auth.registerTitle"));
  const { register } = useAuth();
  const navigate = useNavigate();
  const errorText = useErrorText();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("auth.errors.name");
    if (!EMAIL_PATTERN.test(email)) next.email = t("auth.errors.email");
    if (password.length < MIN_PASSWORD) next.password = t("auth.errors.password", { count: MIN_PASSWORD });
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    try {
      const language: Lang = i18n.language === "ar" ? "ar" : "en";
      await register(email, name, password, language);
      navigate("/simulation", { replace: true });
    } catch (error) {
      setFailure(error instanceof ApiError && error.code === "validation_error" ? t("auth.errors.invalid") : errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth">
      <div className="auth__aside reveal">
        <p className="eyebrow">{t("auth.eyebrow")}</p>
        <h1>{t("auth.registerHeading")}</h1>
        <p className="muted">{t("auth.registerLead")}</p>
      </div>
      <form className="glass glass--pad auth__form reveal" style={{ ["--i" as string]: 1 }} onSubmit={submit} noValidate>
        {failure && <div className="form-error" role="alert">{failure}</div>}
        <TextField label={t("auth.name")} autoComplete="name" value={name} onChange={setName} error={errors.name} />
        <TextField label={t("auth.email")} type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} />
        <TextField label={t("auth.password")} type="password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} hint={t("auth.passwordHint", { count: MIN_PASSWORD })} />
        <button className="btn btn--primary btn--lg" type="submit" disabled={busy}>{t("auth.register")}</button>
        <p className="muted auth__switch">
          {t("auth.haveAccount")} <Link to="/login">{t("auth.login")}</Link>
        </p>
      </form>
    </section>
  );
}
