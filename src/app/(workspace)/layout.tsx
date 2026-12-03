import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getTheme } from "@/components/theme/server";
import { getContainer } from "@/server/container";
import { requirePageActor } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const actor = await requirePageActor();
  const [employees, theme] = await Promise.all([getContainer().directory.listEmployees(), getTheme()]);
  return (
    <AppShell actor={actor} employees={employees} theme={theme}>
      {children}
    </AppShell>
  );
}
