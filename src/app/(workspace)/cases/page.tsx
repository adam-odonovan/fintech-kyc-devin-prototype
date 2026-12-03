import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { Card, EmptyState, PageHeader, cn } from "@/components/ui";
import { CaseTable } from "@/components/kyc/CaseTable";
import { QueueFilters } from "@/components/kyc/QueueFilters";
import { CASE_STATUSES, RISK_LEVELS } from "@/kyc/domain/types";
import { isFinal } from "@/kyc/domain/workflow";
import { getContainer } from "@/server/container";
import { requirePageActor } from "@/server/session";

export const dynamic = "force-dynamic";

const MAX_SEARCH_LENGTH = 100;

const filtersSchema = z.object({
  q: z.string().transform((s) => s.slice(0, MAX_SEARCH_LENGTH)).optional().catch(undefined),
  status: z.enum(CASE_STATUSES).optional().catch(undefined),
  risk: z.enum(RISK_LEVELS).optional().catch(undefined),
  assignee: z.string().max(64).optional().catch(undefined),
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CaseQueuePage({ searchParams }: { searchParams: SearchParams }) {
  const actor = await requirePageActor();
  const raw = await searchParams;
  const f = filtersSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v || undefined])));
  const { kyc } = getContainer();

  const [assigneeId, reviewers] = await Promise.all([
    kyc.resolveAssigneeFilter(actor, f.assignee),
    kyc.listAssignableReviewers(actor),
  ]);
  const [cases, all] = await Promise.all([
    kyc.listCases(actor, { search: f.q, status: f.status, risk: f.risk, assigneeId }),
    kyc.listCases(actor),
  ]);

  const open = all.filter((c) => !isFinal(c.status));
  const pending = open.filter((c) => c.status === "PENDING");
  const stats = [
    { label: "Pending review", value: pending.length, href: "/cases?status=PENDING" },
    { label: "High risk pending", value: pending.filter((c) => c.riskLevel === "HIGH").length, href: "/cases?risk=HIGH&status=PENDING" },
    { label: "Escalated", value: all.filter((c) => c.status === "ESCALATED").length, href: "/cases?status=ESCALATED" },
    actor.role === "REVIEWER"
      ? { label: "Assigned to me", value: open.filter((c) => c.assigneeId === actor.id && c.status === "PENDING").length, href: "/cases?assignee=me&status=PENDING", highlight: true }
      : { label: "Awaiting assignment", value: open.filter((c) => c.status === "PENDING" && !c.assigneeId).length, href: "/cases?assignee=unassigned&status=PENDING", highlight: actor.role === "ADMIN" },
  ];

  return (
    <>
      <PageHeader
        title="Case queue"
        description="Search and filter KYC cases. Open, high-risk work is listed first."
      />
      <nav aria-label="Quick filters" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={cn(
              "rounded-lg border bg-white dark:bg-navy-900 px-4 py-3 shadow-card transition hover:border-teal-400",
              "highlight" in s && s.highlight ? "border-teal-300 dark:border-teal-500/60" : "border-slate-200 dark:border-navy-700",
            )}
          >
            <span className="block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{s.label}</span>
            <span className="mt-1 block text-2xl font-semibold text-navy-900 dark:text-white">{s.value}</span>
          </Link>
        ))}
      </nav>
      <Card>
        <Suspense>
          <QueueFilters role={actor.role} reviewers={reviewers.map((r) => ({ id: r.id, name: r.name }))} />
        </Suspense>
        <div className="flex items-center justify-between px-5 py-2 text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
          <span data-testid="result-count">{cases.length} of {all.length} cases</span>
        </div>
        {cases.length ? (
          <CaseTable cases={cases} actor={actor} />
        ) : (
          <EmptyState title="No cases match these filters">Try a different search term or clear the filters.</EmptyState>
        )}
      </Card>
    </>
  );
}
