import type { AuditEvent, CaseStatus, KycCase, NewAuditEvent, RiskLevel } from "../domain/types";

export interface CaseQuery {
  /** Matches case id or customer name (case-insensitive). */
  search?: string;
  status?: CaseStatus;
  risk?: RiskLevel;
  /** An employee id, or null for unassigned cases. Undefined = any. */
  assigneeId?: string | null;
}

export interface CaseChange {
  caseId: string;
  /** The change is rejected with CONFLICT if the stored version differs. */
  expectedVersion: number;
  update: { status?: CaseStatus; assigneeId?: string | null };
  updatedAt: string;
  event: NewAuditEvent;
}

/**
 * Data interface for KYC records. In production this is implemented by a
 * client for the corporate case-management / data service. Implementations
 * MUST apply the case update and append the audit event atomically.
 */
export interface KycDataService {
  listCases(query?: CaseQuery): Promise<KycCase[]>;
  getCase(id: string): Promise<KycCase | null>;
  listAuditEvents(caseId: string): Promise<AuditEvent[]>;
  commitChange(change: CaseChange): Promise<{ kycCase: KycCase; event: AuditEvent }>;
}

export interface SeedData {
  cases: KycCase[];
  events: (NewAuditEvent & { caseId: string })[];
}

export function matchesQuery(c: KycCase, q: CaseQuery = {}): boolean {
  if (q.status && c.status !== q.status) return false;
  if (q.risk && c.riskLevel !== q.risk) return false;
  if (q.assigneeId !== undefined && c.assigneeId !== q.assigneeId) return false;
  const s = q.search?.trim().toLowerCase();
  if (s && !c.id.toLowerCase().includes(s) && !c.customerName.toLowerCase().includes(s)) return false;
  return true;
}
