import type { Employee } from "@/core/identity/types";
import { permissionsFor } from "@/kyc/domain/policy";
import { isFinal } from "@/kyc/domain/workflow";
import type { CaseSummary } from "@/kyc/service/kyc-service";

export type NextAction = { label: string; tone: "action" | "waiting" | "done" };

/** Short, role-aware "what happens next" label for the queue and case header. */
export function nextActionFor(actor: Employee, c: CaseSummary): NextAction {
  if (isFinal(c.status)) return { label: "Finalized", tone: "done" };
  const p = permissionsFor(actor, c, c.assigneeName);
  if (p.decisions.length) return { label: c.status === "ESCALATED" ? "Decide escalation" : "Review now", tone: "action" };
  if (p.canAssign) return { label: c.assigneeId ? "Reassign if needed" : "Assign reviewer", tone: c.assigneeId ? "waiting" : "action" };
  if (c.status === "ESCALATED") return { label: "Awaiting administrator", tone: "waiting" };
  if (!c.assigneeId) return { label: "Awaiting assignment", tone: "waiting" };
  return { label: `Awaiting ${c.assigneeName ?? "reviewer"}`, tone: "waiting" };
}
