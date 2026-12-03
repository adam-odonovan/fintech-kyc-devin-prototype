import { loadEnvConfig } from "@next/env";
import path from "node:path";
import { buildSeedData } from "../src/kyc/data/seed";
import { SqliteKycDataService } from "../src/kyc/data/sqlite";

/** Resets the local SQLite database in place and reseeds the fictional KYC cases. */
loadEnvConfig(process.cwd(), true);
const dbPath = process.env.KYC_DB_PATH ?? path.join(process.cwd(), "data", "kyc.db");
const db = new SqliteKycDataService(dbPath);
db.resetAndSeed(buildSeedData());
db.close();
console.log(`Reset ${path.relative(process.cwd(), dbPath)} with ${buildSeedData().cases.length} fictional cases.`);
