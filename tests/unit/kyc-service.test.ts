import { describe, expect, it } from "vitest";
import { AppError } from "@/core/errors";
import { InMemoryKycDataService } from "@/kyc/data/memory";
import { buildSeedData } from "@/kyc/data/seed";
import type { CaseChange, KycDataService } from "@/kyc/data/types";
import { DEMO_EMPLOYEES, InMemoryEmployeeDirectory } from "@/core/identity/demo";
import { KycService } from "@/kyc/service/kyc-service";
import { ADMIN, CASES, DANIEL, PRIYA, VIEWER, makeService } from "../helpers";

async function expectCode(p: Promise<unknown>, code: AppError["code"]) {
  await expect(p).rejects.toSatisfy((e: unknown) => e instanceof AppError && e.code === code);
}

describe("queue", () => {
  it("seeds at least 12 cases and lists them for any signed-in employee", async () => {
    const { service } = makeService();
    for (const actor of [ADMIN, PRIYA, DANIEL, VIEWER]) {
      expect((await service.listCases(actor)).length).toBeGreaterThanOrEqual(12);
    }
  });

  it("filters by status, risk, assignee and search text", async () => {
    const { service } = makeService();
    const high = await service.listCases(VIEWER, { risk: "HIGH" });
    expect(high.length).toBeGreaterThan(0);
    expect(high.every((c) => c.riskLevel === "HIGH")).toBe(true);

    const pendingHigh = await service.listCases(VIEWER, { status: "PENDING", risk: "HIGH" });
    expect(pendingHigh.every((c) => c.status === "PENDING" && c.riskLevel === "HIGH")).toBe(true);

    const unassigned = await service.listCases(VIEWER, { assigneeId: null });
    expect(unassigned.every((c) => c.assigneeId === null)).toBe(true);

    expect((await service.listCases(VIEWER, { search: "northwind" })).map((c) => c.id)).toEqual(["KYC-1002"]);
    expect((await service.listCases(VIEWER, { search: "kyc-1013" })).map((c) => c.id)).toEqual(["KYC-1013"]);
  });

  it("filters by individual reviewer together with status, risk and search", async () => {
    const { service } = makeService();
    const daniel = await service.listCases(VIEWER, { assigneeId: DANIEL.id });
    expect(daniel.map((c) => c.id).sort()).toEqual(["KYC-1002", "KYC-1006", "KYC-1008", "KYC-1010", "KYC-1012", "KYC-1013"]);
    expect(daniel.every((c) => c.assigneeName === DANIEL.name)).toBe(true);

    const pending = await service.listCases(VIEWER, { assigneeId: DANIEL.id, status: "PENDING" });
    expect(pending.map((c) => c.id).sort()).toEqual(["KYC-1002", "KYC-1008", "KYC-1012"]);
    expect((await service.listCases(VIEWER, { assigneeId: DANIEL.id, status: "PENDING", risk: "HIGH" })).map((c) => c.id)).toEqual(["KYC-1002"]);
    expect((await service.listCases(VIEWER, { assigneeId: DANIEL.id, search: "helix" })).map((c) => c.id)).toEqual(["KYC-1008"]);
    expect(await service.listCases(VIEWER, { assigneeId: PRIYA.id, search: "helix" })).toEqual([]);
  });

  it("resolves assignment filter values from the employee directory", async () => {
    const { service } = makeService();
    expect(await service.resolveAssigneeFilter(VIEWER, undefined)).toBeUndefined();
    expect(await service.resolveAssigneeFilter(VIEWER, "unassigned")).toBeNull();
    expect(await service.resolveAssigneeFilter(VIEWER, DANIEL.id)).toBe(DANIEL.id);
    expect(await service.resolveAssigneeFilter(ADMIN, PRIYA.id)).toBe(PRIYA.id);
    expect(await service.resolveAssigneeFilter(PRIYA, "me")).toBe(PRIYA.id);
    expect(await service.resolveAssigneeFilter(ADMIN, "me")).toBeUndefined();
    expect(await service.resolveAssigneeFilter(VIEWER, ADMIN.id)).toBeUndefined();
    expect(await service.resolveAssigneeFilter(VIEWER, "emp-unknown")).toBeUndefined();
    await expectCode(service.resolveAssigneeFilter(null, DANIEL.id), "UNAUTHENTICATED");
  });

  it("offers every directory reviewer, including newly added ones", async () => {
    const directory = new InMemoryEmployeeDirectory([...DEMO_EMPLOYEES, { id: "emp-rev-03", name: "Casey Rivera", email: "casey.rivera@demo.example", title: "KYC Analyst", role: "REVIEWER" }]);
    const service = new KycService({ data: new InMemoryKycDataService(buildSeedData()), directory });
    expect((await service.listAssignableReviewers(VIEWER)).map((r) => r.name)).toEqual(["Priya Shah", "Daniel Okafor", "Casey Rivera"]);
    expect(await service.resolveAssigneeFilter(VIEWER, "emp-rev-03")).toBe("emp-rev-03");
  });

  it("rejects anonymous access", async () => {
    const { service } = makeService();
    await expectCode(service.listCases(null), "UNAUTHENTICATED");
  });
});

describe("case details", () => {
  it("includes assignment, status, case information and history", async () => {
    const { service } = makeService();
    const detail = await service.getCaseDetail(VIEWER, CASES.pendingPriya);
    expect(detail.kycCase).toMatchObject({ status: "PENDING", assigneeId: PRIYA.id, assigneeName: "Priya Shah" });
    expect(detail.kycCase.profile.documents.length).toBeGreaterThan(0);
    expect(detail.history.map((e) => e.action)).toEqual(["CASE_CREATED", "ASSIGNED"]);
    expect(detail.permissions.decisions).toEqual([]);
  });
});

describe("decisions", () => {
  it("lets the assigned reviewer approve, reject, or escalate a pending case", async () => {
    for (const decision of ["APPROVE", "REJECT", "ESCALATE"] as const) {
      const { service } = makeService();
      const result = await service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision, reason: "Checked documents" });
      expect(result.kycCase.status).toBe({ APPROVE: "APPROVED", REJECT: "REJECTED", ESCALATE: "ESCALATED" }[decision]);
    }
  });

  it("requires a reason to reject or escalate and saves nothing otherwise", async () => {
    const { service, data } = makeService();
    for (const decision of ["REJECT", "ESCALATE"] as const) {
      for (const reason of [undefined, "", "   "]) {
        await expectCode(service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision, reason }), "VALIDATION");
      }
    }
    expect((await data.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
    expect(await data.listAuditEvents(CASES.pendingPriya)).toHaveLength(2);
  });

  it("allows approval without a reason", async () => {
    const { service } = makeService();
    const r = await service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "APPROVE" });
    expect(r.history.at(-1)).toMatchObject({ action: "APPROVED", reason: null });
  });

  it("blocks a reviewer from deciding a case assigned to someone else", async () => {
    const { service, data } = makeService();
    await expectCode(service.decideCase(DANIEL, { caseId: CASES.pendingPriya, decision: "APPROVE" }), "FORBIDDEN");
    await expectCode(service.decideCase(PRIYA, { caseId: CASES.pendingUnassigned, decision: "APPROVE" }), "FORBIDDEN");
    expect((await data.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
  });

  it("blocks view-only users from every change", async () => {
    const { service, data } = makeService();
    await expectCode(service.decideCase(VIEWER, { caseId: CASES.pendingPriya, decision: "APPROVE" }), "FORBIDDEN");
    await expectCode(service.decideCase(VIEWER, { caseId: CASES.escalated, decision: "REJECT", reason: "x" }), "FORBIDDEN");
    await expectCode(service.assignCase(VIEWER, { caseId: CASES.pendingUnassigned, reviewerId: PRIYA.id }), "FORBIDDEN");
    expect(await data.listAuditEvents(CASES.pendingUnassigned)).toHaveLength(1);
  });

  it("does not let administrators bypass the assigned reviewer on pending cases", async () => {
    const { service } = makeService();
    await expectCode(service.decideCase(ADMIN, { caseId: CASES.pendingPriya, decision: "APPROVE" }), "FORBIDDEN");
  });

  it("lets only administrators decide escalated cases", async () => {
    const { service } = makeService();
    await expectCode(service.decideCase(DANIEL, { caseId: CASES.escalated, decision: "APPROVE" }), "FORBIDDEN");
    await expectCode(service.decideCase(ADMIN, { caseId: CASES.escalated, decision: "ESCALATE", reason: "again" }), "INVALID_TRANSITION");
    const r = await service.decideCase(ADMIN, { caseId: CASES.escalated, decision: "APPROVE", reason: "Senior sign-off" });
    expect(r.kycCase.status).toBe("APPROVED");
  });

  it("prevents finalized cases from being finalized again or changed", async () => {
    const { service, data } = makeService();
    for (const caseId of [CASES.approved, CASES.rejected]) {
      for (const decision of ["APPROVE", "REJECT", "ESCALATE"] as const) {
        const actor = caseId === CASES.approved ? PRIYA : DANIEL; // the original assigned reviewer
        await expectCode(service.decideCase(actor, { caseId, decision, reason: "retry" }), "INVALID_TRANSITION");
        await expectCode(service.decideCase(ADMIN, { caseId, decision, reason: "retry" }), "INVALID_TRANSITION");
      }
      await expectCode(service.assignCase(ADMIN, { caseId, reviewerId: PRIYA.id }), "INVALID_TRANSITION");
    }
    expect((await data.getCase(CASES.approved))!.status).toBe("APPROVED");
    expect(await data.listAuditEvents(CASES.approved)).toHaveLength(3);
  });

  it("returns NOT_FOUND for unknown cases", async () => {
    const { service } = makeService();
    await expectCode(service.decideCase(PRIYA, { caseId: "KYC-9999", decision: "APPROVE" }), "NOT_FOUND");
  });

  it("rejects stale versions (optimistic concurrency)", async () => {
    const { service, data } = makeService();
    const before = (await data.getCase(CASES.pendingPriya))!;
    await expectCode(
      service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "APPROVE", expectedVersion: before.version - 1 }),
      "CONFLICT",
    );
    expect((await data.getCase(CASES.pendingPriya))!.version).toBe(before.version);
  });
});

describe("assignment", () => {
  it("lets an administrator assign and reassign pending cases to reviewers", async () => {
    const { service } = makeService();
    let r = await service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: DANIEL.id });
    expect(r.kycCase).toMatchObject({ assigneeId: DANIEL.id, assigneeName: "Daniel Okafor", status: "PENDING" });
    r = await service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: PRIYA.id });
    expect(r.history.at(-1)).toMatchObject({
      action: "ASSIGNED",
      details: { fromAssigneeId: DANIEL.id, fromAssigneeName: "Daniel Okafor", toAssigneeId: PRIYA.id, toAssigneeName: "Priya Shah" },
    });
  });

  it("blocks reviewers from assigning and rejects invalid assignees", async () => {
    const { service } = makeService();
    await expectCode(service.assignCase(PRIYA, { caseId: CASES.pendingUnassigned, reviewerId: PRIYA.id }), "FORBIDDEN");
    await expectCode(service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: VIEWER.id }), "VALIDATION");
    await expectCode(service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: "nobody" }), "VALIDATION");
    await expectCode(service.assignCase(ADMIN, { caseId: CASES.pendingPriya, reviewerId: PRIYA.id }), "VALIDATION");
    await expectCode(service.assignCase(ADMIN, { caseId: CASES.escalated, reviewerId: PRIYA.id }), "INVALID_TRANSITION");
  });

  it("the newly assigned reviewer can then decide the case", async () => {
    const { service } = makeService();
    await service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: DANIEL.id });
    const r = await service.decideCase(DANIEL, { caseId: CASES.pendingUnassigned, decision: "ESCALATE", reason: "Ownership unclear" });
    expect(r.kycCase.status).toBe("ESCALATED");
  });
});

describe("audit history", () => {
  it("records actor, action, time, status change and reason for every successful change", async () => {
    const { service, data } = makeService();
    await service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: PRIYA.id });
    await service.decideCase(PRIYA, { caseId: CASES.pendingUnassigned, decision: "REJECT", reason: "  Ownership chart missing " });
    const events = await data.listAuditEvents(CASES.pendingUnassigned);
    expect(events.slice(-2)).toEqual([
      expect.objectContaining({ action: "ASSIGNED", actorId: ADMIN.id, actorName: ADMIN.name, actorRole: "ADMIN", occurredAt: "2026-12-01T12:00:00.000Z" }),
      expect.objectContaining({
        action: "REJECTED", actorId: PRIYA.id, actorName: "Priya Shah", actorRole: "REVIEWER",
        occurredAt: "2026-12-01T12:00:00.000Z", reason: "Ownership chart missing", fromStatus: "PENDING", toStatus: "REJECTED",
      }),
    ]);
    const c = (await data.getCase(CASES.pendingUnassigned))!;
    expect(c.version).toBe(3);
    expect(c.updatedAt).toBe("2026-12-01T12:00:00.000Z");
  });

  it("records nothing for rejected operations", async () => {
    const { service, data } = makeService();
    const before = await data.listAuditEvents(CASES.pendingPriya);
    await service.decideCase(DANIEL, { caseId: CASES.pendingPriya, decision: "APPROVE" }).catch(() => {});
    await service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "REJECT", reason: "" }).catch(() => {});
    await service.assignCase(PRIYA, { caseId: CASES.pendingPriya, reviewerId: DANIEL.id }).catch(() => {});
    expect(await data.listAuditEvents(CASES.pendingPriya)).toEqual(before);
  });
});

describe("failed operations", () => {
  class FailingDataService implements KycDataService {
    constructor(private inner: KycDataService) {}
    listCases = (q?: Parameters<KycDataService["listCases"]>[0]) => this.inner.listCases(q);
    getCase = (id: string) => this.inner.getCase(id);
    listAuditEvents = (id: string) => this.inner.listAuditEvents(id);
    async commitChange(_change: CaseChange): Promise<never> {
      throw new Error("connection reset by corporate data service");
    }
  }

  it("reports an UNAVAILABLE error and leaves the case and history unchanged", async () => {
    const inner = new InMemoryKycDataService(buildSeedData());
    const { service } = makeService(new FailingDataService(inner));
    const before = { c: await inner.getCase(CASES.pendingPriya), h: await inner.listAuditEvents(CASES.pendingPriya) };
    await expectCode(service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "APPROVE" }), "UNAVAILABLE");
    expect(await inner.getCase(CASES.pendingPriya)).toEqual(before.c);
    expect(await inner.listAuditEvents(CASES.pendingPriya)).toEqual(before.h);
  });
});
