"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type ColorMode = "dark" | "light";
type ThemeContextValue = { colorMode: ColorMode; toggleColorMode: () => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorMode] = useState<ColorMode>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("jesuschrist-color-mode");
    const initialMode = saved === "light" || saved === "dark" ? saved : "dark";
    setColorMode(initialMode);
    document.documentElement.dataset.theme = initialMode;
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = colorMode;
    window.localStorage.setItem("jesuschrist-color-mode", colorMode);
  }, [colorMode]);

  const value = useMemo(() => ({ colorMode, toggleColorMode: () => setColorMode((current) => current === "dark" ? "light" : "dark") }), [colorMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
