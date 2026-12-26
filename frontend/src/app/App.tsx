import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Route, Routes } from "react-router-dom";

import { Layout } from "../components/Layout";
import { AccountsPage, AdminSettingsPage, LogsPage } from "../pages/AdminPages";
import { ContentEditorPage, ContentManagePage } from "../pages/ContentPages";
import { HomePage } from "../pages/HomePage";
import { LoginPage, RegisterPage } from "../pages/AuthPages";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ProfilePage } from "../pages/ProfilePage";
import { MyResultsPage, ResultPage } from "../pages/ResultPages";
import { StaffResultsPage } from "../pages/StaffResultsPage";
import { RequireRole } from "./RequireRole";

const SimulationPage = lazy(() => import("../pages/SimulationPage"));

export function App() {
  const { t } = useTranslation();
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route
          path="simulation"
          element={
            <RequireRole>
              <Suspense fallback={<div className="spinner" role="status" aria-label={t("common.loading")} />}>
                <SimulationPage />
              </Suspense>
            </RequireRole>
          }
        />
        <Route path="results" element={<RequireRole><MyResultsPage /></RequireRole>} />
        <Route path="results/:id" element={<RequireRole><ResultPage /></RequireRole>} />
        <Route path="profile" element={<RequireRole><ProfilePage /></RequireRole>} />
        <Route path="staff/results" element={<RequireRole roles={["doctor", "admin"]}><StaffResultsPage /></RequireRole>} />
        <Route path="manage/content" element={<RequireRole roles={["doctor", "admin"]}><ContentManagePage /></RequireRole>} />
        <Route path="manage/content/:id" element={<RequireRole roles={["doctor", "admin"]}><ContentEditorPage /></RequireRole>} />
        <Route path="admin/accounts" element={<RequireRole roles={["admin"]}><AccountsPage /></RequireRole>} />
        <Route path="admin/logs" element={<RequireRole roles={["admin"]}><LogsPage /></RequireRole>} />
        <Route path="admin/settings" element={<RequireRole roles={["admin"]}><AdminSettingsPage /></RequireRole>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
