"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 pb-[max(3rem,env(safe-area-inset-bottom))]">
      <section
        role="alert"
        aria-labelledby="error-heading"
        className="w-full max-w-md rounded-xl border border-border-subtle bg-bg-surface p-6 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-status-danger">
            <AlertTriangle
              className="h-5 w-5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
          <span className="rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1 font-mono text-xs font-medium text-status-danger tabular-nums">
            HTTP 500
          </span>
        </div>

        <h1
          id="error-heading"
          className="mt-5 text-2xl font-bold tracking-tight text-text-primary"
        >
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          We hit an unexpected issue while loading this view. Your logged data is safe — try
          reloading the view or return to your dashboard.
        </p>

        {error.digest ? (
          <p className="mt-4 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 font-mono text-xs text-text-muted tabular-nums">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/dashboard"
            prefetch
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-bg-elevated px-4 text-sm font-medium text-text-primary transition-colors hover:border-border-strong"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
