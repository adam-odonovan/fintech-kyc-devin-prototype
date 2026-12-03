"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Employee } from "@/core/identity/types";
import { apiRequest, ApiError } from "@/components/api-client";
import { RoleBadge } from "@/components/kyc/badges";
import { ROLE_DESCRIPTIONS } from "@/components/kyc/roles";
import { Alert, Spinner } from "@/components/ui";

export function SignInChooser({ employees }: { employees: Employee[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await apiRequest("/api/session", { body: { employeeId: id } });
      router.push("/cases");
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Sign-in failed.");
      setBusyId(null);
    }
  }

  return (
    <>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {employees.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => choose(e.id)}
              disabled={busyId !== null}
              data-testid={`sign-in-${e.id}`}
              className="flex h-full w-full flex-col items-start gap-2 rounded-lg border border-slate-200 dark:border-navy-700 p-4 text-left transition hover:border-teal-400 hover:bg-teal-50/40 dark:hover:bg-teal-400/5 disabled:opacity-60"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="font-semibold text-navy-900 dark:text-white">{e.name}</span>
                {busyId === e.id ? <Spinner className="h-4 w-4 text-teal-600 dark:text-teal-300" /> : <RoleBadge role={e.role} />}
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300">{e.title}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{ROLE_DESCRIPTIONS[e.role]}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
