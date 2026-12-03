import type { AuditAction, CaseStatus, Decision, KycCase, RiskLevel } from "./types";

/** Pure workflow rules: no I/O, no framework dependencies. */

export const DECISION_TARGET: Record<Decision, CaseStatus> = {
  APPROVE: "APPROVED",
  REJECT: "REJECTED",
  ESCALATE: "ESCALATED",
};

export const DECISION_AUDIT_ACTION: Record<Decision, AuditAction> = {
  APPROVE: "APPROVED",
  REJECT: "REJECTED",
  ESCALATE: "ESCALATED",
};

const TRANSITIONS: Record<CaseStatus, readonly CaseStatus[]> = {
  PENDING: ["APPROVED", "REJECTED", "ESCALATED"],
  ESCALATED: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

export const REASON_REQUIRED: Record<Decision, boolean> = {
  APPROVE: false,
  REJECT: true,
  ESCALATE: true,
};

export const REASON_MAX_LENGTH = 1000;

export function isFinal(status: CaseStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function canTransition(from: CaseStatus, to: CaseStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function decisionsForStatus(status: CaseStatus): Decision[] {
  return (Object.keys(DECISION_TARGET) as Decision[]).filter((d) =>
    canTransition(status, DECISION_TARGET[d]),
  );
}

/** Returns the trimmed reason or an error message when it is invalid. */
export function validateReason(
  decision: Decision,
  reason: string | null | undefined,
): { ok: true; reason: string | null } | { ok: false; message: string } {
  const trimmed = (reason ?? "").trim();
  if (REASON_REQUIRED[decision] && trimmed.length === 0) {
    return { ok: false, message: `A reason is required to ${decision.toLowerCase()} a case.` };
  }
  if (trimmed.length > REASON_MAX_LENGTH) {
    return { ok: false, message: `Reason must be ${REASON_MAX_LENGTH} characters or fewer.` };
  }
  return { ok: true, reason: trimmed.length ? trimmed : null };
}

const STATUS_ORDER: Record<CaseStatus, number> = { ESCALATED: 0, PENDING: 1, REJECTED: 2, APPROVED: 3 };
const RISK_ORDER: Record<RiskLevel, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

/** Default queue order: open work first, highest risk first, oldest first. */
export function compareQueueOrder(a: KycCase, b: KycCase): number {
  const openA = isFinal(a.status) ? 1 : 0;
  const openB = isFinal(b.status) ? 1 : 0;
  return (
    openA - openB ||
    RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel] ||
    STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
    a.submittedAt.localeCompare(b.submittedAt)
  );
}
