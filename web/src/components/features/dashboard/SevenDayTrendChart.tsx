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
    targetCalories * 1.15,
    ...safePoints.map((p) => p.calories),
    2000,
  );

  return (
    <Card className="space-y-5 rounded-[26px]">
      <CardHeader className="flex-wrap items-center">
        <div>
          <CardTitle>This Week Progress</CardTitle>
          {selected ? (
            <p className="mt-1 text-xs text-text-secondary tabular-nums">
              {selected.label} ({selected.date}):{" "}
              <span className="whitespace-nowrap font-bold text-text-primary">
                {formatNumber(selected.calories)} kcal
              </span>
            </p>
          ) : null}
        </div>
        <Badge tone="accent" mono>
          Target {formatNumber(targetCalories)} kcal
        </Badge>
      </CardHeader>

      {/* Minimalist Vertical Capsule Bar Chart (No Neon Glows) */}
      <div
        role="img"
        aria-label="Seven day calorie intake trend"
        className="relative grid grid-cols-7 items-end gap-2 pt-3"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 border-t border-dashed border-border-strong"
          style={{
            bottom: `${Math.min(100, Math.round((targetCalories / maxCal) * 100)) * 0.96 + 44}px`,
          }}
        />
        {safePoints.map((pt, idx) => {
          const active = idx === activeIndex;
          const pct = Math.max(
            pt.calories > 0 ? 10 : 0,
            Math.min(100, Math.round((pt.calories / maxCal) * 100)),
          );
          const over = pt.calories > targetCalories * 1.12;

          return (
            <button
              key={pt.date}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedIndex(idx)}
              className="group flex min-h-[148px] cursor-pointer flex-col items-center justify-end gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-accent-text"
            >
              <div className="flex h-24 w-3 items-end overflow-hidden rounded-full bg-bg-elevated/80 ring-1 ring-border-subtle">
                <span
                  className={cn(
                    "w-full rounded-full transition-[height,background-color] duration-300 ease-out motion-reduce:transition-none",
                    over
                      ? "bg-status-warning"
                      : active
                        ? "bg-accent"
                        : "bg-macro-carbs/85 group-hover:bg-accent-text",
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span
                className={cn(
                  "inline-flex min-h-8 min-w-10 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums transition-colors",
                  active
                    ? "pill-cta"
                    : "text-text-secondary group-hover:bg-bg-elevated group-hover:text-text-primary",
                )}
              >
                {pt.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom 3-Column Summary */}
      <div className="grid grid-cols-3 gap-4 border-t border-border-subtle pt-4 tabular-nums">
        <div>
          <p className="text-lg font-extrabold text-text-primary">
            {formatNumber(avgCalories)}{" "}
            <span className="text-xs font-medium text-text-secondary">kcal</span>
          </p>
          <p className="text-xs text-text-secondary">Daily Average</p>
        </div>
        <div>
          <p className="text-lg font-extrabold text-text-primary">
            {onTargetDays}{" "}
            <span className="text-xs font-medium text-text-secondary">
              / {safePoints.length || 7}
            </span>
          </p>
          <p className="text-xs text-text-secondary">On Target</p>
        </div>
        <div>
          <p className="text-lg font-extrabold text-accent-text">
            {loggedPoints.length}{" "}
            <span className="text-xs font-medium text-text-secondary">days</span>
          </p>
          <p className="text-xs text-text-secondary">Logged</p>
        </div>
      </div>
    </Card>
  );
}
