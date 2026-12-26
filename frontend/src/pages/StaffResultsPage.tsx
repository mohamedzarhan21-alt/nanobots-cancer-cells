import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { runsApi } from "../api/endpoints";
import { useAsync, usePageTitle } from "../app/hooks";
import { gradeLevel, stageLevel } from "../imaging/severityLevel";
import { useFormatters } from "../i18n";

function Chip({ text, level }: { text: string; level: number | null }) {
  return (
    <span className="chip" style={level ? { borderColor: `var(--lv${level})`, color: `var(--lv${level})` } : undefined}>
      {text}
    </span>
  );
}

/** Every user's saved results, with the owner's account name, for Doctors and Admins. */
export function StaffResultsPage() {
  const { t } = useTranslation();
  usePageTitle(t("staff.title"));
  const fmt = useFormatters();
  const { data, loading } = useAsync(runsApi.staffList, []);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (row) => row.kind === "imaging" && (!needle || `${row.owner_name} ${row.owner_email} ${row.name}`.toLowerCase().includes(needle)),
  );

  return (
    <div>
      <header className="reveal">
        <p className="eyebrow">{t("staff.eyebrow")}</p>
        <h1>{t("staff.title")}</h1>
        <p className="muted">{t("staff.lead")}</p>
      </header>
      <div className="search cluster" role="search">
        <label className="visually-hidden" htmlFor="staff-search">{t("staff.search")}</label>
        <input id="staff-search" className="input" type="search" placeholder={t("staff.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {loading && <div className="spinner" role="status" aria-label={t("common.loading")} />}
      {!loading && rows.length === 0 && <div className="glass empty">{t("staff.empty")}</div>}
      {rows.length > 0 && (
        <div className="glass table-wrap">
          <table className="table table--stack">
            <thead>
              <tr>
                <th>{t("staff.user")}</th>
                <th>{t("results.name")}</th>
                <th>{t("imaging.type")}</th>
                <th>{t("imaging.grade")}</th>
                <th>{t("imaging.stage")}</th>
                <th>{t("staff.date")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.run_id}>
                  <td data-label={t("staff.user")}>
                    <strong>{row.owner_name}</strong>
                    <br />
                    <small className="muted" dir="ltr">{row.owner_email}</small>
                  </td>
                  <td data-label={t("results.name")}><Link to={`/results/${row.run_id}`}>{row.name}</Link></td>
                  <td data-label={t("imaging.type")}>{row.cancer_type ? t(`imaging.types.${row.cancer_type}`, { defaultValue: row.cancer_type }) : t("imaging.notStated")}</td>
                  <td data-label={t("imaging.grade")}>{row.grade ? <Chip text={t("imaging.gradeValue", { value: row.grade })} level={gradeLevel(row.grade)} /> : "-"}</td>
                  <td data-label={t("imaging.stage")}>{row.stage ? <Chip text={t("imaging.stageValue", { value: row.stage })} level={stageLevel(row.stage)} /> : "-"}</td>
                  <td data-label={t("staff.date")}>{fmt.dateTime(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

