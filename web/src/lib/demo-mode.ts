const DEMO_MODE_STORAGE_KEY = "kcallift_demo_mode";
const listeners = new Set<() => void>();

function notifyDemoModeListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function isDemoModeEnabled(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(DEMO_MODE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setDemoModeEnabled(enabled: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(DEMO_MODE_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
  notifyDemoModeListeners();
}

export function subscribeDemoMode(callback: () => void): () => void {
  listeners.add(callback);

  const onStorage = (event: StorageEvent) => {
    if (event.key === DEMO_MODE_STORAGE_KEY) {
      callback();
    }
  };

  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}
