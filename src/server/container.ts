import path from "node:path";
import { DemoCookieIdentityProvider, InMemoryEmployeeDirectory } from "@/core/identity/demo";
import type { EmployeeDirectory, IdentityProvider } from "@/core/identity/types";
import { buildSeedData } from "@/kyc/data/seed";
import { SqliteKycDataService } from "@/kyc/data/sqlite";
import type { KycDataService } from "@/kyc/data/types";
import { KycService } from "@/kyc/service/kyc-service";

/**
 * Composition root: the only place that chooses concrete adapters.
 * Swap the demo identity/directory/data implementations for corporate
 * clients here without touching business logic or UI.
 */
export interface AppContainer {
  identity: IdentityProvider;
  directory: EmployeeDirectory;
  data: KycDataService;
  kyc: KycService;
  /** True when the demo-user selector and demo session endpoints are enabled. */
  demoIdentity: boolean;
}

const globalForContainer = globalThis as unknown as { __kycContainer?: AppContainer };

export function createDefaultContainer(): AppContainer {
  const dbPath = process.env.KYC_DB_PATH ?? path.join(process.cwd(), "data", "kyc.db");
  const data = new SqliteKycDataService(dbPath, {
    simulateAuditWriteFailure: process.env.KYC_SIMULATE_AUDIT_FAILURE === "true",
  });
  data.seedIfEmpty(buildSeedData());
  const directory = new InMemoryEmployeeDirectory();
  return {
    identity: new DemoCookieIdentityProvider(directory),
    directory,
    data,
    kyc: new KycService({ data, directory }),
    demoIdentity: true,
  };
}

export function getContainer(): AppContainer {
  globalForContainer.__kycContainer ??= createDefaultContainer();
  return globalForContainer.__kycContainer;
}

/** Test hook: replace adapters with simulated services. */
export function setContainer(container: AppContainer | undefined) {
  globalForContainer.__kycContainer = container;
}
