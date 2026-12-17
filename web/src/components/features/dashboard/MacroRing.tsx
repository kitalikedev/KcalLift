"use client";

type MacroRingProps = {
  proteinG: number;
  proteinTargetG: number;
  carbsG: number;
  carbsTargetG: number;
  fatG: number;
  fatTargetG: number;
};

export function MacroRing({
  proteinG,
  proteinTargetG,
  carbsG,
  carbsTargetG,
  fatG,
  fatTargetG,
}: MacroRingProps) {
  const totalGrams = Math.max(1, proteinG + carbsG + fatG);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  const pDash = (proteinG / totalGrams) * circumference;
  const cDash = (carbsG / totalGrams) * circumference;
  const fDash = (fatG / totalGrams) * circumference;

  const pPct = Math.round((proteinG / Math.max(1, proteinTargetG)) * 100);
  const cPct = Math.round((carbsG / Math.max(1, carbsTargetG)) * 100);
  const fPct = Math.round((fatG / Math.max(1, fatTargetG)) * 100);

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-24 w-24 shrink-0">
        <svg
          viewBox="0 0 100 100"
          className="h-24 w-24 -rotate-90"
          role="img"
          aria-label={`Macro split: Protein ${proteinG}g, Carbs ${carbsG}g, Fat ${fatG}g`}
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#27272A"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="10"
            strokeDasharray={`${pDash} ${circumference}`}
            strokeDashoffset={0}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#FBBF24"
            strokeWidth="10"
            strokeDasharray={`${cDash} ${circumference}`}
            strokeDashoffset={-pDash}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#FB7185"
            strokeWidth="10"
            strokeDasharray={`${fDash} ${circumference}`}
            strokeDashoffset={-(pDash + cDash)}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xs font-bold text-text-primary tabular-nums">
            {proteinG + carbsG + fatG}g
          </span>
          <span className="text-[10px] text-text-muted">Macros</span>
        </div>
      </div>

      <div className="space-y-1.5 font-mono text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-macro-protein">P {proteinG}g</span>
          <span className="text-text-muted">
            / {proteinTargetG}g ({pPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-macro-carbs">C {carbsG}g</span>
          <span className="text-text-muted">
            / {carbsTargetG}g ({cPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-macro-fat">F {fatG}g</span>
          <span className="text-text-muted">
            / {fatTargetG}g ({fPct}%)
          </span>
        </div>
      </div>
    </div>
  );
}
