import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

import type { Role } from "../api/types";
import { useAuth } from "./AuthContext";

interface Props {
  roles?: Role[];
  children: ReactNode;
}

/**
 * Keeps people out of screens that are not theirs. This is only a convenience: the server
 * enforces every permission again on every request.
 */
export function RequireRole({ roles, children }: Props) {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (loading) return <div className="spinner" role="status" aria-label={t("common.loading")} />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <section className="glass glass--pad notice">
        <h1>{t("errors.forbidden")}</h1>
        <p className="muted">{t("errors.forbiddenHint")}</p>
      </section>
    );
  }
  return <>{children}</>;
}
