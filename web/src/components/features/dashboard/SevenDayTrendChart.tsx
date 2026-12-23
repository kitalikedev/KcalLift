"use client";

import { useState } from "react";
import { Badge, Card, CardHeader, CardTitle } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { DailyTrendPoint } from "@/types/api";

type SevenDayTrendChartProps = {
  points: DailyTrendPoint[];
  targetCalories: number;
};

export function SevenDayTrendChart({
  points,
  targetCalories,
}: SevenDayTrendChartProps) {
  const safePoints = points.length > 0 ? points : [];
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const activeIndex =
    selectedIndex !== null && selectedIndex < safePoints.length
      ? selectedIndex
      : Math.max(0, safePoints.length - 1);
  const selected = safePoints[activeIndex];

  const loggedPoints = safePoints.filter((pt) => pt.calories > 0);
  const avgCalories =
    loggedPoints.length > 0
      ? Math.round(
          loggedPoints.reduce((acc, pt) => acc + pt.calories, 0) /
            loggedPoints.length,
        )
      : 0;
  const onTargetDays = loggedPoints.filter(
    (pt) => Math.abs(pt.calories - targetCalories) <= Math.max(150, targetCalories * 0.12),
  ).length;

  const maxCal = Math.max(
    targetCalories * 1.18,
    ...safePoints.map((p) => p.calories),
    2000,
  );

  const width = 640;
  const height = 152;
  const padX = 24;
  const padY = 20;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const toX = (idx: number) =>
    safePoints.length <= 1
      ? padX
      : padX + (idx / (safePoints.length - 1)) * usableW;
  const toY = (val: number) =>
    padY + usableH - (val / maxCal) * usableH;

  const targetY = toY(targetCalories);
  const baseLineY = padY + usableH;
  const polylinePoints = safePoints
    .map((pt, idx) => `${toX(idx)},${toY(pt.calories)}`)
    .join(" ");
  const areaPoints =
    safePoints.length > 0
      ? `${toX(0)},${baseLineY} ${polylinePoints} ${toX(safePoints.length - 1)},${baseLineY}`
      : "";
  const activeCx = safePoints.length > 0 ? toX(activeIndex) : padX;

  return (
    <Card className="space-y-4">
      <CardHeader className="flex-wrap items-center">
        <div>
          <CardTitle>7-Day Calorie Trend</CardTitle>
          {selected ? (
            <p className="mt-1 font-mono text-xs text-text-secondary tabular-nums">
              {selected.label} ({selected.date}):{" "}
              <span className="whitespace-nowrap font-semibold text-text-primary">
                {formatNumber(selected.calories)} kcal
              </span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral" mono>
            Avg {formatNumber(avgCalories)}
          </Badge>
          <Badge tone="accent" mono>
            On Target {onTargetDays}/{safePoints.length || 7}
          </Badge>
        </div>
      </CardHeader>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-36 w-full"
          role="img"
          aria-label="Seven day calorie intake trend"
        >
          <defs>
            <linearGradient id="kcal-trend-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.26" />
              <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="var(--color-border-strong)"
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />
          <text
            x={width - padX}
            y={Math.max(12, targetY - 6)}
            textAnchor="end"
            fill="var(--color-text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            Target {formatNumber(targetCalories)}
          </text>
          {safePoints.length > 0 ? (
            <line
              x1={activeCx}
              y1={padY}
              x2={activeCx}
              y2={baseLineY}
              stroke="var(--color-accent)"
              strokeOpacity="0.28"
              strokeWidth="1"
              className="transition-all duration-200 ease-out"
            />
          ) : null}
          {areaPoints ? (
            <polygon fill="url(#kcal-trend-area)" points={areaPoints} />
          ) : null}
          {polylinePoints ? (
            <polyline
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          ) : null}
          {safePoints.map((pt, idx) => {
            const cx = toX(idx);
            const cy = toY(pt.calories);
            const active = idx === activeIndex;
            return (
              <g key={pt.date}>
                {active ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={11}
                    fill="var(--color-accent)"
                    fillOpacity="0.18"
                    className="pointer-events-none"
                  />
                ) : null}
                <circle
                  cx={cx}
                  cy={cy}
                  r={18}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => setSelectedIndex(idx)}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 4}
                  fill={active ? "var(--color-accent)" : "var(--color-bg-surface)"}
                  stroke="var(--color-accent)"
                  strokeWidth="2"
                  className="pointer-events-none transition-all duration-200 ease-out"
                />
              </g>
            );
          })}
        </svg>

        <div className="mt-1 grid grid-cols-7 gap-1 text-center">
          {safePoints.map((pt, idx) => (
            <button
              key={pt.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                "min-h-11 cursor-pointer rounded-lg px-1 font-mono text-[11px] tabular-nums transition-colors",
                idx === activeIndex
                  ? "bg-accent/15 font-semibold text-accent-text"
                  : "text-text-muted hover:bg-bg-elevated hover:text-text-primary",
              )}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
