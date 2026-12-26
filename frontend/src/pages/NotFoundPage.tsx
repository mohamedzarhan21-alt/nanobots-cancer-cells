import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="glass glass--pad notice">
      <h1>{t("errors.not_found")}</h1>
      <p className="muted">{t("errors.notFoundHint")}</p>
      <Link to="/" className="btn btn--primary">{t("nav.home")}</Link>
    </section>
  );
}
