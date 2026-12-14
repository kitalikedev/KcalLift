import Link from "next/link";
import { Utensils } from "lucide-react";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ProgressBar,
  getButtonClassName,
} from "@/components/ui";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Today
          </h1>
          <p className="text-sm text-text-secondary">
            Daily calories, macro targets, and closed-loop training sync.
          </p>
        </div>
        <Badge tone="accent" mono>
          1,140 kcal left
        </Badge>
      </div>

      <Card className="space-y-4">
        <CardHeader>
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-text-muted">
              Daily Intake Preview
            </p>
            <CardTitle className="mt-1 font-mono text-2xl tabular-nums">
              1,110 / 2,250 kcal
            </CardTitle>
          </div>
          <Badge tone="success">Training Day</Badge>
        </CardHeader>
        <ProgressBar
          value={1110}
          max={2250}
          tone="accent"
          label="Calorie Progress"
          valueLabel="49%"
        />
        <div className="grid gap-3 pt-1 sm:grid-cols-3">
          <ProgressBar
            value={122}
            max={175}
            tone="protein"
            label="Protein"
            valueLabel="122 / 175g"
          />
          <ProgressBar
            value={118}
            max={230}
            tone="carbs"
            label="Carbs"
            valueLabel="118 / 230g"
          />
          <ProgressBar
            value={34}
            max={70}
            tone="fat"
            label="Fat"
            valueLabel="34 / 70g"
          />
        </div>
      </Card>

      <Card variant="accent" className="space-y-2">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
          Closed-Loop Training Sync
        </p>
        <CardDescription className="text-text-primary">
          Full interactive Dashboard charts, meal history filters, and Smart Daily
          Insight are scheduled next in Issue #6.
        </CardDescription>
      </Card>

      <EmptyState
        icon={Utensils}
        title="Ready to log a meal?"
        description="Jump into the Dual-Mode Calorie Logger to test the App Shell navigation and preview flow."
        action={
          <Link href="/log" prefetch className={getButtonClassName({ variant: "primary" })}>
            Log Meal
          </Link>
        }
      />
    </div>
  );
}
