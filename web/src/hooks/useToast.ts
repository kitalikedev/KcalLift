"use client";

import { useCallback, useSyncExternalStore } from "react";

export type ToastTone = "success" | "info" | "warning" | "danger";

export type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
};

type ShowToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
};

let toastsState: ToastItem[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ToastItem[] {
  return toastsState;
}

const SERVER_SNAPSHOT: ToastItem[] = [];
function getServerSnapshot(): ToastItem[] {
  return SERVER_SNAPSHOT;
}

export function dismissToast(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  const next = toastsState.filter((item) => item.id !== id);
  if (next.length !== toastsState.length) {
    toastsState = next;
    emit();
  }
}

export function showToast({
  title,
  description,
  tone = "success",
  durationMs = 3400,
}: ShowToastInput): string {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const item: ToastItem = {
    id,
    title,
    description,
    tone,
  };
  toastsState = [...toastsState.slice(-2), item];
  emit();

  if (typeof window !== "undefined" && durationMs > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, durationMs);
    timers.set(id, timer);
  }

  return id;
}

export function useToast() {
  const toasts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const pushToast = useCallback((input: ShowToastInput) => {
    return showToast(input);
  }, []);

  const removeToast = useCallback((id: string) => {
    dismissToast(id);
  }, []);

  return {
    toasts,
    showToast: pushToast,
    dismissToast: removeToast,
  };
}
