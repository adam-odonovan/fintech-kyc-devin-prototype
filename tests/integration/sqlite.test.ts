import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/core/errors";
import { buildSeedData } from "@/kyc/data/seed";
import { SqliteKycDataService } from "@/kyc/data/sqlite";
import { ADMIN, CASES, PRIYA, makeService } from "../helpers";

let dir: string;
let dbFile: string;
const open = (opts = {}) => {
  const db = new SqliteKycDataService(dbFile, opts);
  db.seedIfEmpty(buildSeedData());
  return db;
};

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyc-test-"));
  dbFile = path.join(dir, "kyc.db");
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("SQLite data service", () => {
  it("seeds once and does not reseed on restart", () => {
    const a = open();
    expect(a.isEmpty()).toBe(false);
    a.close();
    const b = new SqliteKycDataService(dbFile);
    expect(b.seedIfEmpty(buildSeedData())).toBe(false);
    b.close();
  });

  it("resets in place so an already-open connection sees the reseeded data", async () => {
    const app = open();
    await makeService(app).service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "APPROVE" });
    const reset = new SqliteKycDataService(dbFile);
    reset.resetAndSeed(buildSeedData());
    reset.close();
    expect((await app.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
    expect(await app.listAuditEvents(CASES.pendingPriya)).toHaveLength(2);
    app.close();
  });

  it("persists decisions and audit history across application restarts", async () => {
    const first = open();
    await makeService(first).service.assignCase(ADMIN, { caseId: CASES.pendingUnassigned, reviewerId: PRIYA.id });
    await makeService(first).service.decideCase(PRIYA, { caseId: CASES.pendingUnassigned, decision: "REJECT", reason: "Ownership chart missing" });
    first.close();

    const second = open();
    const detail = await makeService(second).service.getCaseDetail(PRIYA, CASES.pendingUnassigned);
    expect(detail.kycCase).toMatchObject({ status: "REJECTED", assigneeId: PRIYA.id, version: 3 });
    expect(detail.history.map((e) => [e.action, e.actorName, e.reason])).toEqual([
      ["CASE_CREATED", "KYC Intake Service", null],
      ["ASSIGNED", "Alex Morgan", null],
      ["REJECTED", "Priya Shah", "Ownership chart missing"],
    ]);
    second.close();
  });

  it("rolls back the case update when the audit write fails", async () => {
    const db = open({ simulateAuditWriteFailure: true });
    const { service } = makeService(db);
    const before = { c: await db.getCase(CASES.pendingPriya), h: await db.listAuditEvents(CASES.pendingPriya) };
    await expect(service.decideCase(PRIYA, { caseId: CASES.pendingPriya, decision: "APPROVE" })).rejects.toMatchObject({ code: "UNAVAILABLE" });
    expect(await db.getCase(CASES.pendingPriya)).toEqual(before.c);
    expect(await db.listAuditEvents(CASES.pendingPriya)).toEqual(before.h);
    db.close();

    const reopened = open();
    expect((await reopened.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
    reopened.close();
  });

  it("rejects a stale write at the storage layer", async () => {
    const db = open();
    const c = (await db.getCase(CASES.pendingPriya))!;
    const change = {
      caseId: c.id, expectedVersion: c.version, update: { status: "APPROVED" as const }, updatedAt: new Date().toISOString(),
      event: { action: "APPROVED" as const, actorId: PRIYA.id, actorName: PRIYA.name, actorRole: PRIYA.role, occurredAt: new Date().toISOString(), reason: null, fromStatus: "PENDING" as const, toStatus: "APPROVED" as const, details: {} },
    };
    await db.commitChange(change);
    await expect(db.commitChange(change)).rejects.toSatisfy((e: unknown) => e instanceof AppError && e.code === "CONFLICT");
    expect(await db.listAuditEvents(c.id)).toHaveLength(3);
    db.close();
  });

  it("keeps the audit table append-only", () => {
    const db = open();
    expect(() => db.db.prepare("UPDATE audit_events SET reason = 'x'").run()).toThrow(/append-only/);
    expect(() => db.db.prepare("DELETE FROM audit_events").run()).toThrow(/append-only/);
    db.close();
  });

  it("filters with SQL and treats search wildcards literally", async () => {
    const db = open();
    expect((await db.listCases({ risk: "HIGH", status: "PENDING" })).every((c) => c.riskLevel === "HIGH" && c.status === "PENDING")).toBe(true);
    expect(await db.listCases({ search: "%" })).toHaveLength(0);
    expect((await db.listCases({ search: "O'CONNELL" })).map((c) => c.id)).toEqual(["KYC-1011"]);
    expect((await db.listCases({ assigneeId: null })).every((c) => c.assigneeId === null)).toBe(true);
    db.close();
  });
});
