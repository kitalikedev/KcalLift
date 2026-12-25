"use client";

import Link from "next/link";
import { ArrowUpRight, Dumbbell } from "lucide-react";
import { Card } from "@/components/ui";
import type { DashboardSummary, FoodReference } from "@/types/api";

type ClosedLoopSyncCardProps = {
  summary: DashboardSummary;
  isMutating: boolean;
  onQuickAdd: (food: FoodReference) => Promise<void>;
};

export function ClosedLoopSyncCard({
  summary,
  isMutating,
  onQuickAdd,
}: ClosedLoopSyncCardProps) {
  const { training_context, daily_insight } = summary;
  const remainingProtein = Math.max(
    1,
    summary.target_protein_g - summary.consumed_protein_g,
  );

  return (
    <Card variant="obsidian" className="space-y-4 rounded-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Dumbbell
            className="h-4 w-4 text-[#ABA2FF]"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <span className="text-xs font-bold uppercase tracking-wider text-[#ABA2FF]">
            {daily_insight.headline}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/14 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-[#E2E4F0]">
            {training_context.completed_today
              ? "Session Completed"
              : training_context.is_training_day
                ? "Scheduled Today"
                : "Rest Day"}
          </span>
          <Link
            href="/workouts"
            prefetch
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#B4B8CE] transition-colors hover:bg-white/10 hover:text-white"
          >
            Workouts
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-[#ECEEF7]">
        {daily_insight.detail}
      </p>

      {daily_insight.suggestions.length > 0 ? (
        <div className="grid gap-2.5 pt-0.5 sm:grid-cols-2">
          {daily_insight.suggestions.map((food, idx) => {
            const fillPct = Math.min(
              100,
              Math.max(18, Math.round((food.protein_g / remainingProtein) * 100)),
            );
            const circumference = 2 * Math.PI * 13;
            const dash = (fillPct / 100) * circumference;
            const ringColor = idx === 0 ? "#8578FF" : "#E2E4F0";

            return (
              <button
                key={food.id}
                type="button"
                disabled={isMutating}
                onClick={() => void onQuickAdd(food)}
                className="btn-press flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/8 px-3.5 py-2.5 text-left transition-colors hover:border-white/24 hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {food.name}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#B4B8CE] tabular-nums">
                    +{food.protein_g}g P &middot; {food.calories_per_serving} kcal
                  </p>
                </div>
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 34 34"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle
                    cx="17"
                    cy="17"
                    r="13"
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="17"
                    cy="17"
                    r="13"
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${dash.toFixed(1)} ${circumference.toFixed(1)}`}
                    transform="rotate(-90 17 17)"
                  />
                </svg>
              </button>
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}
