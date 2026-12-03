import { conflict, notFound } from "@/core/errors";
import type { AuditEvent, KycCase } from "../domain/types";
import { matchesQuery, type CaseChange, type CaseQuery, type KycDataService, type SeedData } from "./types";

const clone = <T>(v: T): T => structuredClone(v);

/** Non-persistent implementation for tests and local experiments. */
export class InMemoryKycDataService implements KycDataService {
  private cases = new Map<string, KycCase>();
  private events: AuditEvent[] = [];
  private nextEventId = 1;

  constructor(seed?: SeedData) {
    seed?.cases.forEach((c) => this.cases.set(c.id, clone(c)));
    seed?.events.forEach((e) => this.events.push({ ...clone(e), id: String(this.nextEventId++) }));
  }

  async listCases(query?: CaseQuery) {
    return [...this.cases.values()].filter((c) => matchesQuery(c, query)).map(clone);
  }

  async getCase(id: string) {
    const c = this.cases.get(id);
    return c ? clone(c) : null;
  }

  async listAuditEvents(caseId: string) {
    return this.events.filter((e) => e.caseId === caseId).map(clone);
  }

  async commitChange(change: CaseChange) {
    const current = this.cases.get(change.caseId);
    if (!current) throw notFound(`Case ${change.caseId} was not found.`);
    if (current.version !== change.expectedVersion) {
      throw conflict("This case was changed by someone else. Reload and try again.");
    }
    // Build both records before mutating anything so a failure leaves no partial state.
    const kycCase: KycCase = {
      ...clone(current),
      ...change.update,
      updatedAt: change.updatedAt,
      version: current.version + 1,
    };
    const event: AuditEvent = { ...clone(change.event), id: String(this.nextEventId), caseId: change.caseId };
    this.cases.set(kycCase.id, kycCase);
    this.events.push(event);
    this.nextEventId++;
    return { kycCase: clone(kycCase), event: clone(event) };
  }
}
