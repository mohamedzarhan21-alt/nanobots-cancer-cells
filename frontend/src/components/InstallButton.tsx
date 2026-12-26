import { Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useInstall } from "../app/useInstall";
import { Overlay } from "./Overlay";

type Platform = "ios" | "android" | "desktop";

function detectPlatform(): Platform {
  const agent = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(agent) || iPadOs) return "ios";
  if (/Android/i.test(agent)) return "android";
  return "desktop";
}

const STEPS = ["1", "2", "3"] as const;

/**
 * "Install app" button. It uses the browser's own install prompt when there is one, and otherwise
 * shows short steps for the device (for example iPhone, which has no install prompt).
 */
export function InstallButton({ className = "btn btn--sm" }: { className?: string }) {
  const { t } = useTranslation();
  const { installed, canPrompt, install } = useInstall();
  const [guide, setGuide] = useState(false);
  if (installed) return null;
  const platform = detectPlatform();

  return (
    <>
      <button type="button" className={className} onClick={() => (canPrompt ? void install() : setGuide(true))} title={t("nav.installHint")}>
        <Download size={16} aria-hidden="true" /> {t("nav.install")}
      </button>
      {guide && (
        <Overlay title={t("install.title")} onClose={() => setGuide(false)}>
          <p className="muted">{t("install.lead")}</p>
          <h3>{t(`install.${platform}.title`)}</h3>
          <ol className="install-steps">
            {STEPS.map((step) => (
              <li key={step}>{t(`install.${platform}.${step}`)}</li>
            ))}
          </ol>
          <button type="button" className="btn btn--primary" onClick={() => setGuide(false)}>{t("install.done")}</button>
        </Overlay>
      )}
    </>
  );
}
