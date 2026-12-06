"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { KEYS, readStorage, writeStorage } from "@/lib/storage";

export type ThemePref = "system" | "light" | "dark";
export type Theme = "light" | "dark";

interface ThemeValue {
  pref: ThemePref;
  theme: Theme;
  setPref: (p: ThemePref) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);
const isPref = (v: unknown): v is ThemePref => v === "system" || v === "light" || v === "dark";

/**
 * Inline script for <head>: applies the saved theme before first paint so
 * there's no flash of the wrong colours.
 */
export const THEME_SCRIPT = `(function(){try{var r=localStorage.getItem("echoes:v1:theme");var p=r?JSON.parse(r).data:"system";var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

function systemTheme(): Theme {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [system, setSystem] = useState<Theme>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- hydrate from storage/media query */
    setPrefState(readStorage(KEYS.theme, isPref, "system"));
    setSystem(systemTheme());
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystem(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme: Theme = pref === "system" ? system : pref;

  useEffect(() => {
    if (!ready) return; // the head script already applied the right theme
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#141917" : "#f6f2ea");
  }, [theme, ready]);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    writeStorage(KEYS.theme, p);
  }, []);

  const toggle = useCallback(() => setPref(theme === "dark" ? "light" : "dark"), [theme, setPref]);

  const value = useMemo(() => ({ pref, theme, setPref, toggle }), [pref, theme, setPref, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
