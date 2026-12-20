"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Flame, LogOut } from "lucide-react";
import { DemoModeToggle } from "@/components/layout/DemoModeToggle";
import { APP_NAV_ITEMS } from "@/components/layout/navigation";
import { ToastViewport } from "@/components/ui";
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
    <div className="flex min-h-dvh w-full bg-bg-canvas text-text-primary">
      {/* Desktop Fixed Liquid Glass Sidebar (>= 768px) */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-white/10 md:bg-[#0D0D10]/85 md:p-4 md:backdrop-blur-xl"
      >
        <div className="space-y-6">
          <Link
            href="/dashboard"
            prefetch
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg shadow-sm">
              <Flame className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>

          <nav className="space-y-1.5">
            {APP_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm transition-all duration-150 ease-out active:scale-[0.98]",
                    active
                      ? "glass-pill border-accent/45 font-semibold text-accent"
                      : "border-transparent font-medium text-text-secondary hover:border-white/10 hover:bg-white/[0.04] hover:text-text-primary",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="glass-surface rounded-xl p-3.5 transition-all duration-200">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Daily Target
              </p>
              {profile ? (
                <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent">
                  {profile.goal}
                </span>
              ) : null}
            </div>
            <p className="mt-1 font-mono text-base font-bold text-text-primary tabular-nums">
              {profile ? formatNumber(profile.target_calories) : "—"}{" "}
              <span className="text-xs font-normal text-text-muted">kcal</span>
            </p>
            <p className="mt-1 font-mono text-[11px] text-text-secondary tabular-nums">
              {profile
                ? `P ${profile.target_protein_g}g • C ${profile.target_carbs_g}g • F ${profile.target_fat_g}g`
                : "Syncing targets..."}
            </p>
          </div>

          <DemoModeToggle />

          <Link
            href="/"
            prefetch
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-xs font-medium text-text-secondary transition-colors hover:bg-white/[0.04] hover:text-text-primary"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Liquid Glass Top Header (< 768px) */}
        <header className="glass-nav sticky top-0 z-20 flex h-14 items-center justify-between rounded-none border-x-0 border-t-0 border-b border-white/10 px-4 md:hidden">
          <Link
            href="/dashboard"
            prefetch
            className="flex min-h-11 items-center gap-2"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-fg">
              <Flame className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>
          <DemoModeToggle compact />
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:px-6 md:py-8 md:pb-8">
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

      {/* Floating Liquid Glass Mobile Dock (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="glass-nav fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-2xl p-1.5 md:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          {APP_NAV_ITEMS.map(({ href, mobileLabel, icon: Icon, isPrimaryCta }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-all duration-150 ease-out active:scale-[0.96]",
                  isPrimaryCta
                    ? "bg-accent font-semibold text-accent-fg hover:bg-accent-hover"
                    : active
                      ? "bg-white/10 font-semibold text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-text-secondary hover:text-text-primary",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
