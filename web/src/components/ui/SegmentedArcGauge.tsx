"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentedArcTone = "accent" | "warning" | "success";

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
  centerTop?: ReactNode;
  centerValue: ReactNode;
  centerSubtitle?: ReactNode;
  ariaLabel: string;
  className?: string;
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function SegmentedArcGauge({
  value,
  max,
  segments = 10,
  tone = "accent",
  centerTop,
  centerValue,
  centerSubtitle,
  ariaLabel,
  className,
}: SegmentedArcGaugeProps) {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  const exactFilled = ratio * segments;
  const fullFilled = Math.floor(exactFilled);
  const partialFill = exactFilled - fullFilled;

  const cx = 140;
  const cy = 146;
  const r = 108;
  const startAngle = 171;
  const endAngle = 9;
  const step = segments > 1 ? (startAngle - endAngle) / (segments - 1) : 0;
  const halfCoreArc = 2.1;

  const activeStroke = TONE_COLOR_VAR[tone];

  return (
    <div className={cn("relative mx-auto w-full max-w-[300px]", className)}>
      <svg
        viewBox="0 0 280 162"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
      >
        {Array.from({ length: segments }, (_, index) => {
          const centerDeg = startAngle - index * step;
          const d = describeArc(
            cx,
            cy,
            r,
            centerDeg + halfCoreArc,
            centerDeg - halfCoreArc,
          );
          const isLit = index < fullFilled;
          const isPartial = index === fullFilled && partialFill >= 0.15;

          return (
            <path
              key={index}
              d={d}
              fill="none"
              stroke={isLit || isPartial ? activeStroke : "var(--color-bg-elevated)"}
              strokeOpacity={isLit ? 1 : isPartial ? Math.max(0.35, partialFill) : 1}
              strokeWidth="22"
              strokeLinecap="round"
              className="transition-[stroke,stroke-opacity] duration-300 ease-out motion-reduce:transition-none"
            />
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center justify-end text-center">
        {centerTop ? <div className="mb-1">{centerTop}</div> : null}
        <div className="font-mono text-3xl font-bold tracking-tight text-text-primary tabular-nums sm:text-[2rem]">
          {centerValue}
        </div>
        {centerSubtitle ? (
          <div className="mt-0.5 font-mono text-xs tabular-nums">
            {centerSubtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
