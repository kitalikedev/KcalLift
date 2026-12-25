"use client";

import { ProgressBar, type ProgressTone } from "@/components/ui";

type MacroRingProps = {
  proteinG: number;
  proteinTargetG: number;
  carbsG: number;
  carbsTargetG: number;
  fatG: number;
  fatTargetG: number;
};

type MacroItem = {
  label: string;
  consumed: number;
  target: number;
  tone: ProgressTone;
  dotClass: string;
  textClass: string;
};

export function MacroRing({
  proteinG,
  proteinTargetG,
  carbsG,
  carbsTargetG,
  fatG,
  fatTargetG,
}: MacroRingProps) {
  const macros: readonly MacroItem[] = [
    {
      label: "Protein",
      consumed: proteinG,
      target: proteinTargetG,
      tone: "protein",
      dotClass: "bg-macro-protein",
      textClass: "text-accent-text",
    },
    {
      label: "Carbs",
      consumed: carbsG,
      target: carbsTargetG,
      tone: "carbs",
      dotClass: "bg-macro-carbs",
      textClass: "text-text-primary",
    },
    {
      label: "Fat",
      consumed: fatG,
      target: fatTargetG,
      tone: "fat",
      dotClass: "bg-macro-fat",
      textClass: "text-text-secondary",
    },
  ];

  return (
    <div
      className="grid gap-4 sm:grid-cols-3"
      role="region"
      aria-label={`Macro progress: Protein ${proteinG}g of ${proteinTargetG}g, Carbs ${carbsG}g of ${carbsTargetG}g, Fat ${fatG}g of ${fatTargetG}g`}
    >
      {macros.map((macro) => {
        const pct = Math.round((macro.consumed / Math.max(1, macro.target)) * 100);
        const remaining = macro.target - macro.consumed;

        return (
          <div key={macro.label} className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${macro.textClass}`}>
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${macro.dotClass}`} />
                {macro.label}
              </span>
              <span className="text-[11px] font-semibold text-text-secondary tabular-nums">
                {pct}%
              </span>
            </div>

            <ProgressBar
              value={macro.consumed}
              max={macro.target}
              tone={macro.tone}
            />

            <div className="flex items-baseline justify-between gap-2 text-[11px] tabular-nums">
              <span className="font-bold text-text-primary">
                {macro.consumed}g
                <span className="font-medium text-text-secondary">
                  {" "}
                  / {macro.target}g
                </span>
              </span>
              <span
                className={
                  remaining <= 0
                    ? "font-semibold text-status-success"
                    : "font-medium text-text-secondary"
                }
              >
                {remaining <= 0 ? "Hit" : `${remaining}g left`}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
