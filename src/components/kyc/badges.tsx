import { Badge, Dot, type BadgeTone } from "@/components/ui";
import { RISK_LABELS, STATUS_LABELS, type CaseStatus, type RiskLevel } from "@/kyc/domain/types";
import type { Role } from "@/core/identity/types";
import { ROLE_LABELS } from "@/core/identity/types";

const STATUS_TONE: Record<CaseStatus, BadgeTone> = {
  PENDING: "navy",
  ESCALATED: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

const RISK_TONE: Record<RiskLevel, BadgeTone> = { LOW: "teal", MEDIUM: "warning", HIGH: "danger" };

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <Badge tone={STATUS_TONE[status]} icon={<Dot />}>{STATUS_LABELS[status]}</Badge>;
}

export function RiskBadge({ risk, score }: { risk: RiskLevel; score?: number }) {
  return (
    <Badge tone={RISK_TONE[risk]}>
      {RISK_LABELS[risk]} risk{score !== undefined && <span className="font-normal opacity-80">· {score}</span>}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={role === "ADMIN" ? "navy" : role === "REVIEWER" ? "teal" : "neutral"}>{ROLE_LABELS[role]}</Badge>;
}
