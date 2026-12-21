"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  isDemoModeEnabled,
  setDemoModeEnabled,
  subscribeDemoMode,
} from "@/lib/demo-mode";

function getServerSnapshot(): boolean {
  return false;
}

export function useDemoMode() {
  const demoMode = useSyncExternalStore(
    subscribeDemoMode,
    isDemoModeEnabled,
    getServerSnapshot,
  );

  const toggleDemoMode = useCallback(() => {
    setDemoModeEnabled(!isDemoModeEnabled());
  }, []);

  return {
    demoMode,
    toggleDemoMode,
  };
}
