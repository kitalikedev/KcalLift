"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getThemeMode,
  setThemeMode,
  subscribeThemeMode,
  type ThemeMode,
} from "@/lib/theme";

function getServerSnapshot(): ThemeMode {
  return "dark";
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeThemeMode,
    getThemeMode,
    getServerSnapshot,
  );

  const toggleTheme = useCallback(() => {
    setThemeMode(getThemeMode() === "dark" ? "light" : "dark");
  }, []);

  return {
    theme,
    isDark: theme === "dark",
    setTheme: setThemeMode,
    toggleTheme,
  };
}
