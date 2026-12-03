import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { conflict, notFound } from "@/core/errors";
import type { AuditEvent, KycCase } from "../domain/types";
import type { CaseChange, CaseQuery, KycDataService, SeedData } from "./types";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cases (
  id            TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_type TEXT NOT NULL CHECK (customer_type IN ('INDIVIDUAL','BUSINESS')),
  country       TEXT NOT NULL,
  risk_level    TEXT NOT NULL CHECK (risk_level IN ('LOW','MEDIUM','HIGH')),
  risk_score    INTEGER NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('PENDING','ESCALATED','APPROVED','REJECTED')),
  assignee_id   TEXT,
  submitted_at  TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  version       INTEGER NOT NULL,
  profile_json  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id      TEXT NOT NULL REFERENCES cases(id),
  action       TEXT NOT NULL,
  actor_id     TEXT NOT NULL,
  actor_name   TEXT NOT NULL,
  actor_role   TEXT NOT NULL,
  occurred_at  TEXT NOT NULL,
  reason       TEXT,
  from_status  TEXT,
  to_status    TEXT,
  details_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_audit_case ON audit_events(case_id, id);
-- Audit history is append-only.
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
`;

interface CaseRow {
  id: string;
  customer_name: string;
  customer_type: KycCase["customerType"];
  country: string;
  risk_level: KycCase["riskLevel"];
  risk_score: number;
  status: KycCase["status"];
  assignee_id: string | null;
  submitted_at: string;
  updated_at: string;
  version: number;
  profile_json: string;
}

interface EventRow {
  id: number;
  case_id: string;
  action: AuditEvent["action"];
  actor_id: string;
  actor_name: string;
  actor_role: AuditEvent["actorRole"];
  occurred_at: string;
  reason: string | null;
  from_status: AuditEvent["fromStatus"];
  to_status: AuditEvent["toStatus"];
  details_json: string;
}

const toCase = (r: CaseRow): KycCase => ({
  id: r.id,
  customerName: r.customer_name,
  customerType: r.customer_type,
  country: r.country,
  riskLevel: r.risk_level,
  riskScore: r.risk_score,
  status: r.status,
  assigneeId: r.assignee_id,
  submittedAt: r.submitted_at,
  updatedAt: r.updated_at,
  version: r.version,
  profile: JSON.parse(r.profile_json),
});

const toEvent = (r: EventRow): AuditEvent => ({
  id: String(r.id),
  caseId: r.case_id,
  action: r.action,
  actorId: r.actor_id,
  actorName: r.actor_name,
  actorRole: r.actor_role,
  occurredAt: r.occurred_at,
  reason: r.reason,
  fromStatus: r.from_status,
  toStatus: r.to_status,
  details: JSON.parse(r.details_json),
});

export interface SqliteOptions {
  /**
   * Demo/test fault injection: throw after the case row is updated but before
   * the audit event is written, to prove the transaction rolls back.
   */
  simulateAuditWriteFailure?: boolean;
}

/** Persistent local implementation backed by a SQLite file. */
export class SqliteKycDataService implements KycDataService {
  readonly db: Database.Database;

  constructor(filename: string, private readonly options: SqliteOptions = {}) {
    if (filename !== ":memory:") fs.mkdirSync(path.dirname(filename), { recursive: true });
    this.db = new Database(filename);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.db.exec(SCHEMA);
  }

  close() {
    this.db.close();
  }

  /** Drops and recreates all tables in place, so open connections see the reseeded data. */
  resetAndSeed(seed: SeedData) {
    this.db.transaction(() => {
      this.db.exec("DROP TABLE IF EXISTS audit_events; DROP TABLE IF EXISTS cases;");
      this.db.exec(SCHEMA);
      this.seedIfEmpty(seed);
    })();
  }

  isEmpty(): boolean {
    const row = this.db.prepare("SELECT COUNT(*) AS n FROM cases").get() as { n: number };
    return row.n === 0;
  }

  /** Inserts seed data in one transaction if the database has no cases. */
  seedIfEmpty(seed: SeedData): boolean {
    if (!this.isEmpty()) return false;
    const insertCase = this.db.prepare(`INSERT INTO cases VALUES
      (@id, @customerName, @customerType, @country, @riskLevel, @riskScore, @status, @assigneeId, @submittedAt, @updatedAt, @version, @profileJson)`);
    const insertEvent = this.prepareInsertEvent();
    this.db.transaction(() => {
      for (const c of seed.cases) insertCase.run({ ...c, profileJson: JSON.stringify(c.profile) });
      for (const e of seed.events) insertEvent.run(this.eventParams(e.caseId, e));
    })();
    return true;
  }

  async listCases(query: CaseQuery = {}) {
    const where: string[] = [];
    const params: Record<string, unknown> = {};
    if (query.status) {
      where.push("status = @status");
      params.status = query.status;
    }
    if (query.risk) {
      where.push("risk_level = @risk");
      params.risk = query.risk;
    }
    if (query.assigneeId === null) {
      where.push("assignee_id IS NULL");
    } else if (query.assigneeId !== undefined) {
      where.push("assignee_id = @assignee");
      params.assignee = query.assigneeId;
    }
    const search = query.search?.trim().toLowerCase();
    if (search) {
      where.push("(lower(id) LIKE @search ESCAPE '\\' OR lower(customer_name) LIKE @search ESCAPE '\\')");
      params.search = `%${search.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    }
    const sql = `SELECT * FROM cases ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id`;
    return (this.db.prepare(sql).all(params) as CaseRow[]).map(toCase);
  }

  async getCase(id: string) {
    const row = this.db.prepare("SELECT * FROM cases WHERE id = ?").get(id) as CaseRow | undefined;
    return row ? toCase(row) : null;
  }

  async listAuditEvents(caseId: string) {
    const rows = this.db.prepare("SELECT * FROM audit_events WHERE case_id = ? ORDER BY id").all(caseId) as EventRow[];
    return rows.map(toEvent);
  }

  async commitChange(change: CaseChange) {
    const run = this.db.transaction(() => {
      const current = this.db.prepare("SELECT * FROM cases WHERE id = ?").get(change.caseId) as CaseRow | undefined;
      if (!current) throw notFound(`Case ${change.caseId} was not found.`);
      const next = {
        status: change.update.status ?? current.status,
        assignee_id: change.update.assigneeId !== undefined ? change.update.assigneeId : current.assignee_id,
      };
      const result = this.db
        .prepare(`UPDATE cases SET status = @status, assignee_id = @assignee_id, updated_at = @updated_at,
                  version = version + 1 WHERE id = @id AND version = @expected`)
        .run({ ...next, updated_at: change.updatedAt, id: change.caseId, expected: change.expectedVersion });
      if (result.changes !== 1) throw conflict("This case was changed by someone else. Reload and try again.");

      if (this.options.simulateAuditWriteFailure) {
        throw new Error("Simulated audit store failure");
      }
      const info = this.prepareInsertEvent().run(this.eventParams(change.caseId, change.event));
      const caseRow = this.db.prepare("SELECT * FROM cases WHERE id = ?").get(change.caseId) as CaseRow;
      const eventRow = this.db.prepare("SELECT * FROM audit_events WHERE id = ?").get(info.lastInsertRowid) as EventRow;
      return { kycCase: toCase(caseRow), event: toEvent(eventRow) };
    });
    return run.immediate();
  }

  private prepareInsertEvent() {
    return this.db.prepare(`INSERT INTO audit_events
      (case_id, action, actor_id, actor_name, actor_role, occurred_at, reason, from_status, to_status, details_json)
      VALUES (@caseId, @action, @actorId, @actorName, @actorRole, @occurredAt, @reason, @fromStatus, @toStatus, @detailsJson)`);
  }

  private eventParams(caseId: string, e: Omit<AuditEvent, "id" | "caseId">) {
    return {
      caseId,
      action: e.action,
      actorId: e.actorId,
      actorName: e.actorName,
      actorRole: e.actorRole,
      occurredAt: e.occurredAt,
      reason: e.reason,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      detailsJson: JSON.stringify(e.details ?? {}),
    };
  }
}
