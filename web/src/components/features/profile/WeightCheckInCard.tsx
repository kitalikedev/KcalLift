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
            Updates weight history and keeps your TDEE calorie target aligned.
          </CardDescription>
        </div>
        <Badge tone="accent" mono>
          {currentWeightKg} kg
        </Badge>
      </CardHeader>

      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <Input
            label="Weight"
            type="number"
            step="0.1"
            numeric
            unit="kg"
            value={weightKg}
            onChange={(e) => onWeightChange(Number(e.target.value))}
          />
        </div>
        <div className="sm:col-span-5">
          <Input
            label="Check-in Note"
            value={weightNote}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Morning fasted"
          />
        </div>
        <div className="flex items-end sm:col-span-3">
          <Button fullWidth isLoading={isLoggingWeight} onClick={onLogWeight}>
            Log Weight
          </Button>
        </div>
      </div>

      {weights.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No weight entries yet"
          description="Log your first morning check-in above to track trends over time."
        />
      ) : (
        <div className="divide-y divide-border-subtle border-t border-border-subtle pt-2">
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
              <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                {entry.weight_kg} kg
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
