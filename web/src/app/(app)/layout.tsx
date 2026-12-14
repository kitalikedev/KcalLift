import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function AppGroupLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return <AppShell>{children}</AppShell>;
}
