import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getContainer } from "@/server/container";
import { requirePageActor } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const actor = await requirePageActor();
  const employees = await getContainer().directory.listEmployees();
  return (
    <AppShell actor={actor} employees={employees}>
      {children}
    </AppShell>
  );
}
