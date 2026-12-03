import {
  conflict, forbidden, invalidTransition, isAppError, notFound, unauthenticated, unavailable, validation,
} from "@/core/errors";
import type { Employee, EmployeeDirectory } from "@/core/identity/types";
import type { CaseQuery, CaseChange, KycDataService } from "../data/types";
import { canAssign, canDecide, permissionsFor, type CasePermissions } from "../domain/policy";
import {
  DECISION_AUDIT_ACTION, DECISION_TARGET, canTransition, compareQueueOrder, isFinal, validateReason,
} from "../domain/workflow";
import { STATUS_LABELS, type AuditEvent, type Decision, type KycCase } from "../domain/types";

export interface Clock {
  now(): Date;
}
export const systemClock: Clock = { now: () => new Date() };

export interface KycServiceDeps {
  data: KycDataService;
  directory: EmployeeDirectory;
  clock?: Clock;
}

export interface CaseSummary extends KycCase {
  assigneeName: string | null;
}

export interface CaseDetail {
  kycCase: CaseSummary;
  history: AuditEvent[];
  permissions: CasePermissions;
}

export interface AssignInput {
  caseId: string;
  reviewerId: string;
  expectedVersion?: number;
}

export interface DecideInput {
  caseId: string;
  decision: Decision;
  reason?: string | null;
  expectedVersion?: number;
}

/**
 * KYC business rules. Depends only on the identity and data interfaces, so it
 * can run against demo adapters, test doubles, or corporate services.
 * Every mutating method re-checks permissions server-side.
 */
export class KycService {
  private readonly data: KycDataService;
  private readonly directory: EmployeeDirectory;
  private readonly clock: Clock;

  constructor(deps: KycServiceDeps) {
    this.data = deps.data;
    this.directory = deps.directory;
    this.clock = deps.clock ?? systemClock;
  }

  async listCases(actor: Employee | null, query: CaseQuery = {}): Promise<CaseSummary[]> {
    requireActor(actor);
    const cases = await this.data.listCases(query);
    const summaries = await Promise.all(cases.map((c) => this.summarize(c)));
    return summaries.sort(compareQueueOrder);
  }

  async getCaseDetail(actor: Employee | null, caseId: string): Promise<CaseDetail> {
    const user = requireActor(actor);
    const kycCase = await this.loadCase(caseId);
    const [summary, history] = await Promise.all([this.summarize(kycCase), this.data.listAuditEvents(caseId)]);
    return { kycCase: summary, history, permissions: permissionsFor(user, kycCase, summary.assigneeName) };
  }

  async listAssignableReviewers(actor: Employee | null): Promise<Employee[]> {
    requireActor(actor);
    return this.directory.listEmployees({ role: "REVIEWER" });
  }

  /**
   * Maps an assignment filter ("unassigned", "me" or a reviewer id) to a queue query value.
   * Returns undefined when the value does not apply to this actor or names no current reviewer.
   */
  async resolveAssigneeFilter(actor: Employee | null, value: string | undefined): Promise<string | null | undefined> {
    const user = requireActor(actor);
    if (!value) return undefined;
    if (value === "unassigned") return null;
    if (value === "me") return user.role === "REVIEWER" ? user.id : undefined;
    const reviewers = await this.directory.listEmployees({ role: "REVIEWER" });
    return reviewers.some((r) => r.id === value) ? value : undefined;
  }

  async assignCase(actor: Employee | null, input: AssignInput): Promise<CaseDetail> {
    const user = requireActor(actor);
    if (user.role !== "ADMIN") throw forbidden("Only administrators can assign cases.");

    const kycCase = await this.loadCase(input.caseId);
    checkVersion(kycCase, input.expectedVersion);
    if (kycCase.status !== "PENDING") {
      throw invalidTransition(`Only pending cases can be assigned. This case is ${STATUS_LABELS[kycCase.status].toLowerCase()}.`);
    }
    if (!canAssign(user, kycCase)) throw forbidden("You cannot assign this case.");

    const reviewer = await this.directory.getEmployee(input.reviewerId);
    if (!reviewer || reviewer.role !== "REVIEWER") throw validation("Select a valid reviewer.");
    if (kycCase.assigneeId === reviewer.id) throw validation(`Case is already assigned to ${reviewer.name}.`);

    const previous = kycCase.assigneeId ? await this.directory.getEmployee(kycCase.assigneeId) : null;
    const now = this.clock.now().toISOString();
    await this.commit({
      caseId: kycCase.id,
      expectedVersion: kycCase.version,
      update: { assigneeId: reviewer.id },
      updatedAt: now,
      event: {
        action: "ASSIGNED",
        ...actorFields(user),
        occurredAt: now,
        reason: null,
        fromStatus: kycCase.status,
        toStatus: kycCase.status,
        details: {
          fromAssigneeId: kycCase.assigneeId,
          fromAssigneeName: previous?.name ?? null,
          toAssigneeId: reviewer.id,
          toAssigneeName: reviewer.name,
        },
      },
    });
    return this.getCaseDetail(user, kycCase.id);
  }

  async decideCase(actor: Employee | null, input: DecideInput): Promise<CaseDetail> {
    const user = requireActor(actor);
    if (user.role === "VIEWER") throw forbidden("View-only users cannot change cases.");

    const kycCase = await this.loadCase(input.caseId);
    checkVersion(kycCase, input.expectedVersion);
    const target = DECISION_TARGET[input.decision];
    if (isFinal(kycCase.status)) {
      throw invalidTransition(`This case is already ${STATUS_LABELS[kycCase.status].toLowerCase()} and cannot be changed.`);
    }
    if (!canTransition(kycCase.status, target)) {
      throw invalidTransition(`A ${STATUS_LABELS[kycCase.status].toLowerCase()} case cannot be moved to ${STATUS_LABELS[target].toLowerCase()}.`);
    }
    if (!canDecide(user, kycCase, input.decision)) {
      if (kycCase.status === "ESCALATED") throw forbidden("Only an administrator can decide an escalated case.");
      if (!kycCase.assigneeId) throw forbidden("This case must be assigned to you before you can decide it.");
      throw forbidden("Only the assigned reviewer can decide this case.");
    }
    const reason = validateReason(input.decision, input.reason);
    if (!reason.ok) throw validation(reason.message, { field: "reason" });

    const now = this.clock.now().toISOString();
    await this.commit({
      caseId: kycCase.id,
      expectedVersion: kycCase.version,
      update: { status: target },
      updatedAt: now,
      event: {
        action: DECISION_AUDIT_ACTION[input.decision],
        ...actorFields(user),
        occurredAt: now,
        reason: reason.reason,
        fromStatus: kycCase.status,
        toStatus: target,
        details: {},
      },
    });
    return this.getCaseDetail(user, kycCase.id);
  }

  private async commit(change: CaseChange) {
    try {
      return await this.data.commitChange(change);
    } catch (e) {
      if (isAppError(e)) throw e;
      console.error("[kyc] commitChange failed", e);
      throw unavailable("The change could not be saved. No changes were made; please try again.");
    }
  }

  private async loadCase(caseId: string): Promise<KycCase> {
    const kycCase = await this.data.getCase(caseId);
    if (!kycCase) throw notFound(`Case ${caseId} was not found.`);
    return kycCase;
  }

  private async summarize(kycCase: KycCase): Promise<CaseSummary> {
    const assignee = kycCase.assigneeId ? await this.directory.getEmployee(kycCase.assigneeId) : null;
    return { ...kycCase, assigneeName: assignee?.name ?? null };
  }
}

function requireActor(actor: Employee | null): Employee {
  if (!actor) throw unauthenticated();
  return actor;
}

function checkVersion(kycCase: KycCase, expected: number | undefined) {
  if (expected !== undefined && expected !== kycCase.version) {
    throw conflict("This case was updated by someone else. Reload to see the latest version.");
  }
}

const actorFields = (e: Employee) => ({ actorId: e.id, actorName: e.name, actorRole: e.role });
