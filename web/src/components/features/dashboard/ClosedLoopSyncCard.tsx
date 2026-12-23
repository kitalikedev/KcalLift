"use client";

import Link from "next/link";
import { ArrowUpRight, Dumbbell, Plus } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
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

  return (
    <Card variant="accent" className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Dumbbell
            className="h-4 w-4 text-accent-text"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
            {daily_insight.headline}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={training_context.completed_today ? "success" : "neutral"} mono>
            {training_context.completed_today
              ? "Session Completed"
              : training_context.is_training_day
                ? "Scheduled Today"
                : "Rest Day"}
          </Badge>
          <Link
            href="/workouts"
            prefetch
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
          >
            Workouts
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-text-primary">
        {daily_insight.detail}
      </p>

      {daily_insight.suggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {daily_insight.suggestions.map((food) => (
            <Button
              key={food.id}
              variant="secondary"
              disabled={isMutating}
              onClick={() => void onQuickAdd(food)}
              className="text-xs"
            >
              <Plus
                className="h-3.5 w-3.5 text-accent-text"
                strokeWidth={2}
                aria-hidden="true"
              />
              {food.name} (+{food.protein_g}g P)
            </Button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
