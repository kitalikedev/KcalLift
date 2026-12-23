"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Flame, LogOut, Plus } from "lucide-react";
import { DemoModeToggle } from "@/components/layout/DemoModeToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { APP_NAV_ITEMS } from "@/components/layout/navigation";
import { ToastViewport, getButtonClassName } from "@/components/ui";
import { useDemoMode } from "@/hooks/useDemoMode";
import { useProfileTargets } from "@/hooks/useProfileTargets";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { demoMode } = useDemoMode();
  const { profile } = useProfileTargets();

  return (
    <div className="ambient-canvas flex min-h-dvh w-full bg-bg-canvas text-text-primary">
      {/* Desktop Slim Icon Rail (>= 768px) */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:sticky md:top-0 md:z-30 md:flex md:h-dvh md:w-[72px] md:shrink-0 md:flex-col md:items-center md:justify-between md:border-r md:border-border-subtle md:bg-bg-surface/90 md:py-4 md:backdrop-blur-xl"
      >
        <div className="flex flex-col items-center gap-6">
          <Link
            href="/dashboard"
            prefetch
            title="KcalLift Dashboard"
            aria-label="KcalLift Dashboard"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-fg transition-transform duration-150 hover:bg-accent-hover active:scale-[0.96]"
          >
            <Flame className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
          </Link>

          <nav className="flex flex-col items-center gap-2">
            {APP_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch
                  title={label}
                  aria-label={label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-150 ease-out active:scale-[0.96]",
                    active
                      ? "border-accent bg-accent text-accent-fg"
                      : "border-transparent text-text-secondary hover:border-border-subtle hover:bg-bg-elevated hover:text-text-primary",
                  )}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <ThemeToggle iconOnly />
          <Link
            href="/"
            prefetch
            title="Back to Home"
            aria-label="Back to Home"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-text-secondary transition-colors hover:border-border-subtle hover:bg-bg-elevated hover:text-text-primary"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Top Telemetry KPI Strip (>= 768px) */}
        <header className="glass-nav sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 rounded-none border-x-0 border-t-0 px-6 md:flex lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto">
            <span className="text-sm font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
            <span className="h-4 w-px bg-border-subtle" aria-hidden="true" />
            <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-elevated/80 px-3 py-1.5 font-mono text-xs tabular-nums">
              <span className="text-text-muted">Target</span>
              <span className="font-semibold text-text-primary">
                {profile ? `${formatNumber(profile.target_calories)} kcal` : "—"}
              </span>
              {profile ? (
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-accent-text">
                  {profile.goal}
                </span>
              ) : null}
            </div>
            {profile ? (
              <div className="hidden items-center gap-2.5 rounded-full border border-border-subtle bg-bg-elevated/80 px-3 py-1.5 font-mono text-xs tabular-nums lg:inline-flex">
                <span className="text-macro-protein">P {profile.target_protein_g}g</span>
                <span className="text-border-strong">&bull;</span>
                <span className="text-macro-carbs">C {profile.target_carbs_g}g</span>
                <span className="text-border-strong">&bull;</span>
                <span className="text-macro-fat">F {profile.target_fat_g}g</span>
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <DemoModeToggle compact />
            <ThemeToggle />
            {pathname !== "/log" ? (
              <Link
                href="/log"
                prefetch
                className={getButtonClassName({
                  variant: "primary",
                  className: "rounded-full px-4 text-xs",
                })}
              >
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Log Meal
              </Link>
            ) : null}
          </div>
        </header>

        {/* Mobile Liquid Glass Top Header (< 768px) */}
        <header className="glass-nav sticky top-0 z-20 flex h-14 items-center justify-between rounded-none border-x-0 border-t-0 px-4 md:hidden">
          <Link
            href="/dashboard"
            prefetch
            className="flex min-h-11 items-center gap-2"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
              <Flame className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle iconOnly />
            <DemoModeToggle compact />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:px-6 md:px-8 md:py-7 md:pb-8">
          {demoMode ? (
            <div
              role="status"
              className="glass-surface animate-fade-slide-up mb-5 flex items-center gap-2.5 rounded-xl border-status-warning/45 px-4 py-3 text-xs text-status-warning"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                Demo Mode active &mdash; using reference nutrition and workout fixtures locally.
              </span>
            </div>
          ) : null}

          {children}
        </main>
      </div>

      {/* Floating Mobile Bottom Dock (< 768px) with Centered Violet Scan/Log Focal Action */}
      <nav
        aria-label="Mobile navigation"
        className="glass-nav fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-2xl p-1.5 md:hidden"
      >
        <div className="grid grid-cols-4 items-center gap-1">
          {APP_NAV_ITEMS.map(({ href, mobileLabel, icon: Icon, isPrimaryCta }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-all duration-150 ease-out active:scale-[0.96]",
                  isPrimaryCta
                    ? cn(
                        "bg-accent font-semibold text-accent-fg hover:bg-accent-hover",
                        active && "ring-2 ring-accent-text ring-offset-2 ring-offset-bg-canvas",
                      )
                    : active
                      ? "bg-accent/15 font-semibold text-accent-text"
                      : "text-text-secondary hover:text-text-primary",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                <span>{mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ToastViewport />
    </div>
  );
}
