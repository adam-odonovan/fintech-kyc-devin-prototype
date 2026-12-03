import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DEMO_SESSION_COOKIE } from "@/core/identity/demo";
import { buildSeedData } from "@/kyc/data/seed";
import { SqliteKycDataService } from "@/kyc/data/sqlite";
import * as api from "@/server/api/cases";
import * as session from "@/server/api/session";
import { setContainer } from "@/server/container";
import { ADMIN, CASES, DANIEL, PRIYA, VIEWER, makeContainer } from "../helpers";

/**
 * Exercises the HTTP layer directly (as a scripted client would), with the
 * demo cookie identity and simulated data services — no UI involved.
 */
const BASE = "http://kyc.test";
const req = (pathname: string, opts: { as?: string; method?: string; body?: unknown; rawBody?: string; contentType?: string } = {}) =>
  new Request(BASE + pathname, {
    method: opts.method ?? (opts.body !== undefined || opts.rawBody ? "POST" : "GET"),
    headers: { "content-type": opts.contentType ?? "application/json", ...(opts.as ? { cookie: `${DEMO_SESSION_COOKIE}=${opts.as}` } : {}) },
    body: opts.rawBody ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

afterEach(() => setContainer(undefined));

describe("HTTP API permissions", () => {
  it("requires a signed-in identity", async () => {
    setContainer(makeContainer());
    expect((await api.listCases(req("/api/cases"))).status).toBe(401);
    expect((await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingPriya))).status).toBe(401);
  });

  it("rejects direct change requests from the view-only user", async () => {
    const c = makeContainer();
    setContainer(c);
    const decide = await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { as: VIEWER.id, body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingPriya));
    expect(decide.status).toBe(403);
    expect(await decide.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
    const assign = await api.assignCase(req(`/api/cases/${CASES.pendingUnassigned}/assign`, { as: VIEWER.id, body: { reviewerId: PRIYA.id, expectedVersion: 1 } }), params(CASES.pendingUnassigned));
    expect(assign.status).toBe(403);
    expect((await c.data.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
    expect((await c.data.getCase(CASES.pendingUnassigned))!.assigneeId).toBeNull();
  });

  it("rejects a wrong reviewer and a forged unknown identity", async () => {
    setContainer(makeContainer());
    const wrong = await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { as: DANIEL.id, body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingPriya));
    expect(wrong.status).toBe(403);
    const forged = await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { as: "emp-hacker", body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingPriya));
    expect(forged.status).toBe(401);
  });

  it("validates payloads and reasons on the server", async () => {
    setContainer(makeContainer());
    const url = `/api/cases/${CASES.pendingPriya}/decision`;
    expect((await api.decideCase(req(url, { as: PRIYA.id, rawBody: "{not json" }), params(CASES.pendingPriya))).status).toBe(400);
    expect((await api.decideCase(req(url, { as: PRIYA.id, body: { decision: "DELETE", expectedVersion: 2 } }), params(CASES.pendingPriya))).status).toBe(400);
    expect((await api.decideCase(req(url, { as: PRIYA.id, body: { decision: "APPROVE" } }), params(CASES.pendingPriya))).status).toBe(400);
    const empty = await api.decideCase(req(url, { as: PRIYA.id, body: { decision: "REJECT", reason: "  ", expectedVersion: 2 } }), params(CASES.pendingPriya));
    expect(empty.status).toBe(400);
    expect(await empty.json()).toMatchObject({ error: { code: "VALIDATION", details: { field: "reason" } } });
  });

  it("returns 409 for finalized cases and stale versions", async () => {
    setContainer(makeContainer());
    const final = await api.decideCase(req(`/api/cases/${CASES.approved}/decision`, { as: PRIYA.id, body: { decision: "REJECT", reason: "changed my mind", expectedVersion: 3 } }), params(CASES.approved));
    expect(final.status).toBe(409);
    expect(await final.json()).toMatchObject({ error: { code: "INVALID_TRANSITION" } });
    const stale = await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { as: PRIYA.id, body: { decision: "APPROVE", expectedVersion: 1 } }), params(CASES.pendingPriya));
    expect(stale.status).toBe(409);
  });

  it("performs an assignment and a decision end to end", async () => {
    setContainer(makeContainer());
    const assign = await api.assignCase(req(`/api/cases/${CASES.pendingUnassigned}/assign`, { as: ADMIN.id, body: { reviewerId: DANIEL.id, expectedVersion: 1 } }), params(CASES.pendingUnassigned));
    expect(assign.status).toBe(200);
    const decide = await api.decideCase(req(`/api/cases/${CASES.pendingUnassigned}/decision`, { as: DANIEL.id, body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingUnassigned));
    expect(decide.status).toBe(200);
    const body = await decide.json();
    expect(body.kycCase.status).toBe("APPROVED");
    expect(body.history.at(-1)).toMatchObject({ action: "APPROVED", actorName: "Daniel Okafor" });
  });

  it("filters the queue via query parameters", async () => {
    setContainer(makeContainer());
    const res = await api.listCases(req("/api/cases?status=PENDING&risk=HIGH&assignee=me", { as: PRIYA.id }));
    const { cases } = await res.json();
    expect(cases.length).toBeGreaterThan(0);
    expect(cases.every((c: { status: string; riskLevel: string; assigneeId: string }) => c.status === "PENDING" && c.riskLevel === "HIGH" && c.assigneeId === PRIYA.id)).toBe(true);
    expect((await api.listCases(req("/api/cases?status=BOGUS", { as: PRIYA.id }))).status).toBe(400);

    const byReviewer = await (await api.listCases(req(`/api/cases?assignee=${DANIEL.id}&status=PENDING&risk=HIGH&q=northwind`, { as: VIEWER.id }))).json();
    expect(byReviewer.cases.map((c: { id: string }) => c.id)).toEqual([CASES.pendingDaniel]);
    expect((await api.listCases(req("/api/cases?assignee=emp-unknown", { as: VIEWER.id }))).status).toBe(400);
    expect((await api.listCases(req(`/api/cases?assignee=${ADMIN.id}`, { as: VIEWER.id }))).status).toBe(400);
  });

  it("reports a storage failure without partial updates", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyc-api-"));
    const db = new SqliteKycDataService(path.join(dir, "kyc.db"), { simulateAuditWriteFailure: true });
    db.seedIfEmpty(buildSeedData());
    setContainer(makeContainer(db));
    const res = await api.decideCase(req(`/api/cases/${CASES.pendingPriya}/decision`, { as: PRIYA.id, body: { decision: "APPROVE", expectedVersion: 2 } }), params(CASES.pendingPriya));
    expect(res.status).toBe(503);
    expect((await res.json()).error.message).toMatch(/No changes were made/);
    expect((await db.getCase(CASES.pendingPriya))!.status).toBe("PENDING");
    expect(await db.listAuditEvents(CASES.pendingPriya)).toHaveLength(2);
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe("demo session endpoints", () => {
  it("sets an httpOnly demo identity cookie for known employees only", async () => {
    setContainer(makeContainer());
    const ok = await session.startDemoSession(req("/api/session", { body: { employeeId: VIEWER.id } }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("set-cookie")).toMatch(new RegExp(`${DEMO_SESSION_COOKIE}=${VIEWER.id}.*HttpOnly`, "i"));
    expect((await session.startDemoSession(req("/api/session", { body: { employeeId: "nobody" } }))).status).toBe(400);
  });

  it("rejects non-JSON submissions such as cross-site HTML forms", async () => {
    setContainer(makeContainer());
    const form = await session.startDemoSession(req("/api/session", { rawBody: JSON.stringify({ employeeId: ADMIN.id }), contentType: "text/plain" }));
    expect(form.status).toBe(400);
    expect(form.headers.get("set-cookie")).toBeNull();
  });
});
