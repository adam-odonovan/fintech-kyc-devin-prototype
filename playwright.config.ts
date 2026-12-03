import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** E2E runs a production build against a fresh, separate SQLite file. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: `npm run build && npm run db:reset && next start -p ${PORT}`,
    url: `http://localhost:${PORT}/sign-in`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { KYC_DB_PATH: "data/e2e.db", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
