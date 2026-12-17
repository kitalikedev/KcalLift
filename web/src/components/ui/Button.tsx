import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "glass"
  | "ghost"
  | "danger";
export type ButtonSize = "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-fg font-semibold hover:bg-accent-hover disabled:opacity-50",
  secondary:
    "border border-border-subtle bg-bg-elevated text-text-primary font-medium hover:border-border-strong disabled:opacity-50",
  glass:
    "glass-pill text-text-primary font-medium hover:border-white/25 hover:bg-bg-elevated/80 disabled:opacity-50",
  ghost:
    "bg-transparent text-text-secondary font-medium hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50",
  danger:
    "border border-status-danger/40 bg-bg-elevated text-status-danger font-medium hover:border-status-danger disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-11 min-w-11 px-4 text-sm",
  lg: "min-h-12 min-w-11 px-5 text-sm",
};

export function getButtonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:active:scale-100",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && "w-full",
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      fullWidth = false,
      isLoading = false,
      disabled,
      className,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={getButtonClassName({ variant, size, fullWidth, className })}
        {...props}
      >
        {isLoading ? (
          <Loader2
            className="h-4 w-4 animate-spin motion-reduce:animate-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : null}
        {children}
      </button>
    );
  },
);
