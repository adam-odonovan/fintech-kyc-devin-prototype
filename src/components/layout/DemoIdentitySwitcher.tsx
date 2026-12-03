"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { ROLE_LABELS, type Employee } from "@/core/identity/types";
import { apiRequest, ApiError } from "@/components/api-client";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";

/** Clearly labeled stand-in for corporate SSO: pick which fictional employee to act as. */
export function DemoIdentitySwitcher({ actor, employees }: { actor: Employee; employees: Employee[] }) {
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  async function switchTo(employeeId: string) {
    setBusy(true);
    try {
      const { employee } = await apiRequest<{ employee: Employee }>("/api/session", { body: { employeeId } });
      startTransition(() => router.refresh());
      toast({ tone: "info", message: `Now acting as ${employee.name} (${ROLE_LABELS[employee.role]}).` });
    } catch (e) {
      toast({ tone: "error", message: e instanceof ApiError ? e.message : "Could not switch user." });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await apiRequest("/api/session", { method: "DELETE" }).catch(() => {});
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-amber-300/60 bg-navy-800/70 px-3 py-1.5">
      <label htmlFor={id} className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
        Demo user
      </label>
      <select
        id={id}
        data-testid="demo-user-select"
        value={actor.id}
        disabled={busy || pending}
        onChange={(e) => switchTo(e.target.value)}
        className="h-8 rounded-md border border-navy-600 bg-navy-900 pl-2 pr-8 text-sm text-white focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-400/40"
      >
        {employees.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name} — {ROLE_LABELS[e.role]}
          </option>
        ))}
      </select>
      {(busy || pending) && <Spinner className="h-4 w-4 text-teal-300" />}
      <button type="button" onClick={signOut} className="rounded px-1.5 text-xs text-navy-200 underline-offset-2 hover:text-white hover:underline">
        Sign out
      </button>
    </div>
  );
}
