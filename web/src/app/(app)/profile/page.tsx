import { Badge, Card, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui";

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Profile &amp; Targets
          </h1>
          <p className="text-sm text-text-secondary">
            Body metrics, daily weight check-ins, and TDEE recalculation.
          </p>
        </div>
        <Badge tone="neutral" mono>
          Cut (-400 kcal)
        </Badge>
      </div>

      <Card className="space-y-4">
        <CardHeader>
          <div>
            <CardTitle>Athlete Metrics</CardTitle>
            <CardDescription>
              Daily weight logs and TDEE recalculation controls ship in Issue #8.
            </CardDescription>
          </div>
        </CardHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Current Weight"
            defaultValue="74.5"
            unit="kg"
            numeric
            readOnly
          />
          <Input
            label="Daily Calorie Target"
            defaultValue="2250"
            unit="kcal"
            numeric
            readOnly
          />
        </div>
      </Card>
    </div>
  );
}
