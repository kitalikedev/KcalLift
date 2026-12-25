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
  SegmentedMeter,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ExperienceLevel, WorkoutRecommendation } from "@/types/api";

const DIFFICULTY_LEVELS: Record<ExperienceLevel, number> = {
  beginner: 2,
  intermediate: 3,
  advanced: 5,
};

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
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>{program.name}</CardTitle>
            <CardDescription className="mt-1">{program.summary}</CardDescription>
          </div>
          <Badge tone="accent">
            Match {program.match_score}/100
          </Badge>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral" className="capitalize">
              {program.goal}
            </Badge>
            <Badge tone="neutral" className="capitalize">
              {program.equipment.replace("_", " ")}
            </Badge>
          </div>
          <SegmentedMeter
            level={DIFFICULTY_LEVELS[program.experience_level] ?? 3}
            label={program.experience_level}
            tone="accent"
          />
        </div>

        <ProgressBar
          value={recommendation.completed_this_week}
          max={recommendation.target_days_per_week}
          tone="accent"
          label="Weekly Consistency"
          valueLabel={`${recommendation.completed_this_week} / ${recommendation.target_days_per_week} sessions`}
        />
      </Card>

      {/* Weekly Check-In Vertical Pill Capsules */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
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
              aria-pressed={active}
              onClick={() => onSelectDay(dayIdx)}
              className={cn(
                "btn-press flex min-h-[88px] min-w-[96px] shrink-0 cursor-pointer flex-col items-center justify-between gap-2 rounded-[22px] border px-3 py-3 text-xs font-semibold",
                active
                  ? "pill-cta border-transparent"
                  : "glass-pill text-text-secondary hover:border-border-strong hover:text-text-primary",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full",
                  done
                    ? active
                      ? "bg-white text-[#5B4CE6]"
                      : "bg-accent/18 text-accent-text"
                    : active
                      ? "bg-white/24 text-white"
                      : "bg-bg-elevated text-text-muted",
                )}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : null}
              </span>
              <span>D{dayIdx} &middot; {first?.session_title?.split(" ")[0] ?? `Day ${dayIdx}`}</span>
            </button>
          );
        })}
      </div>

      {/* Flattened Hairline-Divided Session Exercise Sheet */}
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

        <div className="divide-y divide-border-subtle">
          {dayExercises.map((item) => {
            const expanded = expandedCueId === item.id;
            return (
              <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                      {item.exercise.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-accent-text tabular-nums">
                      {item.sets} sets &times; {item.reps} &bull; Rest {item.rest_sec}s
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedCueId(expanded ? null : item.id)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-3.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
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
                  <p className="animate-fade-slide-up mt-3 rounded-lg bg-bg-elevated px-3.5 py-2.5 text-xs leading-relaxed text-text-secondary">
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
