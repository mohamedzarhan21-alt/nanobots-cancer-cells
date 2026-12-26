import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { adminApi } from "../api/endpoints";
import type { Lang, Role, User } from "../api/types";
import { useAuth } from "../app/AuthContext";
import { useAsync, useErrorText, usePageTitle, useSiteSettings } from "../app/hooks";
import { TextField } from "../components/Field";
import { Overlay } from "../components/Overlay";
import { useToast } from "../components/Toast";
import { useFormatters } from "../i18n";
import { ConfirmDialog } from "./ResultPages";

export function AccountsPage() {
  const { t } = useTranslation();
  usePageTitle(t("accounts.title"));
  const fmt = useFormatters();
  const { user: me } = useAuth();
  const { notify } = useToast();
  const errorText = useErrorText();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const users = useAsync(() => adminApi.users(search), [search]);
  const requests = useAsync(() => adminApi.requests("pending"), []);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [token, setToken] = useState<{ email: string; value: string } | null>(null);

  const act = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      notify(success);
      users.reload();
      requests.reload();
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  return (
    <div>
      <header className="reveal">
        <p className="eyebrow">{t("nav.admin")}</p>
        <h1>{t("accounts.title")}</h1>
      </header>

      <section className="glass glass--pad reveal" style={{ ["--i" as string]: 1 }} aria-labelledby="req-title">
        <h2 id="req-title">{t("accounts.requestsTitle")}</h2>
        <p className="muted">{t("accounts.requestsLead")}</p>
        {(requests.data ?? []).length === 0 && <p className="muted">{t("accounts.requestsEmpty")}</p>}
        <ul className="request-list">
          {(requests.data ?? []).map((request) => (
            <li key={request.id}>
              <div>
                <strong>{request.user_name}</strong> <span className="muted">{request.user_email}</span>
                {request.note && <p>{request.note}</p>}
                <small className="muted">{fmt.dateTime(request.created_at)}</small>
              </div>
              <div className="row-actions">
                <button className="btn btn--sm btn--primary" type="button" onClick={() => act(() => adminApi.decide(request.id, true), t("accounts.approved"))}>{t("accounts.approve")}</button>
                <button className="btn btn--sm" type="button" onClick={() => act(() => adminApi.decide(request.id, false), t("accounts.declined"))}>{t("accounts.decline")}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form className="search cluster" role="search" onSubmit={(event: FormEvent) => { event.preventDefault(); setSearch(query.trim()); }}>
        <label className="visually-hidden" htmlFor="account-search">{t("accounts.search")}</label>
        <input id="account-search" className="input" type="search" placeholder={t("accounts.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn" type="submit">{t("accounts.searchButton")}</button>
      </form>

      {users.loading && <div className="spinner" role="status" aria-label={t("common.loading")} />}
      <div className="glass table-wrap">
        <table className="table table--stack">
          <thead>
            <tr>
              <th>{t("auth.name")}</th>
              <th>{t("auth.email")}</th>
              <th>{t("accounts.role")}</th>
              <th>{t("accounts.status")}</th>
              <th>{t("accounts.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {(users.data ?? []).map((account) => (
              <tr key={account.id}>
                <td data-label={t("auth.name")}>{account.name}</td>
                <td data-label={t("auth.email")} dir="ltr">{account.email}</td>
                <td data-label={t("accounts.role")}>
                  <label className="visually-hidden" htmlFor={`role-${account.id}`}>{t("accounts.role")}</label>
                  <select id={`role-${account.id}`} className="select select--sm" value={account.role} onChange={(e) => act(() => adminApi.setRole(account.id, e.target.value as Role), t("accounts.roleChanged"))}>
                    {(["user", "doctor", "admin"] as const).map((role) => (
                      <option key={role} value={role}>{t(`roles.${role}`)}</option>
                    ))}
                  </select>
                </td>
                <td data-label={t("accounts.status")}><span className={account.status === "active" ? "badge badge--ok" : "badge badge--bad"}>{t(`accounts.state.${account.status}`)}</span></td>
                <td data-label={t("accounts.actions")}>
                  <div className="row-actions">
                    <button className="btn btn--sm" type="button" onClick={() => act(() => adminApi.setStatus(account.id, account.status === "active" ? "disabled" : "active"), t("accounts.statusChanged"))}>
                      {account.status === "active" ? t("accounts.disable") : t("accounts.enable")}
                    </button>
                    <button className="btn btn--sm" type="button" onClick={async () => {
                      try {
                        const result = await adminApi.resetAccess(account.id);
                        setToken({ email: account.email, value: result.reset_token });
                      } catch (error) {
                        notify(errorText(error), "bad");
                      }
                    }}>{t("accounts.reset")}</button>
                    {account.id !== me?.id && (
                      <button className="btn btn--sm btn--danger" type="button" onClick={() => setDeleting(account)}>{t("common.delete")}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {deleting && (
        <ConfirmDialog
          title={t("accounts.deleteTitle")}
          text={t("accounts.deleteText", { email: deleting.email })}
          confirmLabel={t("common.delete")}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await act(() => adminApi.remove(deleting.id), t("accounts.deleted"));
            setDeleting(null);
          }}
        />
      )}
      {token && (
        <Overlay title={t("accounts.resetTitle")} onClose={() => setToken(null)}>
          <p>{t("accounts.resetText", { email: token.email })}</p>
          <input className="input num" dir="ltr" readOnly value={token.value} onFocus={(e) => e.target.select()} aria-label={t("accounts.resetToken")} />
          <p className="field-hint">{t("accounts.resetHint")}</p>
          <button className="btn" type="button" onClick={() => setToken(null)}>{t("common.done")}</button>
        </Overlay>
      )}
    </div>
  );
}

export function LogsPage() {
  const { t } = useTranslation();
  usePageTitle(t("logs.title"));
  const fmt = useFormatters();
  const [tab, setTab] = useState<"audit" | "security">("audit");
  const [filter, setFilter] = useState("");
  const [applied, setApplied] = useState("");
  const audit = useAsync(() => (tab === "audit" ? adminApi.audit(applied) : Promise.resolve([])), [tab, applied]);
  const security = useAsync(() => (tab === "security" ? adminApi.security(applied) : Promise.resolve([])), [tab, applied]);

  return (
    <div>
      <header className="reveal">
        <p className="eyebrow">{t("nav.admin")}</p>
        <h1>{t("logs.title")}</h1>
      </header>
      <div className="tabs" role="tablist" aria-label={t("logs.title")}>
        {(["audit", "security"] as const).map((key) => (
          <button key={key} type="button" role="tab" className="tab" aria-selected={tab === key} onClick={() => { setTab(key); setFilter(""); setApplied(""); }}>{t(`logs.${key}`)}</button>
        ))}
      </div>
      <form className="search cluster" role="search" onSubmit={(event: FormEvent) => { event.preventDefault(); setApplied(filter.trim()); }}>
        <label className="visually-hidden" htmlFor="log-filter">{t("logs.filter")}</label>
        <input id="log-filter" className="input" dir="ltr" placeholder={tab === "audit" ? t("logs.filterAudit") : t("logs.filterSecurity")} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button className="btn" type="submit">{t("logs.apply")}</button>
      </form>
      <div className="glass table-wrap">
        {tab === "audit" ? (
          <table className="table">
            <thead><tr><th>{t("logs.when")}</th><th>{t("logs.actor")}</th><th>{t("logs.action")}</th><th>{t("logs.target")}</th><th>{t("logs.detail")}</th><th>{t("logs.result")}</th></tr></thead>
            <tbody>
              {(audit.data ?? []).map((row) => (
                <tr key={row.id}><td>{fmt.dateTime(row.created_at)}</td><td dir="ltr">{row.actor_email}</td><td dir="ltr">{row.action}</td><td dir="ltr">{row.target_type} {row.target_id}</td><td dir="ltr">{row.detail}</td><td><span className={row.result === "success" ? "badge badge--ok" : "badge badge--bad"}>{row.result}</span></td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="table">
            <thead><tr><th>{t("logs.when")}</th><th>{t("logs.event")}</th><th>{t("logs.email")}</th><th>{t("logs.ip")}</th><th>{t("logs.path")}</th><th>{t("logs.detail")}</th></tr></thead>
            <tbody>
              {(security.data ?? []).map((row) => (
                <tr key={row.id}><td>{fmt.dateTime(row.created_at)}</td><td dir="ltr">{row.event}</td><td dir="ltr">{row.email_attempted}</td><td dir="ltr">{row.ip}</td><td dir="ltr">{row.path}</td><td dir="ltr">{row.detail}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {((tab === "audit" ? audit.data : security.data) ?? []).length === 0 && <p className="empty">{t("logs.empty")}</p>}
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { t } = useTranslation();
  usePageTitle(t("settings.title"));
  const { notify } = useToast();
  const errorText = useErrorText();
  const current = useSiteSettings();
  const [name, setName] = useState<string | null>(null);
  const [language, setLanguage] = useState<Lang | null>(null);
  if (!current) return <div className="spinner" role="status" aria-label={t("common.loading")} />;
  const shownName = name ?? current.site_name;
  const shownLanguage = language ?? current.default_language;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminApi.saveSettings(shownName.trim(), shownLanguage);
      notify(t("settings.saved"));
    } catch (error) {
      notify(errorText(error), "bad");
    }
  };

  return (
    <div>
      <header className="reveal">
        <p className="eyebrow">{t("nav.admin")}</p>
        <h1>{t("settings.title")}</h1>
      </header>
      <form className="glass glass--pad reveal" style={{ ["--i" as string]: 1 }} onSubmit={save}>
        <TextField label={t("settings.siteName")} value={shownName} onChange={setName} maxLength={80} />
        <div className="field">
          <label htmlFor="default-lang">{t("settings.defaultLanguage")}</label>
          <select id="default-lang" className="select" value={shownLanguage} onChange={(e) => setLanguage(e.target.value as Lang)}>
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </div>
        <button className="btn btn--primary" type="submit" disabled={!shownName.trim()}>{t("common.save")}</button>
      </form>
      <section className="glass glass--pad reveal" style={{ ["--i" as string]: 2 }}>
        <h2>{t("settings.modelTitle")}</h2>
        <p className={current.model_connected ? "badge badge--ok" : "badge badge--warm"}>
          {current.model_connected ? t("model.connected") : t("model.notConnected")}
        </p>
        <p className="muted">{t("settings.modelText")}</p>
      </section>
    </div>
  );
}
