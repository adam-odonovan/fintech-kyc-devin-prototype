"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Role } from "@/core/identity/types";
import { CASE_STATUSES, RISK_LEVELS, RISK_LABELS, STATUS_LABELS } from "@/kyc/domain/types";
import { Button, Field, Input, Select, Spinner } from "@/components/ui";

export interface ReviewerOption {
  id: string;
  name: string;
}

export function QueueFilters({ role, reviewers }: { role: Role; reviewers: ReviewerOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  // Always read the latest URL params so debounced search never overwrites newer filters.
  const paramsRef = useRef(params);
  paramsRef.current = params;

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(paramsRef.current.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    startTransition(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  }

  // Keep the search box in sync when the URL changes elsewhere (shortcuts, back/forward).
  const urlQ = params.get("q") ?? "";
  const qRef = useRef(q);
  qRef.current = q;
  useEffect(() => {
    if (urlQ !== qRef.current.trim()) setQ(urlQ);
  }, [urlQ]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (q.trim() !== (paramsRef.current.get("q") ?? "")) update({ q: q.trim() });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Unknown or inapplicable values are ignored by the server, so show them as "Anyone".
  const assigneeParam = params.get("assignee") ?? "";
  const assigneeValue =
    assigneeParam === "unassigned" || (assigneeParam === "me" && role === "REVIEWER") || reviewers.some((r) => r.id === assigneeParam)
      ? assigneeParam
      : "";

  const hasFilters = ["q", "status", "risk", "assignee"].some((k) => params.get(k));

  return (
    <form
      role="search"
      aria-label="Filter cases"
      onSubmit={(e) => {
        e.preventDefault();
        update({ q: q.trim() });
      }}
      className="grid gap-3 border-b border-slate-100 dark:border-navy-800 px-5 py-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end"
    >
      <Field label="Search" htmlFor="filter-q">
        <Input id="filter-q" type="search" maxLength={100} placeholder="Case ID or customer name" value={q} onChange={(e) => setQ(e.target.value)} />
      </Field>
      <Field label="Status" htmlFor="filter-status">
        <Select id="filter-status" value={params.get("status") ?? ""} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All statuses</option>
          {CASE_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </Select>
      </Field>
      <Field label="Risk" htmlFor="filter-risk">
        <Select id="filter-risk" value={params.get("risk") ?? ""} onChange={(e) => update({ risk: e.target.value })}>
          <option value="">All risk levels</option>
          {RISK_LEVELS.map((r) => <option key={r} value={r}>{RISK_LABELS[r]}</option>)}
        </Select>
      </Field>
      <Field label="Assignment" htmlFor="filter-assignee">
        <Select id="filter-assignee" value={assigneeValue} onChange={(e) => update({ assignee: e.target.value })}>
          <option value="">Anyone</option>
          {role === "REVIEWER" && <option value="me">Assigned to me</option>}
          <option value="unassigned">Unassigned</option>
          {reviewers.length > 0 && (
            <optgroup label="Reviewer">
              {reviewers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </optgroup>
          )}
        </Select>
      </Field>
      <div className="flex h-10 items-center gap-2">
        {pending && <Spinner className="h-4 w-4 text-teal-600 dark:text-teal-300" label="Updating" />}
        {hasFilters && !pending && (
          <Button variant="ghost" size="sm" onClick={() => { setQ(""); startTransition(() => router.replace(pathname, { scroll: false })); }}>
            Clear filters
          </Button>
        )}
      </div>
    </form>
  );
}
