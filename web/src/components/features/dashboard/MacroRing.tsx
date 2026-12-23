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
      textClass: "text-macro-protein",
    },
    {
      label: "Carbs",
      consumed: carbsG,
      target: carbsTargetG,
      tone: "carbs",
      textClass: "text-macro-carbs",
    },
    {
      label: "Fat",
      consumed: fatG,
      target: fatTargetG,
      tone: "fat",
      textClass: "text-macro-fat",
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
              <span className={`text-xs font-semibold ${macro.textClass}`}>
                {macro.label}
              </span>
              <span className="font-mono text-[11px] text-text-muted tabular-nums">
                {pct}%
              </span>
            </div>

            <ProgressBar
              value={macro.consumed}
              max={macro.target}
              tone={macro.tone}
            />

            <div className="flex items-baseline justify-between gap-2 font-mono text-[11px] tabular-nums">
              <span className="font-semibold text-text-primary">
                {macro.consumed}g
                <span className="font-normal text-text-muted">
                  {" "}
                  / {macro.target}g
                </span>
              </span>
              <span
                className={
                  remaining <= 0 ? "text-status-success" : "text-text-muted"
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
