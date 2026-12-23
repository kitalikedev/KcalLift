import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "protein"
  | "carbs"
  | "fat"
  | "success"
  | "warning"
  | "danger";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-border-subtle bg-bg-elevated text-text-secondary",
  accent: "border-accent/40 bg-accent/12 text-accent-text",
  protein: "border-macro-protein/40 bg-bg-elevated text-macro-protein",
  carbs: "border-macro-carbs/40 bg-bg-elevated text-macro-carbs",
  fat: "border-macro-fat/40 bg-bg-elevated text-macro-fat",
  success: "border-status-success/40 bg-bg-elevated text-status-success",
  warning: "border-status-warning/50 bg-bg-elevated text-status-warning",
  danger: "border-status-danger/50 bg-bg-elevated text-status-danger",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  mono?: boolean;
};

export function Badge({
  tone = "neutral",
  mono = false,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium",
        mono && "font-mono tabular-nums",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  );
}
