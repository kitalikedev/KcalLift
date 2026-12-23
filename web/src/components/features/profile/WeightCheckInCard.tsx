"use client";

import { Scale } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
} from "@/components/ui";
import type { WeightLog } from "@/types/api";

type WeightCheckInCardProps = {
  currentWeightKg: number;
  weightKg: number;
  weightNote: string;
  weights: WeightLog[];
  isLoggingWeight: boolean;
  onWeightChange: (weight: number) => void;
  onNoteChange: (note: string) => void;
  onLogWeight: () => void;
};

function WeightSparkline({ entries }: { entries: WeightLog[] }) {
  const ordered = [...entries]
    .sort((a, b) => a.logged_date.localeCompare(b.logged_date))
    .slice(-10);

  if (ordered.length < 2) {
    return null;
  }

  const values = ordered.map((e) => e.weight_kg);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(0.5, maxVal - minVal);
  const width = 320;
  const height = 74;
  const padX = 12;
  const padY = 12;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, ordered.length - 1)) * usableW;
  const toY = (val: number) =>
    padY + usableH - ((val - minVal) / span) * usableH;

  const points = ordered
    .map((entry, idx) => `${toX(idx).toFixed(1)},${toY(entry.weight_kg).toFixed(1)}`)
    .join(" ");
  const area = `${toX(0)},${height - padY} ${points} ${toX(ordered.length - 1)},${height - padY}`;
  const delta = values[values.length - 1] - values[0];
  const deltaLabel = `${delta > 0 ? "+" : ""}${delta.toFixed(1)} kg`;

  return (
    <div className="space-y-2 border-y border-border-subtle py-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
          Recent Trend ({ordered.length} logs)
        </span>
        <Badge
          tone={delta < 0 ? "success" : delta > 0 ? "warning" : "neutral"}
          mono
        >
          {deltaLabel}
        </Badge>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-20 w-full"
        role="img"
        aria-label={`Weight trend showing ${deltaLabel} change`}
      >
        <defs>
          <linearGradient id="weight-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon fill="url(#weight-spark-fill)" points={area} />
        <polyline
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {ordered.map((entry, idx) => (
          <circle
            key={entry.id}
            cx={toX(idx)}
            cy={toY(entry.weight_kg)}
            r={idx === ordered.length - 1 ? 4.5 : 2.75}
            fill={
              idx === ordered.length - 1
                ? "var(--color-accent)"
                : "var(--color-bg-surface)"
            }
            stroke="var(--color-accent)"
            strokeWidth="1.75"
          />
        ))}
      </svg>
    </div>
  );
}

export function WeightCheckInCard({
  currentWeightKg,
  weightKg,
  weightNote,
  weights,
  isLoggingWeight,
  onWeightChange,
  onNoteChange,
  onLogWeight,
}: WeightCheckInCardProps) {
  return (
    <Card className="space-y-4">
      <CardHeader>
        <div>
          <CardTitle>Daily Weight Check-In</CardTitle>
          <CardDescription>
            Updates weight history and keeps your TDEE target aligned.
          </CardDescription>
        </div>
        <Badge tone="accent" mono>
          {currentWeightKg} kg
        </Badge>
      </CardHeader>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Weight"
          type="number"
          step="0.1"
          numeric
          unit="kg"
          value={weightKg}
          onChange={(e) => onWeightChange(Number(e.target.value))}
        />
        <Input
          label="Check-in Note"
          value={weightNote}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Morning fasted"
        />
      </div>

      <Button fullWidth isLoading={isLoggingWeight} onClick={onLogWeight}>
        Log Weight
      </Button>

      <WeightSparkline entries={weights} />

      {weights.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No weight entries yet"
          description="Log your first morning check-in above to track trends over time."
        />
      ) : (
        <div className="divide-y divide-border-subtle">
          {weights.slice(0, 5).map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <div className="space-y-0.5">
                <span className="font-mono text-text-primary tabular-nums">
                  {entry.logged_date}
                </span>
                {entry.note ? (
                  <p className="text-text-muted">{entry.note}</p>
                ) : null}
              </div>
              <span className="font-mono text-sm font-semibold text-accent-text tabular-nums">
                {entry.weight_kg} kg
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
