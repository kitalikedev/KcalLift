export type ThemeMode = "dark" | "light";

const THEME_STORAGE_KEY = "kcallift_theme";
const THEME_CHANGE_EVENT = "kcallift-theme-change";

export function getThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") {
    return attr;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
  return "dark";
}

export function setThemeMode(mode: ThemeMode): void {
  if (typeof window === "undefined") {
    return;
  }
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function subscribeThemeMode(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      const next = event.newValue === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}
