import Link from "next/link";
import type { Employee } from "@/core/identity/types";
import type { CaseSummary } from "@/kyc/service/kyc-service";
import { cn } from "@/components/ui";
import { formatDate } from "@/components/format";
import { RiskBadge, StatusBadge } from "./badges";
import { nextActionFor } from "./next-action";

export function CaseTable({ cases, actor }: { cases: CaseSummary[]; actor: Employee }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm" data-testid="case-table">
        <caption className="sr-only">KYC cases</caption>
        <thead className="bg-slate-50 dark:bg-navy-950/40 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <tr>
            <th scope="col" className="px-5 py-3">Case</th>
            <th scope="col" className="px-3 py-3">Risk</th>
            <th scope="col" className="px-3 py-3">Status</th>
            <th scope="col" className="px-3 py-3">Assigned to</th>
            <th scope="col" className="hidden px-3 py-3 lg:table-cell">Submitted</th>
            <th scope="col" className="px-5 py-3">Next action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
          {cases.map((c) => {
            const next = nextActionFor(actor, c);
            return (
              <tr key={c.id} className="group relative hover:bg-navy-50/50 dark:hover:bg-navy-800/40" data-testid={`case-row-${c.id}`}>
                <td className="px-5 py-3">
                  <Link href={`/cases/${c.id}`} className="block rounded after:absolute after:inset-0 after:content-['']">
                    <span className="font-medium text-navy-900 dark:text-white group-hover:underline">{c.customerName}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                      {c.id} · {c.customerType === "BUSINESS" ? "Business" : "Individual"} · {c.country}
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-3"><RiskBadge risk={c.riskLevel} score={c.riskScore} /></td>
                <td className="px-3 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                  {c.assigneeName ? (
                    <span className={cn(c.assigneeId === actor.id && "font-semibold text-teal-800 dark:text-teal-300")}>
                      {c.assigneeName}{c.assigneeId === actor.id && " (you)"}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">Unassigned</span>
                  )}
                </td>
                <td className="hidden whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-300 lg:table-cell">{formatDate(c.submittedAt)}</td>
                <td className="px-5 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 whitespace-nowrap text-sm",
                      next.tone === "action" && "font-semibold text-teal-700 dark:text-teal-300",
                      next.tone === "waiting" && "text-slate-600 dark:text-slate-300",
                      next.tone === "done" && "text-slate-400 dark:text-slate-500",
                    )}
                  >
                    {next.label}
                    {next.tone === "action" && <span aria-hidden="true">→</span>}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
