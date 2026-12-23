"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Card, InlineErrorBanner } from "@/components/ui";

type AuthShellProps = {
  title: string;
  subtitle: string;
  formError: string | null;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthShell({
  title,
  subtitle,
  formError,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="ambient-canvas relative flex min-h-dvh flex-col items-center justify-center bg-bg-canvas px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="absolute top-4 right-4">
        <ThemeToggle iconOnly />
      </div>

      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            prefetch
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-fg">
              <Flame className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-text-primary">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">{subtitle}</p>
        </div>

        <Card className="space-y-4">
          {formError ? <InlineErrorBanner message={formError} /> : null}
          {children}
        </Card>

        <div className="text-center text-xs text-text-secondary">{footer}</div>
      </div>
    </main>
  );
}
