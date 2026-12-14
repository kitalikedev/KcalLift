import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helperText?: string;
  error?: string;
  unit?: string;
  numeric?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    unit,
    numeric = false,
    id,
    className,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const feedbackId = `${inputId}-feedback`;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-text-secondary"
        >
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "min-h-11 w-full rounded-lg border bg-bg-elevated px-3.5 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            error ? "border-status-danger" : "border-border-subtle",
            numeric && "font-mono tabular-nums",
            unit && "pr-12",
            className,
          )}
          {...props}
        />
        {unit ? (
          <span className="pointer-events-none absolute right-3.5 font-mono text-xs text-text-muted tabular-nums">
            {unit}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={feedbackId} role="alert" className="text-xs text-status-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={feedbackId} className="text-xs text-text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  helperText?: string;
  error?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, helperText, error, id, className, rows = 3, ...props },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const feedbackId = `${textareaId}-feedback`;

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={textareaId}
            className="text-xs font-medium text-text-secondary"
          >
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "min-h-24 w-full rounded-lg border bg-bg-elevated px-3.5 py-2.5 text-sm leading-relaxed text-text-primary placeholder:text-text-muted transition-colors focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            error ? "border-status-danger" : "border-border-subtle",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={feedbackId} role="alert" className="text-xs text-status-danger">
            {error}
          </p>
        ) : helperText ? (
          <p id={feedbackId} className="text-xs text-text-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);
