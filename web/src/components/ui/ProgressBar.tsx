import { cn } from "@/lib/cn";

export type ProgressTone =
  | "accent"
  | "protein"
  | "carbs"
  | "fat"
  | "success"
  | "warning"
  | "danger";

const FILL_CLASSES: Record<ProgressTone, string> = {
  accent: "bg-accent",
  protein: "bg-macro-protein",
  carbs: "bg-macro-carbs",
  fat: "bg-macro-fat",
  success: "bg-status-success",
  warning: "bg-status-warning",
  danger: "bg-status-danger",
};

export type ProgressBarProps = {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label?: string;
  valueLabel?: string;
  className?: string;
};

export function ProgressBar({
  value,
  max = 100,
  tone = "accent",
  label,
  valueLabel,
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const percentage = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label || valueLabel ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label ? <span className="text-text-secondary">{label}</span> : <span />}
          {valueLabel ? (
            <span className="text-text-secondary tabular-nums">
              {valueLabel}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.min(safeMax, Math.max(0, value))}
        className="h-2.5 w-full overflow-hidden rounded-full border border-border-subtle bg-bg-elevated/80 p-[1.5px]"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
            FILL_CLASSES[tone],
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
