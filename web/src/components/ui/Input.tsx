import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

type FieldShellProps = {
  id: string;
  feedbackId: string;
  label?: string;
  helperText?: string;
  error?: string;
  children: ReactNode;
};

function FieldShell({
  id,
  feedbackId,
  label,
  helperText,
  error,
  children,
}: FieldShellProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label htmlFor={id} className="text-xs font-medium text-text-secondary">
          {label}
        </label>
      ) : null}
      {children}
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
}

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helperText?: string;
  error?: string;
  unit?: string;
  endAdornment?: ReactNode;
  numeric?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    unit,
    endAdornment,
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
    <FieldShell
      id={inputId}
      feedbackId={feedbackId}
      label={label}
      helperText={helperText}
      error={error}
    >
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "min-h-11 w-full rounded-xl border bg-bg-elevated/70 px-3.5 text-base text-text-primary placeholder:text-text-muted transition-colors focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm",
            error ? "border-status-danger" : "border-border-subtle",
            numeric && "tabular-nums",
            Boolean(unit || endAdornment) && "pr-12",
            className,
          )}
          {...props}
        />
        {endAdornment ??
          (unit ? (
            <span className="pointer-events-none absolute right-3.5 text-xs font-medium text-text-muted tabular-nums">
              {unit}
            </span>
          ) : null)}
      </div>
    </FieldShell>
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
      <FieldShell
        id={textareaId}
        feedbackId={feedbackId}
        label={label}
        helperText={helperText}
        error={error}
      >
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "min-h-24 w-full rounded-xl border bg-bg-elevated/70 px-3.5 py-2.5 text-base leading-relaxed text-text-primary placeholder:text-text-muted transition-colors focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm",
            error ? "border-status-danger" : "border-border-subtle",
            className,
          )}
          {...props}
        />
      </FieldShell>
    );
  },
);
