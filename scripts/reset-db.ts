import fs from "node:fs";
import path from "node:path";
import { buildSeedData } from "../src/kyc/data/seed";
import { SqliteKycDataService } from "../src/kyc/data/sqlite";

/** Deletes the local SQLite database and reseeds the fictional KYC cases. */
const dbPath = process.env.KYC_DB_PATH ?? path.join(process.cwd(), "data", "kyc.db");
for (const suffix of ["", "-wal", "-shm"]) fs.rmSync(dbPath + suffix, { force: true });
const db = new SqliteKycDataService(dbPath);
db.seedIfEmpty(buildSeedData());
db.close();
console.log(`Reset ${path.relative(process.cwd(), dbPath)} with ${buildSeedData().cases.length} fictional cases.`);
