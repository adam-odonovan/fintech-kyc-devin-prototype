import { expect, test, type Page } from "@playwright/test";

/** Uses the clearly labeled demo identity, exactly as the header selector does. */
async function signInAs(page: Page, employeeId: string) {
  const res = await page.request.post("/api/session", { data: { employeeId } });
  expect(res.ok()).toBe(true);
}

test.describe.configure({ mode: "serial" });

test("queue can be searched and filtered by status and risk", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByTestId("sign-in-emp-view-01").click();
  await expect(page.getByRole("heading", { name: "Case queue" })).toBeVisible();
  await expect(page.getByTestId("result-count")).toHaveText("14 of 14 cases");

  await page.getByLabel("Search").fill("northwind");
  await expect(page.getByTestId("result-count")).toHaveText("1 of 14 cases");
  await expect(page.getByTestId("case-row-KYC-1002")).toBeVisible();

  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Status").selectOption("APPROVED");
  await expect(page.getByTestId("result-count")).toHaveText("2 of 14 cases");
  await page.getByLabel("Risk").selectOption("HIGH");
  await expect(page.getByTestId("result-count")).toHaveText("0 of 14 cases");
  await expect(page.getByText("No cases match these filters")).toBeVisible();
  await page.getByLabel("Status").selectOption("PENDING");
  const rows = page.locator("[data-testid^=case-row-]");
  await expect(rows).toHaveCount(3);
  for (const row of await rows.all()) {
    await expect(row).toContainText("High risk");
    await expect(row).toContainText("Pending review");
  }
});

test("assignment filter lists each reviewer and combines with other filters", async ({ page }) => {
  await signInAs(page, "emp-admin-01");
  await page.goto("/cases");
  const assignment = page.getByLabel("Assignment");
  await expect(assignment.locator("option")).toHaveText(["Anyone", "Unassigned", "Priya Shah", "Daniel Okafor"]);

  await assignment.selectOption({ label: "Daniel Okafor" });
  await expect(page).toHaveURL(/assignee=emp-rev-02/);
  await expect(page.getByTestId("result-count")).toHaveText("6 of 14 cases");
  const rows = page.locator("[data-testid^=case-row-]");
  for (const row of await rows.all()) await expect(row).toContainText("Daniel Okafor");

  await page.getByLabel("Status").selectOption("PENDING");
  await expect(page.getByTestId("result-count")).toHaveText("3 of 14 cases");
  await page.getByLabel("Risk").selectOption("HIGH");
  await expect(page.getByTestId("result-count")).toHaveText("1 of 14 cases");
  await expect(page.getByTestId("case-row-KYC-1002")).toBeVisible();

  await page.getByLabel("Risk").selectOption("");
  await page.getByLabel("Search").fill("helix");
  await expect(page.getByTestId("result-count")).toHaveText("1 of 14 cases");
  await expect(page.getByTestId("case-row-KYC-1008")).toBeVisible();
  await assignment.selectOption({ label: "Priya Shah" });
  await expect(page.getByTestId("result-count")).toHaveText("0 of 14 cases");
  await expect(page).toHaveURL(/q=helix/);
  await expect(page.getByLabel("Status")).toHaveValue("PENDING");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByTestId("result-count")).toHaveText("14 of 14 cases");
  await expect(assignment).toHaveValue("");

  await page.goto("/cases?assignee=emp-unknown");
  await expect(assignment).toHaveValue("");
  await expect(page.getByTestId("result-count")).toHaveText("14 of 14 cases");

  await signInAs(page, "emp-rev-01");
  await page.goto("/cases");
  await expect(assignment.locator("option")).toHaveText(["Anyone", "Assigned to me", "Unassigned", "Priya Shah", "Daniel Okafor"]);
});

test("assigned reviewer completes a review; reason is required; result persists", async ({ page }) => {
  await signInAs(page, "emp-rev-01");
  await page.goto("/cases/KYC-1009");
  await expect(page.getByText("Assigned to Priya Shah (you)")).toBeVisible();

  await page.getByRole("button", { name: "Reject" }).click();
  await page.getByRole("button", { name: "Confirm rejection" }).click();
  await expect(page.getByText("Enter a reason to reject this case.")).toBeVisible();
  await page.reload();
  await expect(page.locator("main").getByText("Pending review").first()).toBeVisible();

  await page.getByRole("button", { name: "Reject" }).click();
  await page.getByLabel(/Reason/).fill("Client contracts could not be verified.");
  await page.getByRole("button", { name: "Confirm rejection" }).click();
  await expect(page.getByText("Case KYC-1009 rejected.")).toBeVisible();
  await expect(page.getByTestId("restriction")).toHaveText(/finalized/);
  const latest = page.getByTestId("audit-event").first();
  await expect(latest).toContainText("Rejected by Priya Shah");
  await expect(latest).toContainText("Client contracts could not be verified.");

  await page.reload();
  await expect(page.getByTestId("audit-event").first()).toContainText("Rejected by Priya Shah");
  await expect(page.getByTestId("decision-panel")).toHaveCount(0);
});

test("administrator assigns a case; the new reviewer escalates it", async ({ page }) => {
  await signInAs(page, "emp-admin-01");
  await page.goto("/cases/KYC-1005");
  await expect(page.getByTestId("decision-panel")).toHaveCount(0);
  await page.getByLabel("Assign to reviewer").selectOption("emp-rev-02");
  await page.getByRole("button", { name: "Assign case" }).click();
  await expect(page.getByText("Case KYC-1005 assigned to Daniel Okafor.")).toBeVisible();
  await expect(page.getByTestId("audit-event").first()).toContainText("Assigned by Alex Morgan");

  await page.getByTestId("demo-user-select").selectOption("emp-rev-02");
  await expect(page.getByText("Now acting as Daniel Okafor")).toBeVisible();
  await page.getByRole("button", { name: "Escalate" }).click();
  await page.getByLabel(/Reason/).fill("Cash-intensive business; proof of address expired.");
  await page.getByRole("button", { name: "Confirm escalation" }).click();
  await expect(page.getByText("Case KYC-1005 escalated.")).toBeVisible();
  await expect(page.getByTestId("restriction")).toHaveText(/decided by an administrator/);
});

test("view-only user sees no actions and is refused by the server", async ({ page }) => {
  await signInAs(page, "emp-view-01");
  await page.goto("/cases/KYC-1001");
  await expect(page.getByTestId("restriction")).toHaveText(/view-only/);
  await expect(page.getByTestId("decision-panel")).toHaveCount(0);
  await expect(page.getByTestId("assign-panel")).toHaveCount(0);

  const decide = await page.request.post("/api/cases/KYC-1001/decision", { data: { decision: "APPROVE", expectedVersion: 2 } });
  expect(decide.status()).toBe(403);
  const assign = await page.request.post("/api/cases/KYC-1004/assign", { data: { reviewerId: "emp-rev-01", expectedVersion: 1 } });
  expect(assign.status()).toBe(403);

  await page.reload();
  await expect(page.getByTestId("audit-event")).toHaveCount(2);
});

test("wrong reviewer and finalized cases are refused", async ({ page }) => {
  await signInAs(page, "emp-rev-02");
  await page.goto("/cases/KYC-1001");
  await expect(page.getByTestId("restriction")).toHaveText(/assigned to Priya Shah/);
  const wrong = await page.request.post("/api/cases/KYC-1001/decision", { data: { decision: "APPROVE", expectedVersion: 2 } });
  expect(wrong.status()).toBe(403);

  await signInAs(page, "emp-rev-01");
  const again = await page.request.post("/api/cases/KYC-1007/decision", { data: { decision: "REJECT", reason: "Re-open", expectedVersion: 3 } });
  expect(again.status()).toBe(409);
  expect((await again.json()).error.code).toBe("INVALID_TRANSITION");
});

test("brand logo and favicon render, and the chosen theme survives a refresh", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByTestId("brand-mark")).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /\/brand\/favicon\.svg/);
  expect((await page.request.get("/brand/favicon.svg")).ok()).toBe(true);
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);

  await page.getByTestId("theme-dark").click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);

  await signInAs(page, "emp-rev-01");
  await page.goto("/cases");
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByTestId("theme-dark")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("brand-mark")).toBeVisible();

  await page.getByTestId("theme-light").click();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
  await expect(page.getByTestId("theme-light")).toHaveAttribute("aria-pressed", "true");
});
