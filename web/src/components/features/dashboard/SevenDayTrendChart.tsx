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
    <Card className="space-y-5">
      <CardHeader className="flex-wrap items-center">
        <div>
          <CardTitle>This Week Progress</CardTitle>
          {selected ? (
            <p className="mt-1 text-xs text-text-secondary tabular-nums">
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

      {/* Rounded Vertical Capsule Bar Chart (Liquid Glass Telemetry Signature) */}
      <div
        role="img"
        aria-label="Seven day calorie intake trend"
        className="relative grid grid-cols-7 items-end gap-2 pt-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border-strong"
          style={{
            bottom: `${Math.min(100, Math.round((targetCalories / maxCal) * 100)) * 0.72 + 44}px`,
          }}
        />
        {safePoints.map((pt, idx) => {
          const active = idx === activeIndex;
          const pct = Math.max(12, Math.min(100, Math.round((pt.calories / maxCal) * 100)));
          const hit = pt.calories > 0 && Math.abs(pt.calories - targetCalories) <= Math.max(150, targetCalories * 0.12);
          const over = pt.calories > targetCalories * 1.12;

          return (
            <button
              key={pt.date}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedIndex(idx)}
              className="group flex min-h-[156px] cursor-pointer flex-col items-center justify-end gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-accent-text"
            >
              <div className="flex h-28 w-full items-end justify-center gap-1.5">
                <span
                  className={cn(
                    "w-2.5 origin-bottom rounded-full transition-all duration-300 ease-out group-hover:scale-y-[1.06] sm:w-3",
                    over
                      ? "bg-status-warning"
                      : active
                        ? "bg-accent shadow-[0_6px_16px_rgba(109,94,248,0.35)]"
                        : hit
                          ? "bg-accent-text/90"
                          : "bg-accent-text/45 group-hover:bg-accent-text/75",
                  )}
                  style={{ height: `${pct}%` }}
                />
                <span
                  className={cn(
                    "hidden w-2.5 origin-bottom rounded-full transition-all duration-300 ease-out group-hover:scale-y-[1.08] sm:block",
                    active ? "bg-accent-text" : "bg-bg-elevated group-hover:bg-border-strong",
                  )}
                  style={{ height: `${Math.max(14, Math.min(100, Math.round(pct * 0.82)))}%` }}
                />
              </div>
              <span
                className={cn(
                  "inline-flex min-h-8 min-w-11 items-center justify-center rounded-full px-2 text-xs font-medium tabular-nums transition-all duration-150",
                  active
                    ? "pill-cta font-semibold"
                    : "border border-border-subtle bg-bg-elevated text-text-muted group-hover:text-text-primary",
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
          <p className="text-lg font-bold text-text-primary">
            {formatNumber(avgCalories)}{" "}
            <span className="text-xs font-normal text-text-muted">kcal</span>
          </p>
          <p className="text-xs text-text-muted">Daily Average</p>
        </div>
        <div>
          <p className="text-lg font-bold text-text-primary">
            {onTargetDays}{" "}
            <span className="text-xs font-normal text-text-muted">
              / {safePoints.length || 7}
            </span>
          </p>
          <p className="text-xs text-text-muted">On Target</p>
        </div>
        <div>
          <p className="text-lg font-bold text-accent-text">
            {loggedPoints.length}{" "}
            <span className="text-xs font-normal text-text-muted">days</span>
          </p>
          <p className="text-xs text-text-muted">Logged</p>
        </div>
      </div>
    </Card>
  );
}
