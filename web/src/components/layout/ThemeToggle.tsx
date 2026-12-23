"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/cn";

type ThemeToggleProps = {
  iconOnly?: boolean;
  className?: string;
};

export function ThemeToggle({ iconOnly = false, className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
      className={cn(
        "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated text-xs font-medium text-text-secondary transition-all duration-150 hover:border-border-strong hover:text-text-primary active:scale-[0.97]",
        iconOnly ? "h-11 w-11 px-0" : "px-3",
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
      )}
      {iconOnly ? null : <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
