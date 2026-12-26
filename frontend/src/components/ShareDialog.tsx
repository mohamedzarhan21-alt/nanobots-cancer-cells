import { useState } from "react";
import { useTranslation } from "react-i18next";

import { runsApi } from "../api/endpoints";
import { useAsync, useErrorText } from "../app/hooks";
import { Overlay } from "./Overlay";
import { useToast } from "./Toast";

/** Pick verified Doctors to share a result with; unticking revokes access at once. */
export function ShareDialog({ runId, onClose }: { runId: number; onClose: () => void }) {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const { notify } = useToast();
  const doctors = useAsync(runsApi.doctors, []);
  const shares = useAsync(() => runsApi.shares(runId), [runId]);
  const [busy, setBusy] = useState<number | null>(null);
  const sharedIds = new Set((shares.data ?? []).map((share) => share.doctor_id));

  const toggle = async (doctorId: number) => {
    setBusy(doctorId);
    try {
      if (sharedIds.has(doctorId)) await runsApi.revoke(runId, doctorId);
      else await runsApi.share(runId, doctorId);
      shares.reload();
    } catch (error) {
      notify(errorText(error), "bad");
    } finally {
      setBusy(null);
    }
  };

  const list = doctors.data ?? [];
  return (
    <Overlay title={t("share.title")} onClose={onClose}>
      <p className="muted">{t("share.lead")}</p>
      {doctors.loading && <div className="spinner" role="status" aria-label={t("common.loading")} />}
      {!doctors.loading && list.length === 0 && <p className="empty">{t("share.none")}</p>}
      <ul className="check-list">
        {list.map((doctor) => (
          <li key={doctor.id}>
            <label>
              <input type="checkbox" checked={sharedIds.has(doctor.id)} disabled={busy === doctor.id} onChange={() => toggle(doctor.id)} />
              <span>{doctor.name}</span>
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={onClose}>{t("common.done")}</button>
    </Overlay>
  );
}
