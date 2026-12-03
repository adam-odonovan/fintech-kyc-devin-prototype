import { ROLE_LABELS } from "@/core/identity/types";
import { AUDIT_ACTION_LABELS, STATUS_LABELS, type AuditAction, type AuditEvent } from "@/kyc/domain/types";
import { cn } from "@/components/ui";
import { formatDateTime } from "@/components/format";

const DOT: Record<AuditAction, string> = {
  CASE_CREATED: "bg-slate-400 dark:bg-slate-500",
  ASSIGNED: "bg-navy-500",
  APPROVED: "bg-teal-500",
  REJECTED: "bg-red-600",
  ESCALATED: "bg-amber-500",
};

export function AuditTimeline({ events }: { events: AuditEvent[] }) {
  const ordered = [...events].reverse();
  return (
    <ol className="relative space-y-5" data-testid="audit-history">
      {ordered.map((e, i) => (
        <li key={e.id} className="relative pl-7" data-testid="audit-event">
          {i < ordered.length - 1 && <span aria-hidden="true" className="absolute left-[7px] top-4 h-[calc(100%+0.5rem)] w-px bg-slate-200 dark:bg-navy-700" />}
          <span aria-hidden="true" className={cn("absolute left-0 top-1.5 h-[15px] w-[15px] rounded-full ring-4 ring-white dark:ring-navy-900", DOT[e.action])} />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-sm text-slate-900 dark:text-slate-100">
              <span className="font-semibold">{AUDIT_ACTION_LABELS[e.action]}</span>
              <span className="text-slate-600 dark:text-slate-300"> by {e.actorName}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400"> · {e.actorRole === "SYSTEM" ? "System" : ROLE_LABELS[e.actorRole]}</span>
            </p>
            <time dateTime={e.occurredAt} className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(e.occurredAt)}</time>
          </div>
          {e.action === "ASSIGNED" ? (
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {e.details.fromAssigneeName ? `${e.details.fromAssigneeName} → ` : "Assigned to "}
              <span className="font-medium text-slate-800 dark:text-slate-200">{e.details.toAssigneeName}</span>
            </p>
          ) : e.fromStatus && e.toStatus && e.fromStatus !== e.toStatus ? (
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {STATUS_LABELS[e.fromStatus]} → <span className="font-medium text-slate-800 dark:text-slate-200">{STATUS_LABELS[e.toStatus]}</span>
            </p>
          ) : null}
          {e.reason && (
            <blockquote className="mt-1.5 rounded-md border-l-2 border-slate-300 dark:border-navy-600 bg-slate-50 dark:bg-navy-950/40 px-3 py-2 text-sm text-slate-700 dark:text-slate-300">
              <span className="sr-only">Reason: </span>
              {e.reason}
            </blockquote>
          )}
        </li>
      ))}
    </ol>
  );
}
