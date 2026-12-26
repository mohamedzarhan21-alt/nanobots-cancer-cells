import { motion } from "motion/react";
import { ChevronDown, Languages, LogOut, Menu as MenuIcon, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { ChatWidget } from "./ChatWidget";
import { CursorFollower } from "./CursorFollower";
import { InstallButton } from "./InstallButton";
import { Watermark } from "./Watermark";

import { useAuth } from "../app/AuthContext";
import { useSiteSettings } from "../app/hooks";
import { useTheme } from "../app/ThemeContext";
import { setLanguage } from "../i18n";
import { profileApi } from "../api/endpoints";

function Brand({ name }: { name: string }) {
  return (
    <Link to="/" className="brand" aria-label={name}>
      <img className="brand__icon" src="/icons/icon-64.png" width="36" height="36" alt="" />
      <span className="brand__text">{name}</span>
    </Link>
  );
}

function Popover({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="popover" ref={ref}>
      <button type="button" className="nav-link nav-link--button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((v) => !v)}>
        {label}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="popover__panel glass glass--strong" role="menu">
          {children}
        </div>
      )}
    </div>
  );
}

export function Layout() {
  const { t, i18n } = useTranslation();
  const { user, hasRole, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const settings = useSiteSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const lang = i18n.language === "ar" ? "ar" : "en";
  const siteName = settings?.site_name ?? t("brand");

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const switchLanguage = () => {
    const next = lang === "ar" ? "en" : "ar";
    setLanguage(next);
    if (user) void profileApi.update({ language: next }).catch(() => undefined);
  };

  const signOut = async () => {
    await logout();
    navigate("/");
  };

  const links = (
    <>
      <NavLink className="nav-link" to="/" end>{t("nav.home")}</NavLink>
      <NavLink className="nav-link" to="/simulation">{t("nav.simulation")}</NavLink>
      {user && <NavLink className="nav-link" to="/results">{t("nav.results")}</NavLink>}
      {hasRole("doctor") && (
        <Popover label={t("nav.doctor")}>
          <NavLink className="menu-item" to="/staff/results" role="menuitem">{t("nav.userResults")}</NavLink>
          <NavLink className="menu-item" to="/manage/content" role="menuitem">{t("nav.review")}</NavLink>
        </Popover>
      )}
      {hasRole("admin") && (
        <Popover label={t("nav.admin")}>
          <NavLink className="menu-item" to="/staff/results" role="menuitem">{t("nav.userResults")}</NavLink>
          <NavLink className="menu-item" to="/manage/content" role="menuitem">{t("nav.content")}</NavLink>
          <NavLink className="menu-item" to="/admin/accounts" role="menuitem">{t("nav.accounts")}</NavLink>
          <NavLink className="menu-item" to="/admin/logs" role="menuitem">{t("nav.logs")}</NavLink>
          <NavLink className="menu-item" to="/admin/settings" role="menuitem">{t("nav.settings")}</NavLink>
        </Popover>
      )}
    </>
  );

  const tools = (
    <>
      <InstallButton className="btn btn--sm install-btn" />
      <button type="button" className="btn btn--ghost btn--sm" onClick={switchLanguage} lang={lang === "ar" ? "en" : "ar"} aria-label={t("nav.switchLanguage")}>
        <Languages size={18} aria-hidden="true" />
        {lang === "ar" ? "English" : "العربية"}
      </button>
      <button type="button" className="btn btn--ghost btn--sm btn--icon" onClick={toggle} aria-label={theme === "dark" ? t("nav.lightMode") : t("nav.darkMode")}>
        {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>
      {user ? (
        <Popover label={user.name}>
          <NavLink className="menu-item" to="/profile" role="menuitem">{t("nav.profile")}</NavLink>
          <button type="button" className="menu-item" role="menuitem" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> {t("nav.logout")}
          </button>
        </Popover>
      ) : (
        <>
          <Link className="btn btn--ghost btn--sm" to="/login">{t("nav.login")}</Link>
          <Link className="btn btn--primary btn--sm" to="/register">{t("nav.register")}</Link>
        </>
      )}
    </>
  );

  return (
    <>
      <a className="skip-link" href="#main">{t("nav.skip")}</a>
      <header className="topbar glass">
        <Brand name={siteName} />
        <nav className="topbar__links" aria-label={t("nav.main")}>{links}</nav>
        <div className="topbar__tools">{tools}</div>
        <button type="button" className="btn btn--ghost btn--icon topbar__burger" onClick={() => setMobileOpen((v) => !v)} aria-expanded={mobileOpen} aria-label={t("nav.menu")}>
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <MenuIcon size={22} aria-hidden="true" />}
        </button>
        {mobileOpen && (
          <div className="topbar__mobile">
            <nav aria-label={t("nav.main")} className="topbar__mobile-links">{links}</nav>
            <div className="topbar__mobile-tools">{tools}</div>
          </div>
        )}
      </header>
      <motion.main
          id="main"
          key={location.pathname}
          className="page"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <Outlet />
      </motion.main>
      <Watermark />
      <CursorFollower />
      <ChatWidget />
      <footer className="footer">
        <p>{t("footer.note")}</p>
      </footer>
    </>
  );
}
