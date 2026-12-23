import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-lg bg-bg-elevated motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "surface-card space-y-3 rounded-xl border border-border-subtle bg-bg-surface p-5",
        className,
      )}
    >
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-2 w-full rounded-full" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="surface-card space-y-5 rounded-xl border border-border-subtle bg-bg-surface p-6">
          <Skeleton className="mx-auto h-36 w-64 rounded-t-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        </div>
        <SkeletonCard />
        <SkeletonCard className="h-52" />
      </div>
      <div className="space-y-4 lg:col-span-5">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

export function WorkoutsSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <SkeletonCard className="h-40" />
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-11 w-28" />
      </div>
      <SkeletonCard className="h-64" />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-12">
      <SkeletonCard className="h-80 lg:col-span-5" />
      <SkeletonCard className="h-80 lg:col-span-7" />
    </div>
  );
}
