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
        "space-y-3 rounded-xl border border-border-subtle bg-bg-surface p-5",
        className,
      )}
    >
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-2 w-full rounded-full" />
    </div>
  );
}
