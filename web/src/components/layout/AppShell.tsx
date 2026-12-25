"use client";

import type { ReactNode } from "react";
import Image from "next/image";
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
  const isHome = pathname === "/dashboard";

  return (
    <div className="ambient-canvas relative flex min-h-dvh w-full overflow-x-clip bg-bg-canvas text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-fg"
      >
        Skip to main content
      </a>

      {/* Recessed Studio Backdrop strictly on User Home (/dashboard) */}
      {isHome ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <Image
            src="/images/studio-backdrop.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="backdrop-photo-layer object-cover object-[56%_18%]"
          />
          <div className="backdrop-scrim-layer absolute inset-0" />
        </div>
      ) : null}

      {/* Detached Floating Dark Glass Slim Icon Rail (>= 768px) */}
      <aside
        aria-label="Primary navigation"
        className="glass-rail hidden md:sticky md:top-4 md:z-30 md:my-4 md:ml-4 md:flex md:h-[calc(100dvh-2rem)] md:w-[72px] md:shrink-0 md:flex-col md:items-center md:justify-between md:rounded-[26px] md:py-4"
      >
        <div className="flex flex-col items-center gap-5">
          <Link
            href="/dashboard"
            prefetch
            title="KcalLift Dashboard"
            aria-label="KcalLift Dashboard"
            className="pill-cta flex h-11 w-11 items-center justify-center rounded-[15px]"
          >
            <Flame className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </Link>

          <nav aria-label="Workspace sections" className="flex flex-col items-center gap-2.5">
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
                    "flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-150 ease-out active:scale-[0.96]",
                    active
                      ? "border-white bg-white text-[#5B4CE6] shadow-[0_6px_16px_rgba(0,0,0,0.26)]"
                      : "border-white/10 bg-white/8 text-[#B4B8CE] hover:border-white/25 hover:bg-white/14 hover:text-white",
                  )}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={1.85} aria-hidden="true" />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <ThemeToggle
            iconOnly
            className="rounded-full border-white/10 bg-white/8 text-[#B4B8CE] hover:border-white/25 hover:bg-white/14 hover:text-white"
          />
          <Link
            href="/"
            prefetch
            title="Back to Home"
            aria-label="Back to Home"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/8 text-[#B4B8CE] transition-colors hover:border-white/25 hover:bg-white/14 hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Desktop Floating Liquid Glass Top Telemetry Strip (>= 768px) */}
        <header className="glass-nav sticky top-4 z-20 mx-4 mt-4 hidden h-[60px] items-center justify-between gap-4 rounded-[22px] px-4 md:flex lg:px-5">
          <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto">
            <span className="text-[15px] font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
            <span className="h-4 w-px bg-border-strong" aria-hidden="true" />
            <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs tabular-nums">
              <span className="text-text-muted">Target</span>
              <span className="font-semibold text-text-primary">
                {profile ? `${formatNumber(profile.target_calories)} kcal` : "—"}
              </span>
              {profile ? (
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-text">
                  {profile.goal}
                </span>
              ) : null}
            </div>
            {profile ? (
              <div className="glass-pill hidden items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tabular-nums lg:inline-flex">
                <span className="text-accent-text">P {profile.target_protein_g}g</span>
                <span className="text-border-strong">&bull;</span>
                <span className="text-text-primary">C {profile.target_carbs_g}g</span>
                <span className="text-border-strong">&bull;</span>
                <span className="text-text-secondary">F {profile.target_fat_g}g</span>
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <DemoModeToggle compact />
            <ThemeToggle className="glass-pill rounded-full" />
            {pathname !== "/log" ? (
              <Link
                href="/log"
                prefetch
                className={getButtonClassName({
                  variant: "primary",
                  className: "rounded-full px-4 text-xs",
                })}
              >
                <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                Log Meal
              </Link>
            ) : null}
          </div>
        </header>

        {/* Mobile Liquid Glass Floating Top Header (< 768px) */}
        <header className="glass-nav sticky top-2.5 z-20 mx-3 mt-2.5 flex h-14 items-center justify-between rounded-full px-3 md:hidden">
          <Link
            href="/dashboard"
            prefetch
            className="flex min-h-11 items-center gap-2"
          >
            <span className="pill-cta flex h-8 w-8 items-center justify-center rounded-[10px]">
              <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight text-text-primary">
              KcalLift
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle iconOnly className="glass-pill rounded-full" />
            <DemoModeToggle compact className="px-3 text-[11px]" />
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:px-6 md:px-6 md:pt-7 md:pb-8 lg:px-7"
        >
          {demoMode ? (
            <div
              role="status"
              className="glass-surface animate-fade-slide-up mb-5 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-medium text-text-secondary"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-accent-text"
                strokeWidth={1.85}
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

      {/* Floating Liquid Glass Mobile Pill Dock (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="glass-rail fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-full p-1.5 md:hidden"
      >
        <div className="flex items-center justify-between gap-1">
          {APP_NAV_ITEMS.map(({ href, mobileLabel, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                aria-label={mobileLabel}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.96]",
                  active
                    ? "pill-cta flex-1 px-4"
                    : "min-w-12 text-[#B4B8CE] hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
                {active ? <span className="whitespace-nowrap">{mobileLabel}</span> : null}
              </Link>
            );
          })}
        </div>
      </nav>

      <ToastViewport />
    </div>
  );
}
