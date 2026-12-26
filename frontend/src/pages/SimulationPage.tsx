import { useTranslation } from "react-i18next";

import { usePageTitle } from "../app/hooks";
import { ScanPanel } from "../imaging/ScanPanel";

/** The simulation page: a lung CT scan analysis. */
export default function SimulationPage() {
  const { t } = useTranslation();
  usePageTitle(t("imaging.title"));
  return (
    <div className="sim">
      <header className="sim__head reveal">
        <div>
          <p className="eyebrow">{t("imaging.eyebrow")}</p>
          <h1>{t("imaging.title")}</h1>
        </div>
      </header>
      <ScanPanel />
    </div>
  );
}
