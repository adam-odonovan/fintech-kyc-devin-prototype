import type { Employee } from "@/core/identity/types";
import type { Decision, KycCase } from "./types";
import { decisionsForStatus, isFinal } from "./workflow";

/**
 * Permission policy. Pure functions that answer "may this employee do X to
 * this case?" — used by the service for enforcement and by the UI for display.
 */

export function canAssign(actor: Employee, kycCase: KycCase): boolean {
  return actor.role === "ADMIN" && kycCase.status === "PENDING";
}

export function canDecide(actor: Employee, kycCase: KycCase, decision: Decision): boolean {
  if (!decisionsForStatus(kycCase.status).includes(decision)) return false;
  if (kycCase.status === "PENDING") {
    return actor.role === "REVIEWER" && kycCase.assigneeId === actor.id;
  }
  if (kycCase.status === "ESCALATED") {
    return actor.role === "ADMIN";
  }
  return false;
}

export interface CasePermissions {
  canAssign: boolean;
  decisions: Decision[];
  /** Human-readable explanation when the actor has no available actions. */
  restriction: string | null;
}

export function permissionsFor(
  actor: Employee,
  kycCase: KycCase,
  assigneeName?: string | null,
): CasePermissions {
  const decisions = decisionsForStatus(kycCase.status).filter((d) => canDecide(actor, kycCase, d));
  const assign = canAssign(actor, kycCase);
  let restriction: string | null = null;
  if (!assign && decisions.length === 0) {
    restriction = explainRestriction(actor, kycCase, assigneeName);
  }
  return { canAssign: assign, decisions, restriction };
}

function explainRestriction(actor: Employee, kycCase: KycCase, assigneeName?: string | null) {
  if (actor.role === "VIEWER") return "You have view-only access. Cases cannot be changed.";
  if (isFinal(kycCase.status)) return "This case is finalized. No further changes are allowed.";
  if (kycCase.status === "ESCALATED") return "Escalated cases are decided by an administrator.";
  if (actor.role === "REVIEWER") {
    return kycCase.assigneeId
      ? `This case is assigned to ${assigneeName ?? "another reviewer"}. Only the assigned reviewer can decide it.`
      : "This case is not assigned yet. An administrator must assign it before review.";
  }
  return "No actions are available for this case.";
}
