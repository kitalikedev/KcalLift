"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Slider,
  Textarea,
} from "@/components/ui";

const BASE_CALORIES = 540;

export default function LogMealPage() {
  const [multiplier, setMultiplier] = useState(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Log Meal
          </h1>
          <p className="text-sm text-text-secondary">
            WebP photo upload, natural-language notes, and 0.25x&ndash;2.50x portion review.
          </p>
        </div>
        <Badge tone="neutral" mono>
          Preview Shell
        </Badge>
      </div>

      <Card className="space-y-4">
        <CardHeader>
          <div>
            <CardTitle>Meal Note &amp; Capture</CardTitle>
            <CardDescription>
              Full WebP compression, AI analysis, and Demo Fallback ship in Issue #7.
            </CardDescription>
          </div>
        </CardHeader>
        <Textarea
          label="Quick Note"
          placeholder="Grilled chicken breast 180g, 1 cup jasmine rice, broccoli"
        />
        <Button variant="secondary">Preview Sample Portion</Button>
      </Card>

      <Card variant="accent" className="space-y-4">
        <Slider
          label="Portion Multiplier"
          value={multiplier}
          onChange={setMultiplier}
        />
        <p className="font-mono text-sm text-text-secondary tabular-nums">
          Scaled estimate:{" "}
          <span className="font-semibold text-text-primary">
            {Math.round(BASE_CALORIES * multiplier)} kcal
          </span>
        </p>
      </Card>
    </div>
  );
}
