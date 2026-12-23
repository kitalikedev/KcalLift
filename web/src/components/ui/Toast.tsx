"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { dismissToast, useToast, type ToastTone } from "@/hooks/useToast";
import { cn } from "@/lib/cn";

const TONE_STYLES: Record<
  ToastTone,
  {
    accentBorder: string;
    iconColor: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    accentBorder: "border-status-success/45",
    iconColor: "text-status-success",
    Icon: CheckCircle2,
  },
  info: {
    accentBorder: "border-accent/45",
    iconColor: "text-accent",
    Icon: Info,
  },
  warning: {
    accentBorder: "border-status-warning/50",
    iconColor: "text-status-warning",
    Icon: AlertTriangle,
  },
  danger: {
    accentBorder: "border-status-danger/50",
    iconColor: "text-status-danger",
    Icon: XCircle,
  },
};

export function ToastViewport() {
  const { toasts } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-full md:max-w-sm"
    >
      {toasts.map((toast) => {
        const { accentBorder, iconColor, Icon } = TONE_STYLES[toast.tone];
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "glass-surface animate-toast-in pointer-events-auto flex w-full items-start gap-3 rounded-2xl px-4 py-3 text-sm text-text-primary",
              accentBorder,
            )}
          >
            <Icon
              className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)}
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-semibold text-text-primary">
                {toast.title}
              </p>
              {toast.description ? (
                <p className="text-xs leading-relaxed text-text-secondary">
                  {toast.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
