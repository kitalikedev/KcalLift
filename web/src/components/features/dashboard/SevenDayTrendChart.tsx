"use client";

import { useState } from "react";
import { Badge, Card, CardHeader, CardTitle } from "@/components/ui";
import type { DailyTrendPoint } from "@/types/api";
import { formatNumber } from "@/lib/format";

type SevenDayTrendChartProps = {
  points: DailyTrendPoint[];
  targetCalories: number;
};

export function SevenDayTrendChart({
  points,
  targetCalories,
}: SevenDayTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState(points.length - 1);
  const safePoints = points.length > 0 ? points : [];
  const selected = safePoints[activeIndex] ?? safePoints[safePoints.length - 1];

  const maxCal = Math.max(
    targetCalories * 1.15,
    ...safePoints.map((p) => p.calories),
    2000,
  );
  const minCal = 0;

  const width = 640;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const toX = (idx: number) =>
    safePoints.length <= 1
      ? padX
      : padX + (idx / (safePoints.length - 1)) * usableW;
  const toY = (val: number) =>
    padY + usableH - ((val - minCal) / (maxCal - minCal)) * usableH;

  const targetY = toY(targetCalories);
  const baseLineY = padY + usableH;
  const polylinePoints = safePoints
    .map((pt, idx) => `${toX(idx)},${toY(pt.calories)}`)
    .join(" ");
  const areaPoints =
    safePoints.length > 0
      ? `${toX(0)},${baseLineY} ${polylinePoints} ${toX(safePoints.length - 1)},${baseLineY}`
      : "";
  const activeCx = safePoints.length > 0 ? toX(Math.min(activeIndex, safePoints.length - 1)) : padX;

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
        <Badge tone="accent" mono>
          Target {formatNumber(targetCalories)} kcal
        </Badge>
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
              <stop offset="0%" stopColor="#BEF264" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#BEF264" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="#3F3F46"
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />
          {safePoints.length > 0 ? (
            <line
              x1={activeCx}
              y1={padY}
              x2={activeCx}
              y2={baseLineY}
              stroke="#BEF264"
              strokeOpacity="0.25"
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
              stroke="#BEF264"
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
                    r={10}
                    fill="#BEF264"
                    fillOpacity="0.16"
                    className="pointer-events-none"
                  />
                ) : null}
                <circle
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 4}
                  fill={active ? "#BEF264" : "#111114"}
                  stroke="#BEF264"
                  strokeWidth="2"
                  className="cursor-pointer transition-all duration-200 ease-out"
                  onClick={() => setActiveIndex(idx)}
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
              onClick={() => setActiveIndex(idx)}
              className={`min-h-8 cursor-pointer rounded px-1 font-mono text-[11px] tabular-nums transition-colors ${
                idx === activeIndex
                  ? "bg-bg-elevated font-semibold text-accent"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
