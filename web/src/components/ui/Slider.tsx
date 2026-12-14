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
  disabled = false,
  className,
}: SliderProps) {
  const sliderId = useId();
  const clamped = Math.min(max, Math.max(min, value));

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={sliderId}
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        <span className="font-mono text-lg font-bold text-accent tabular-nums">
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
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-bg-elevated accent-accent disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <div className="flex items-center justify-between font-mono text-xs text-text-muted tabular-nums">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}
