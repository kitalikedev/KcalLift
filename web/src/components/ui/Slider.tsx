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
          style={{
            background: `linear-gradient(to right, #bef264 0%, #bef264 ${percent}%, #3f3f46 ${percent}%, #3f3f46 100%)`,
          }}
          className="h-2 w-full cursor-pointer appearance-none rounded-full border border-white/10 accent-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <div className="flex items-center justify-between font-mono text-xs text-text-muted tabular-nums">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}
