import type { Role } from "@/core/identity/types";

export const CASE_STATUSES = ["PENDING", "ESCALATED", "APPROVED", "REJECTED"] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const DECISIONS = ["APPROVE", "REJECT", "ESCALATE"] as const;
export type Decision = (typeof DECISIONS)[number];

export type CustomerType = "INDIVIDUAL" | "BUSINESS";
export type ScreeningResult = "CLEAR" | "POTENTIAL_MATCH" | "CONFIRMED_MATCH";
export type DocumentStatus = "VERIFIED" | "PENDING" | "EXPIRED" | "MISSING";

export interface CaseDocument {
  name: string;
  status: DocumentStatus;
}

export interface CaseProfile {
  email: string;
  phone: string;
  address: string;
  /** Individuals */
  dateOfBirth?: string;
  nationality?: string;
  occupation?: string;
  /** Businesses */
  registrationNumber?: string;
  industry?: string;
  incorporationDate?: string;
  accountPurpose: string;
  sourceOfFunds: string;
  expectedMonthlyVolume: string;
  riskFactors: string[];
  screening: {
    sanctions: ScreeningResult;
    pep: ScreeningResult;
    adverseMedia: ScreeningResult;
  };
  documents: CaseDocument[];
}

export interface KycCase {
  id: string;
  customerName: string;
  customerType: CustomerType;
  country: string;
  riskLevel: RiskLevel;
  riskScore: number;
  status: CaseStatus;
  assigneeId: string | null;
  submittedAt: string;
  updatedAt: string;
  /** Incremented on each change; used for optimistic concurrency control. */
  version: number;
  profile: CaseProfile;
}

export const AUDIT_ACTIONS = ["CASE_CREATED", "ASSIGNED", "APPROVED", "REJECTED", "ESCALATED"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditEvent {
  id: string;
  caseId: string;
  action: AuditAction;
  actorId: string;
  actorName: string;
  actorRole: Role | "SYSTEM";
  occurredAt: string;
  reason: string | null;
  fromStatus: CaseStatus | null;
  toStatus: CaseStatus | null;
  /** Action-specific context, e.g. previous/new assignee for assignments. */
  details: Record<string, string | null>;
}

export type NewAuditEvent = Omit<AuditEvent, "id" | "caseId">;

export const STATUS_LABELS: Record<CaseStatus, string> = {
  PENDING: "Pending review",
  ESCALATED: "Escalated",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const DECISION_LABELS: Record<Decision, string> = {
  APPROVE: "Approve",
  REJECT: "Reject",
  ESCALATE: "Escalate",
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  CASE_CREATED: "Case created",
  ASSIGNED: "Assigned",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ESCALATED: "Escalated",
};
