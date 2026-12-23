import { cn } from "@/lib/cn";

export type SegmentedMeterTone = "accent" | "success" | "warning";

const TONE_BG: Record<SegmentedMeterTone, string> = {
  accent: "bg-accent",
  success: "bg-status-success",
  warning: "bg-status-warning",
};

export type SegmentedMeterProps = {
  level: number;
  max?: number;
  label?: string;
  tone?: SegmentedMeterTone;
  className?: string;
};

export function SegmentedMeter({
  level,
  max = 5,
  label,
  tone = "accent",
  className,
}: SegmentedMeterProps) {
  const safeMax = Math.max(1, max);
  const filled = Math.min(safeMax, Math.max(0, Math.round(level)));

  return (
    <div
      className={cn("inline-flex items-center gap-2", className)}
      aria-label={label ? `${label} (${filled} of ${safeMax})` : `${filled} of ${safeMax}`}
    >
      {label ? (
        <span className="text-xs font-medium capitalize text-text-secondary">
          {label}
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: safeMax }, (_, idx) => (
          <span
            key={idx}
            className={cn(
              "h-3.5 w-1.5 rounded-full transition-colors",
              idx < filled
                ? TONE_BG[tone]
                : "border border-border-subtle bg-bg-elevated",
            )}
          />
        ))}
      </span>
    </div>
  );
}
