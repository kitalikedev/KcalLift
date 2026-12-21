import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";
import { Badge, Card, getButtonClassName } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 pb-[max(3rem,env(safe-area-inset-bottom))]">
      <Card
        aria-labelledby="not-found-heading"
        className="w-full max-w-md p-6 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary">
            <Compass className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <Badge tone="neutral" mono>
            HTTP 404
          </Badge>
        </div>

        <h1
          id="not-found-heading"
          className="mt-5 text-2xl font-bold tracking-tight text-text-primary"
        >
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          The page you are looking for does not exist or may have moved. Head back to your daily
          overview to keep tracking.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            prefetch
            className={getButtonClassName({ variant: "primary", className: "flex-1" })}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Back to Dashboard
          </Link>
          <Link
            href="/"
            prefetch
            className={getButtonClassName({ variant: "secondary" })}
          >
            <Home className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Home
          </Link>
        </div>
      </Card>
    </main>
  );
}
