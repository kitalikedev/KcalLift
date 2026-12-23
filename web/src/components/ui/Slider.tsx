"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

export type SliderProps = {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  minLabel?: string;
  maxLabel?: string;
  presets?: readonly number[];
  disabled?: boolean;
  className?: string;
};

export function Slider({
  label,
  value,
  min = 0.25,
  max = 2.5,
  step = 0.05,
  onChange,
  formatValue = (v) => `${v.toFixed(2)}x`,
  minLabel = `${min.toFixed(2)}x`,
  maxLabel = `${max.toFixed(2)}x`,
  presets,
  disabled = false,
  className,
}: SliderProps) {
  const sliderId = useId();
  const clamped = Math.min(max, Math.max(min, value));
  const percent = ((clamped - min) / Math.max(0.0001, max - min)) * 100;

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={sliderId}
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        <span className="font-mono text-lg font-bold text-accent-text tabular-nums">
          {formatValue(clamped)}
        </span>
      </div>

      <div className="flex min-h-11 items-center">
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          style={{
            background: `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${percent}%, var(--color-border-strong) ${percent}%, var(--color-border-strong) 100%)`,
          }}
          className="h-2 w-full cursor-pointer appearance-none rounded-full border border-border-subtle accent-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-text disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <div className="flex items-center justify-between font-mono text-xs text-text-muted tabular-nums">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>

      {presets && presets.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-1.5 pt-1"
          role="group"
          aria-label={`${label} quick presets`}
        >
          {presets.map((preset) => {
            const active = Math.abs(clamped - preset) < 0.01;
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onChange(preset)}
                className={cn(
                  "min-h-11 min-w-11 flex-1 cursor-pointer rounded-lg border px-2 font-mono text-xs font-medium tabular-nums transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
                  active
                    ? "border-accent bg-accent text-accent-fg font-semibold"
                    : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                )}
              >
                {preset}x
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
