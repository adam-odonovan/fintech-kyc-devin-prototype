import { DEMO_EMPLOYEES, DemoCookieIdentityProvider, InMemoryEmployeeDirectory } from "@/core/identity/demo";
import type { Employee } from "@/core/identity/types";
import { InMemoryKycDataService } from "@/kyc/data/memory";
import { buildSeedData } from "@/kyc/data/seed";
import type { KycDataService } from "@/kyc/data/types";
import { KycService, type Clock } from "@/kyc/service/kyc-service";
import type { AppContainer } from "@/server/container";

const byId = (id: string) => DEMO_EMPLOYEES.find((e) => e.id === id) as Employee;
export const ADMIN = byId("emp-admin-01");
export const PRIYA = byId("emp-rev-01");
export const DANIEL = byId("emp-rev-02");
export const VIEWER = byId("emp-view-01");

/** Seeded fixtures (see src/kyc/data/seed.ts). */
export const CASES = {
  pendingPriya: "KYC-1001",
  pendingDaniel: "KYC-1002",
  pendingUnassigned: "KYC-1004",
  escalated: "KYC-1006",
  approved: "KYC-1007",
  rejected: "KYC-1010",
};

export const fixedClock = (iso = "2026-12-01T12:00:00.000Z"): Clock => ({ now: () => new Date(iso) });

export function makeService(data: KycDataService = new InMemoryKycDataService(buildSeedData())) {
  const directory = new InMemoryEmployeeDirectory();
  return { data, directory, service: new KycService({ data, directory, clock: fixedClock() }) };
}

export function makeContainer(data: KycDataService = new InMemoryKycDataService(buildSeedData())): AppContainer {
  const { directory, service } = makeService(data);
  return { data, directory, kyc: service, identity: new DemoCookieIdentityProvider(directory), demoIdentity: true };
}
