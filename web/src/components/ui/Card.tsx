import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type CardVariant = "default" | "glass" | "accent" | "obsidian" | "warning";

const CARD_VARIANT_CLASSES: Record<CardVariant, string> = {
  default: "glass-surface",
  glass: "glass-surface",
  accent: "glass-card-accent",
  obsidian: "glass-obsidian",
  warning: "glass-surface border-status-warning/60",
};

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  padded?: boolean;
};

export function Card({
  variant = "default",
  padded = true,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[24px]",
        CARD_VARIANT_CLASSES[variant],
        padded && "p-5 sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-start justify-between gap-3", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "text-base font-semibold tracking-tight text-text-primary",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm leading-relaxed text-text-secondary", className)}
      {...props}
    />
  );
}
