import { Dumbbell } from "lucide-react";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ProgressBar,
} from "@/components/ui";

export default function WorkoutsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Workouts
          </h1>
          <p className="text-sm text-text-secondary">
            Adaptive training split recommendations and dynamic exercise library.
          </p>
        </div>
        <Badge tone="accent" mono>
          Match 96/100
        </Badge>
      </div>

      <Card className="space-y-4">
        <CardHeader>
          <div>
            <CardTitle>Upper / Lower 4-Day Split</CardTitle>
            <CardDescription>
              Interactive session tracking and dynamic library filters ship in Issue #8.
            </CardDescription>
          </div>
          <Badge tone="success" mono>
            2/4 Done
          </Badge>
        </CardHeader>
        <ProgressBar
          value={2}
          max={4}
          tone="success"
          label="Weekly Consistency"
          valueLabel="50%"
        />
      </Card>

      <EmptyState
        icon={Dumbbell}
        title="Exercise Library Filters"
        description="Search exercises by keyword, muscle group, equipment, and difficulty once Sprint 2 Issue #8 is wired."
      />
    </div>
  );
}
