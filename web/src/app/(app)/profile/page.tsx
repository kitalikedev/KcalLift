"use client";

import { CheckCircle2, LogOut } from "lucide-react";
import { ProfileMetricsForm } from "@/components/features/profile/ProfileMetricsForm";
import { WeightCheckInCard } from "@/components/features/profile/WeightCheckInCard";
import { Button, InlineErrorBanner, ProfileSkeleton } from "@/components/ui";
import { useProfile } from "@/hooks/useProfile";
import { formatNumber } from "@/lib/format";

export default function ProfilePage() {
  const {
    profile,
    weights,
    weightKg,
    setWeightKg,
    weightNote,
    setWeightNote,
    isLoading,
    isSavingProfile,
    isLoggingWeight,
    error,
    statusMessage,
    targetDelta,
    reload,
    updateField,
    saveProfile,
    logWeight,
    logout,
  } = useProfile();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Profile &amp; Targets
          </h1>
          <p className="text-sm text-text-secondary">
            Log daily weight check-ins and recalculate BMR, TDEE, and macro splits.
          </p>
        </div>

        <Button variant="secondary" onClick={() => void logout()}>
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          Sign out
        </Button>
      </div>

      {error ? <InlineErrorBanner message={error} onRetry={reload} /> : null}

      {statusMessage ? (
        <div
          role="status"
          className="glass-surface animate-fade-slide-up flex flex-col gap-1.5 rounded-xl border-status-success/45 px-4 py-3 text-xs text-status-success"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="font-medium">{statusMessage}</span>
          </div>
          {targetDelta ? (
            <p className="pl-6 text-[11px] font-medium text-text-secondary tabular-nums">
              TDEE {formatNumber(targetDelta.prevTdee)} &rarr;{" "}
              <span className="text-text-primary">
                {formatNumber(targetDelta.nextTdee)} kcal
              </span>{" "}
              &bull; Target {formatNumber(targetDelta.prevCalories)} &rarr;{" "}
              <span className="font-semibold text-accent-text">
                {formatNumber(targetDelta.nextCalories)} kcal
              </span>
            </p>
          ) : null}
        </div>
      ) : null}

      {isLoading || !profile ? (
        <ProfileSkeleton />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <WeightCheckInCard
              currentWeightKg={profile.current_weight_kg}
              weightKg={weightKg}
              weightNote={weightNote}
              weights={weights}
              isLoggingWeight={isLoggingWeight}
              onWeightChange={setWeightKg}
              onNoteChange={setWeightNote}
              onLogWeight={() => void logWeight()}
            />
          </div>
          <div className="lg:col-span-7">
            <ProfileMetricsForm
              profile={profile}
              isSavingProfile={isSavingProfile}
              onUpdateField={updateField}
              onSaveProfile={() => void saveProfile()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
