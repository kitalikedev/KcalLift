import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "pill-cta font-semibold disabled:opacity-50",
  secondary:
    "btn-press border border-border-subtle bg-bg-elevated text-text-primary font-medium hover:border-border-strong hover:bg-bg-surface disabled:opacity-50",
  ghost:
    "btn-press bg-transparent text-text-secondary font-medium hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50",
};

export function getButtonClassName({
  variant = "primary",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
}): string {
  return cn(
    "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm motion-reduce:transition-none disabled:cursor-not-allowed",
    VARIANT_CLASSES[variant],
    fullWidth && "w-full",
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isLoading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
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
        className={getButtonClassName({ variant, fullWidth, className })}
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
