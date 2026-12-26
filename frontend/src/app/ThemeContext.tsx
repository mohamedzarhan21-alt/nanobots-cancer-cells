import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { type Palette, readPalette } from "../visual/cellVisual";

export type ThemeName = "light" | "dark";
const STORAGE_KEY = "nb.theme";

interface ThemeValue {
  theme: ThemeName;
  toggle: () => void;
  palette: Palette;
}

const ThemeContext = createContext<ThemeValue | null>(null);

function systemTheme(): ThemeName {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function savedTheme(): ThemeName | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [explicit, setExplicit] = useState<ThemeName | null>(savedTheme);
  const [system, setSystem] = useState<ThemeName>(systemTheme);
  const [applied, setApplied] = useState(0);
  const theme = explicit ?? system;

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const listener = () => setSystem(query.matches ? "light" : "dark");
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    setApplied((count) => count + 1);
  }, [theme]);

  const value = useMemo<ThemeValue>(
    () => ({
      theme,
      toggle: () => {
        const next: ThemeName = theme === "dark" ? "light" : "dark";
        setExplicit(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          /* ignore blocked storage */
        }
      },
      // Re-read the CSS variables after the theme attribute has been applied.
      palette: readPalette(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, applied],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
