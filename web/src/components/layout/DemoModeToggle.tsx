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
        "glass-pill inline-flex min-h-11 cursor-pointer items-center justify-between gap-2.5 rounded-full px-3.5 text-xs font-semibold transition-colors",
        demoMode
          ? "border-accent/40 text-text-primary"
          : "text-text-secondary hover:border-border-strong hover:text-text-primary",
        !compact && "w-full",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        {demoMode ? (
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-accent-text"
          />
        ) : null}
        {compact ? "Demo" : "Demo Mode"}
      </span>
      <span
        className={cn(
          "rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
          demoMode
            ? "bg-accent/20 text-accent-text"
            : "bg-bg-elevated text-text-muted",
        )}
      >
        {demoMode ? "ON" : "OFF"}
      </span>
    </button>
  );
}
