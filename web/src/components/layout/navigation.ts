import { Calendar, Camera, Dumbbell, User, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: "/dashboard" | "/log" | "/workouts" | "/profile";
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  isPrimaryCta?: boolean;
};

export const APP_NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/dashboard",
    label: "Today",
    mobileLabel: "Today",
    icon: Calendar,
  },
  {
    href: "/log",
    label: "Log Meal",
    mobileLabel: "Log Meal",
    icon: Camera,
    isPrimaryCta: true,
  },
  {
    href: "/workouts",
    label: "Workouts",
    mobileLabel: "Workouts",
    icon: Dumbbell,
  },
  {
    href: "/profile",
    label: "Profile",
    mobileLabel: "Profile",
    icon: User,
  },
] as const;
