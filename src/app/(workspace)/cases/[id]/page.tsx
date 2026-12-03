import Link from "next/link";
import { notFound } from "next/navigation";
import { isAppError } from "@/core/errors";
import { Alert, Badge, Card, CardBody, CardHeader, DescriptionList, PageHeader } from "@/components/ui";
import { AssignPanel } from "@/components/kyc/AssignPanel";
import { AuditTimeline } from "@/components/kyc/AuditTimeline";
import { CustomerProfile, Documents, RiskAndScreening } from "@/components/kyc/CaseInfo";
import { DecisionPanel } from "@/components/kyc/DecisionPanel";
import { RiskBadge, StatusBadge } from "@/components/kyc/badges";
import { nextActionFor } from "@/components/kyc/next-action";
import { formatDateTime } from "@/components/format";
import { isFinal } from "@/kyc/domain/workflow";
import { getContainer } from "@/server/container";
import { requirePageActor } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageActor();
  const { id } = await params;
  const { kyc } = getContainer();
  const detail = await kyc.getCaseDetail(actor, decodeURIComponent(id)).catch((e) => {
    if (isAppError(e) && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const { kycCase: c, history, permissions } = detail;
  const reviewers = permissions.canAssign ? await kyc.listAssignableReviewers(actor) : [];
  const next = nextActionFor(actor, c);
  const lastDecision = [...history].reverse().find((e) => ["APPROVED", "REJECTED", "ESCALATED"].includes(e.action));

  return (
    <>
      <Link href="/cases" className="mb-4 inline-flex items-center gap-1 rounded text-sm font-medium text-navy-600 dark:text-navy-200 hover:text-navy-900 dark:hover:text-white">
        <span aria-hidden="true">←</span> Case queue
      </Link>
      <PageHeader
        eyebrow={<span className="font-mono">{c.id}</span>}
        title={c.customerName}
        meta={
          <>
            <StatusBadge status={c.status} />
            <RiskBadge risk={c.riskLevel} score={c.riskScore} />
            <Badge tone={c.assigneeId ? "neutral" : "warning"}>
              {c.assigneeName ? `Assigned to ${c.assigneeName}${c.assigneeId === actor.id ? " (you)" : ""}` : "Unassigned"}
            </Badge>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <aside className="space-y-6 lg:col-start-3 lg:row-start-1" aria-label="Case actions">
          <Card aria-labelledby="actions-heading">
            <CardHeader id="actions-heading" title="Actions" description={next.label} />
            <CardBody className="space-y-5">
              {permissions.decisions.length > 0 && (
                <DecisionPanel caseId={c.id} version={c.version} decisions={permissions.decisions} />
              )}
              {permissions.canAssign && (
                <AssignPanel caseId={c.id} version={c.version} assigneeId={c.assigneeId} reviewers={reviewers} />
              )}
              {permissions.restriction && (
                <Alert tone={isFinal(c.status) ? "info" : "warning"} title="No actions available">
                  <span data-testid="restriction">{permissions.restriction}</span>
                </Alert>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Case summary" />
            <CardBody>
              <DescriptionList
                columns={1}
                items={[
                  { label: "Status", value: <StatusBadge status={c.status} /> },
                  { label: "Assigned reviewer", value: c.assigneeName ?? "Unassigned" },
                  ...(lastDecision ? [{ label: "Last decision", value: `${lastDecision.actorName} · ${formatDateTime(lastDecision.occurredAt)}` }] : []),
                  { label: "Submitted", value: formatDateTime(c.submittedAt) },
                  { label: "Last updated", value: formatDateTime(c.updatedAt) },
                ]}
              />
            </CardBody>
          </Card>
        </aside>

        <div className="space-y-6 lg:col-span-2 lg:col-start-1 lg:row-start-1">
          <Card><CardHeader title="Customer profile" /><CardBody><CustomerProfile c={c} /></CardBody></Card>
          <div className="grid gap-6 md:grid-cols-2">
            <Card><CardHeader title="Risk & screening" /><CardBody><RiskAndScreening c={c} /></CardBody></Card>
            <Card><CardHeader title="Documents" /><CardBody><Documents c={c} /></CardBody></Card>
          </div>
          <Card aria-labelledby="history-heading">
            <CardHeader id="history-heading" title="History" description="Audit trail of every change, newest first." />
            <CardBody><AuditTimeline events={history} /></CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
