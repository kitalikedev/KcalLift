import { cn } from "@/lib/cn";

export type KcalLiftLogoProps = {
  size?: number;
  tone?: "auto" | "dark";
  className?: string;
  decorative?: boolean;
};

const START_ROTATE_DEG = 154;
const ARC_CX = 64;
const ARC_CY = 68;

export function KcalLiftLogo({
  size = 32,
  tone = "auto",
  className,
  decorative = true,
}: KcalLiftLogoProps) {
  const isDark = tone === "dark";
  const ring1 = isDark ? "#6D5EF8" : "var(--color-macro-protein)";
  const ring2 = isDark ? "#E2E4F0" : "var(--color-macro-carbs)";
  const ring3 = isDark ? "#7C819A" : "var(--color-macro-fat)";
  const trackColor = isDark ? "#FFFFFF" : "var(--color-border-strong)";
  const trackOpacities = isDark
    ? ([0.11, 0.09, 0.07] as const)
    : ([0.42, 0.34, 0.26] as const);
  const plateFill = isDark ? "#F4F5FA" : "var(--color-text-primary)";
  const shaftFill = isDark ? "#ABA2FF" : "var(--color-accent-text)";

  const a11yProps = decorative
    ? { "aria-hidden": true as const, focusable: "false" as const }
    : { role: "img" as const, "aria-label": "KcalLift" };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      {...a11yProps}
    >
      {/* Outer ring (Crisp Violet — 42%) */}
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={50}
        fill="none"
        stroke={trackColor}
        strokeOpacity={trackOpacities[0]}
        strokeWidth={8.5}
        strokeLinecap="round"
        strokeDasharray="202.46 314.16"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={50}
        fill="none"
        stroke={ring1}
        strokeWidth={8.5}
        strokeLinecap="round"
        strokeDasharray="85.03 314.16"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />

      {/* Middle ring (Neutral Ink / Studio White — 64%) */}
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={38.5}
        fill="none"
        stroke={trackColor}
        strokeOpacity={trackOpacities[1]}
        strokeWidth={7.2}
        strokeLinecap="round"
        strokeDasharray="155.89 241.90"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={38.5}
        fill="none"
        stroke={ring2}
        strokeWidth={7.2}
        strokeLinecap="round"
        strokeDasharray="99.77 241.90"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />

      {/* Inner ring (Muted Slate — 35%) */}
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={28.5}
        fill="none"
        stroke={trackColor}
        strokeOpacity={trackOpacities[2]}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray="115.40 179.07"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />
      <circle
        cx={ARC_CX}
        cy={ARC_CY}
        r={28.5}
        fill="none"
        stroke={ring3}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray="40.39 179.07"
        transform={`rotate(${START_ROTATE_DEG} ${ARC_CX} ${ARC_CY})`}
      />

      {/* Kinetic Lift dumbbell (-35deg) */}
      <g transform="rotate(-35 64 69)">
        <rect x={54} y={66.5} width={20} height={5} rx={2.5} fill={shaftFill} />
        <rect x={50.5} y={58} width={5.5} height={22} rx={2.75} fill={plateFill} />
        <rect x={72} y={58} width={5.5} height={22} rx={2.75} fill={plateFill} />
        <rect x={44.5} y={61.5} width={4.5} height={15} rx={2.25} fill={plateFill} />
        <rect x={79} y={61.5} width={4.5} height={15} rx={2.25} fill={plateFill} />
      </g>
    </svg>
  );
}
