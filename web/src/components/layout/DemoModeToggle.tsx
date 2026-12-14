"use client";

import { useDemoMode } from "@/hooks/useDemoMode";
import { cn } from "@/lib/cn";

type DemoModeToggleProps = {
  compact?: boolean;
  className?: string;
};

export function DemoModeToggle({
  compact = false,
  className,
}: DemoModeToggleProps) {
  const { demoMode, toggleDemoMode } = useDemoMode();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={demoMode}
      aria-label="Toggle Demo Mode"
      onClick={toggleDemoMode}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 text-xs font-medium transition-colors",
        demoMode
          ? "border-status-warning/60 bg-bg-elevated text-text-primary"
          : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong hover:text-text-primary",
        !compact && "w-full",
        className,
      )}
    >
      <span>{compact ? "Demo" : "Demo Mode"}</span>
      <span
        className={cn(
          "rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
          demoMode
            ? "bg-status-warning/15 text-status-warning"
            : "bg-bg-surface text-text-muted",
        )}
      >
        {demoMode ? "ON" : "OFF"}
      </span>
    </button>
  );
}
