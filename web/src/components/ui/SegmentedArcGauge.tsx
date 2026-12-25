"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentedArcTone = "accent" | "warning" | "success";

export type SecondaryArcRing = {
  value: number;
  max: number;
  stroke: string;
};

const TONE_COLOR_VAR: Record<SegmentedArcTone, string> = {
  accent: "var(--color-accent)",
  warning: "var(--color-status-warning)",
  success: "var(--color-status-success)",
};

export type SegmentedArcGaugeProps = {
  value: number;
  max: number;
  segments?: number;
  tone?: SegmentedArcTone;
  secondaryRings?: ReadonlyArray<SecondaryArcRing>;
  centerTop?: ReactNode;
  centerValue: ReactNode;
  centerSubtitle?: ReactNode;
  ariaLabel: string;
  className?: string;
};

const SWEEP_DEG = 232;
const START_ROTATE_DEG = 154;

function buildArcMetrics(radius: number, value: number, max: number) {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  const circumference = 2 * Math.PI * radius;
  const trackLength = circumference * (SWEEP_DEG / 360);
  const fillLength = trackLength * ratio;
  return { circumference, trackLength, fillLength };
}

export function SegmentedArcGauge({
  value,
  max,
  tone = "accent",
  secondaryRings,
  centerTop,
  centerValue,
  centerSubtitle,
  ariaLabel,
  className,
}: SegmentedArcGaugeProps) {
  const cx = 148;
  const cy = 128;
  const primaryRadius = 112;
  const primaryMetrics = buildArcMetrics(primaryRadius, value, max);
  const activeStroke = TONE_COLOR_VAR[tone];

  const rings = secondaryRings ?? [];

  return (
    <div className={cn("relative mx-auto w-full max-w-[300px]", className)}>
      <svg
        viewBox="0 0 296 210"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Outer Primary Calorie Arc */}
        <circle
          cx={cx}
          cy={cy}
          r={primaryRadius}
          fill="none"
          stroke="var(--color-border-strong)"
          strokeOpacity="0.45"
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={`${primaryMetrics.trackLength.toFixed(2)} ${primaryMetrics.circumference.toFixed(2)}`}
          transform={`rotate(${START_ROTATE_DEG} ${cx} ${cy})`}
        />
        <circle
          cx={cx}
          cy={cy}
          r={primaryRadius}
          fill="none"
          stroke={activeStroke}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={`${primaryMetrics.fillLength.toFixed(2)} ${primaryMetrics.circumference.toFixed(2)}`}
          transform={`rotate(${START_ROTATE_DEG} ${cx} ${cy})`}
          className="transition-[stroke-dasharray,stroke] duration-500 ease-out motion-reduce:transition-none"
        />

        {/* Optional Inner Concentric Macro Arcs */}
        {rings.slice(0, 2).map((ring, idx) => {
          const r = idx === 0 ? 92 : 74;
          const sw = idx === 0 ? 10.5 : 8.5;
          const m = buildArcMetrics(r, ring.value, ring.max);
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="var(--color-border-strong)"
                strokeOpacity="0.32"
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={`${m.trackLength.toFixed(2)} ${m.circumference.toFixed(2)}`}
                transform={`rotate(${START_ROTATE_DEG} ${cx} ${cy})`}
              />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={ring.stroke}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={`${m.fillLength.toFixed(2)} ${m.circumference.toFixed(2)}`}
                transform={`rotate(${START_ROTATE_DEG} ${cx} ${cy})`}
                className="transition-[stroke-dasharray,stroke] duration-500 ease-out motion-reduce:transition-none"
              />
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 top-[34%] flex flex-col items-center justify-center px-6 text-center">
        {centerTop ? <div className="mb-1">{centerTop}</div> : null}
        <div className="text-3xl font-extrabold tracking-tight text-text-primary tabular-nums sm:text-[2.15rem]">
          {centerValue}
        </div>
        {centerSubtitle ? (
          <div className="mt-1 text-[11px] font-medium tabular-nums">
            {centerSubtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
