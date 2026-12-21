"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ProgressBar,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { WorkoutRecommendation } from "@/types/api";

type RecommendedSplitTabProps = {
  recommendation: WorkoutRecommendation;
  selectedDay: number;
  isToggling: boolean;
  onSelectDay: (day: number) => void;
  onToggleCompletion: (programId: string, dayIndex: number) => Promise<void>;
};

export function RecommendedSplitTab({
  recommendation,
  selectedDay,
  isToggling,
  onSelectDay,
  onToggleCompletion,
}: RecommendedSplitTabProps) {
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);

  const { program } = recommendation;
  const dayIndexes = Array.from(
    new Set(program.sessions.map((s) => s.day_index)),
  ).sort((a, b) => a - b);
  const activeDay = dayIndexes.includes(selectedDay)
    ? selectedDay
    : (dayIndexes[0] ?? 1);
  const dayExercises = program.sessions
    .filter((s) => s.day_index === activeDay)
    .sort((a, b) => a.sort_order - b.sort_order);
  const sessionTitle = dayExercises[0]?.session_title ?? `Day ${activeDay}`;
  const sessionFocus = dayExercises[0]?.session_focus ?? "";
  const isDayCompleted = recommendation.completions.some(
    (c) => c.session_day_index === activeDay,
  );

  return (
    <div className="animate-fade-slide-up space-y-5">
      <Card variant="accent" className="space-y-4">
        <CardHeader>
          <div>
            <CardTitle>{program.name}</CardTitle>
            <CardDescription className="mt-1">{program.summary}</CardDescription>
          </div>
          <Badge tone="accent" mono>
            Match {program.match_score}/100
          </Badge>
        </CardHeader>

        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral" className="capitalize">
            {program.goal}
          </Badge>
          <Badge tone="neutral" className="capitalize">
            {program.equipment.replace("_", " ")}
          </Badge>
          <Badge tone="neutral" className="capitalize">
            {program.experience_level}
          </Badge>
        </div>

        <ProgressBar
          value={recommendation.completed_this_week}
          max={recommendation.target_days_per_week}
          tone="success"
          label="Weekly Consistency"
          valueLabel={`${recommendation.completed_this_week} / ${recommendation.target_days_per_week} sessions`}
        />
      </Card>

      <div className="flex flex-wrap gap-2">
        {dayIndexes.map((dayIdx) => {
          const first = program.sessions.find((s) => s.day_index === dayIdx);
          const done = recommendation.completions.some(
            (c) => c.session_day_index === dayIdx,
          );
          const active = dayIdx === activeDay;
          return (
            <button
              key={dayIdx}
              type="button"
              onClick={() => onSelectDay(dayIdx)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-colors",
                active
                  ? "border-accent bg-bg-elevated text-accent"
                  : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
              )}
            >
              <span>
                Day {dayIdx}: {first?.session_title ?? `Session ${dayIdx}`}
              </span>
              {done ? (
                <Check
                  className="h-3.5 w-3.5 text-status-success"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Day {activeDay} &mdash; {sessionTitle}
            </h2>
            <p className="text-xs text-text-secondary">{sessionFocus}</p>
          </div>
          <Button
            variant={isDayCompleted ? "secondary" : "primary"}
            isLoading={isToggling}
            onClick={() => void onToggleCompletion(program.id, activeDay)}
          >
            {isDayCompleted ? (
              <>
                <Check className="h-4 w-4 text-status-success" strokeWidth={2} />
                Completed (Undo)
              </>
            ) : (
              "Mark Session Complete"
            )}
          </Button>
        </div>

        <div className="space-y-3">
          {dayExercises.map((item) => {
            const expanded = expandedCueId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-border-subtle bg-bg-elevated p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                      {item.exercise.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-accent tabular-nums">
                      {item.sets} sets &times; {item.reps} &bull; Rest {item.rest_sec}s
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedCueId(expanded ? null : item.id)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-text-secondary hover:text-text-primary"
                  >
                    Technique Cue
                    {expanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {expanded ? (
                  <p className="animate-fade-slide-up mt-3 border-t border-border-subtle pt-3 text-xs leading-relaxed text-text-secondary">
                    {item.exercise.cue}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
