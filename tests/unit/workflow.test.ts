import { describe, expect, it } from "vitest";
import { canAssign, canDecide, permissionsFor } from "@/kyc/domain/policy";
import type { KycCase } from "@/kyc/domain/types";
import { canTransition, decisionsForStatus, isFinal, validateReason } from "@/kyc/domain/workflow";
import { buildSeedData } from "@/kyc/data/seed";
import { ADMIN, DANIEL, PRIYA, VIEWER } from "../helpers";

const base = buildSeedData().cases.find((c) => c.id === "KYC-1001")!;
const withCase = (patch: Partial<KycCase>): KycCase => ({ ...base, ...patch });

describe("workflow transitions", () => {
  it("allows decisions only from open statuses", () => {
    expect(canTransition("PENDING", "APPROVED")).toBe(true);
    expect(canTransition("PENDING", "ESCALATED")).toBe(true);
    expect(canTransition("ESCALATED", "REJECTED")).toBe(true);
    expect(canTransition("ESCALATED", "ESCALATED")).toBe(false);
    expect(canTransition("APPROVED", "REJECTED")).toBe(false);
    expect(canTransition("REJECTED", "APPROVED")).toBe(false);
    expect(canTransition("APPROVED", "PENDING")).toBe(false);
  });

  it("treats approved and rejected as final", () => {
    expect(isFinal("APPROVED")).toBe(true);
    expect(isFinal("REJECTED")).toBe(true);
    expect(isFinal("PENDING")).toBe(false);
    expect(isFinal("ESCALATED")).toBe(false);
    expect(decisionsForStatus("ESCALATED")).toEqual(["APPROVE", "REJECT"]);
  });

  it("requires a non-blank reason to reject or escalate", () => {
    expect(validateReason("REJECT", "")).toMatchObject({ ok: false });
    expect(validateReason("ESCALATE", "   ")).toMatchObject({ ok: false });
    expect(validateReason("REJECT", null)).toMatchObject({ ok: false });
    expect(validateReason("APPROVE", "")).toEqual({ ok: true, reason: null });
    expect(validateReason("REJECT", "  bad docs ")).toEqual({ ok: true, reason: "bad docs" });
    expect(validateReason("REJECT", "x".repeat(1001))).toMatchObject({ ok: false });
  });
});

describe("permission policy", () => {
  it("lets only the assigned reviewer decide a pending case", () => {
    const c = withCase({ status: "PENDING", assigneeId: PRIYA.id });
    expect(canDecide(PRIYA, c, "APPROVE")).toBe(true);
    expect(canDecide(DANIEL, c, "APPROVE")).toBe(false);
    expect(canDecide(ADMIN, c, "APPROVE")).toBe(false);
    expect(canDecide(VIEWER, c, "APPROVE")).toBe(false);
  });

  it("lets only administrators assign pending cases", () => {
    expect(canAssign(ADMIN, withCase({ status: "PENDING" }))).toBe(true);
    expect(canAssign(ADMIN, withCase({ status: "APPROVED" }))).toBe(false);
    expect(canAssign(PRIYA, withCase({ status: "PENDING" }))).toBe(false);
    expect(canAssign(VIEWER, withCase({ status: "PENDING" }))).toBe(false);
  });

  it("explains why no actions are available", () => {
    expect(permissionsFor(VIEWER, base).restriction).toMatch(/view-only/i);
    expect(permissionsFor(DANIEL, base, "Priya Shah").restriction).toMatch(/assigned to Priya Shah/);
    expect(permissionsFor(PRIYA, withCase({ status: "APPROVED" })).restriction).toMatch(/finalized/);
    expect(permissionsFor(PRIYA, base)).toEqual({ canAssign: false, decisions: ["APPROVE", "REJECT", "ESCALATE"], restriction: null });
  });
});
