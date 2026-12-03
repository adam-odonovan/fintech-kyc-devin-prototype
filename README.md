# fintech-kyc-devin-prototype

Internal **KYC review** application — a proof of concept for Devin-assisted internal financial tools. Compliance staff review fictional customer KYC cases, assign them, and approve / reject / escalate them with a full audit trail.

> All customers, employees and records are **fictional**. Identity and data services are **simulated** and clearly labeled as demo in the UI.

## Quick start

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev            # http://localhost:3000 (creates and seeds data/kyc.db on first run)
```

Production build:

```bash
npm run build
npm start              # http://localhost:3000
```

Open the app, pick a demo employee on the sign-in page, and switch identity at any time with the **Demo user** selector in the header.

| Demo employee | Role | Can do |
| --- | --- | --- |
| Alex Morgan | Administrator | View all; assign / reassign pending cases; decide escalated cases |
| Priya Shah | Reviewer | View all; decide pending cases assigned to her |
| Daniel Okafor | Reviewer | View all; decide pending cases assigned to him |
| Jordan Lee | View-only | View all; no changes |

### Useful commands

| Command | Purpose |
| --- | --- |
| `npm run db:reset` | Delete and reseed the local database (14 fictional cases) |
| `npm test` | Unit + integration tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright; builds the app and uses a separate `data/e2e.db`) |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |

First Playwright run: `npx playwright install chromium`.

Environment variables (all optional, no secrets required):

| Variable | Default | Purpose |
| --- | --- | --- |
| `KYC_DB_PATH` | `data/kyc.db` | SQLite file location |
| `KYC_SIMULATE_AUDIT_FAILURE` | unset | `true` makes every audit write fail, to demonstrate rollback |

> `better-sqlite3` is a native module: run the app with the same Node.js version used for `npm install` (otherwise you'll see a `NODE_MODULE_VERSION` error; re-run `npm rebuild better-sqlite3`).

## Workflow rules

```
PENDING ──approve──▶ APPROVED  (final)
PENDING ──reject───▶ REJECTED  (final, reason required)
PENDING ──escalate─▶ ESCALATED (reason required)
ESCALATED ─approve/reject─▶ APPROVED / REJECTED (administrator only)
```

- Only the **assigned reviewer** can decide a pending case; administrators assign / reassign pending cases.
- Finalized cases (approved / rejected) can never change again.
- Every change writes an audit event: actor, role, action, time, status transition, assignment and reason.
- Every mutation sends the case `version` it was based on; stale writes are rejected (`409 CONFLICT`) so two reviewers cannot overwrite each other.
- All rules are enforced on the server — the UI only hides controls for convenience. Direct API calls get `401`/`403`/`409`/`422` with a consistent `{ error: { code, message } }` body.

## Architecture & technology decisions

| Choice | Why |
| --- | --- |
| **Next.js 15 (App Router) + React 19 + TypeScript** | One deployable for UI and API; server components fetch data through the same service as the API, so permissions live in one place. |
| **Tailwind CSS** + small in-repo UI kit | Navy / white / gray / teal design tokens in `tailwind.config.ts`; reusable `Button`, `Badge`, `Card`, `Alert`, `Field`, `Toast` … in `src/components/ui`. |
| **SQLite (better-sqlite3)** | Zero-setup persistence; real transactions for atomic case + audit writes; append-only triggers on the audit table. |
| **zod** | Validates request bodies and query filters at the HTTP boundary. |
| **Vitest + Playwright** | Fast business-rule tests without a server; real-browser acceptance tests. |

```
src/
  core/                 framework-free, reusable across internal apps
    identity/types.ts   IdentityProvider, EmployeeDirectory, Employee, Role
    identity/demo.ts    demo employees + cookie-based demo IdentityProvider
    errors.ts           AppError codes (FORBIDDEN, CONFLICT, …)
  kyc/
    domain/             workflow (state machine) + policy (permissions) – pure functions
    data/types.ts       KycDataService interface
    data/sqlite.ts      persistent adapter (transactions, append-only audit)
    data/memory.ts      in-memory adapter for tests / experiments
    data/seed.ts        14 fictional cases
    service/            KycService – all business rules; depends only on interfaces
  server/
    container.ts        composition root – the ONLY place adapters are chosen
    api/, http.ts       thin route handlers: auth → validate → service → JSON
  components/           UI kit, layout, KYC components
  app/                  Next.js pages and API routes
```

### Replacing the simulated services

Edit `src/server/container.ts` only:

- **Identity** — implement `IdentityProvider.resolve(ctx)` to validate the corporate SSO session (e.g. OIDC token or trusted gateway header) and map groups to `administrator` / `reviewer` / `viewer`; implement `EmployeeDirectory` against the HR / directory API (used to list assignable reviewers). Remove the demo session API and identity selector.
- **Data** — implement `KycDataService` against the managed business data service. `commitChange` must apply the case update and the audit event atomically and honour `expectedVersion`. The SQLite adapter and `tests/integration/sqlite.test.ts` are the reference contract.

`KycService`, the domain rules, the UI and all unit tests are unchanged by either swap.

## Branding & appearance

The app is branded for **Aurelith Financial**, a fictional company. All identity assets live in one place so other internal apps can reuse or replace them:

| What | Where |
|---|---|
| Company name, product name, tagline, disclaimer, asset paths | `src/brand/config.ts` |
| Logo mark (header, sign-in) and favicon | `public/brand/mark.svg`, `public/brand/favicon.svg` |
| Navy/teal palette used by Tailwind | `src/brand/palette.ts` (imported by `tailwind.config.ts`) |
| Logo + wordmark component | `src/brand/BrandLogo.tsx` |

To rebrand, edit `config.ts`, drop in new SVGs, and adjust the palette. The mark is a self-contained tile, so it reads on the navy header in both themes and on light browser tabs.

**Light/Dark themes.** The header toggle switches between the original light theme and a dark theme (deep navy surfaces, restrained teal accents, translucent risk/status badges with distinct red, amber, teal, sky and emerald hues). The choice is stored in the `ui_theme` cookie for one year, and the server renders the saved theme so a refresh shows no flash. Theme code lives in `src/components/theme/`; components use Tailwind `dark:` variants (`darkMode: "class"`).

## Test results

Run on this branch (Node 20, Linux):

| Suite | Result |
| --- | --- |
| `npm test` (Vitest: workflow, service, SQLite, API) | **46 / 46 passed** |
| `npm run test:e2e` (Playwright, Chromium) | **7 / 7 passed** |
| `npm run typecheck` | passed |
| `npm run lint` | no warnings or errors |
| `npm run build` | passed |

Coverage of the acceptance criteria:

- **Permissions** — view-only, wrong reviewer, reviewer assigning, unauthenticated and forged-identity requests rejected by service and API (unit + integration + E2E direct requests).
- **Invalid transitions** — finalized cases cannot be re-decided or reassigned; reviewers cannot decide escalations; missing / blank / over-long reasons rejected.
- **Persistence** — decisions and audit history survive a database reopen (integration) and a page reload (E2E); seed runs only once.
- **Audit consistency & failures** — simulated audit-write failures and stale versions roll back the case update entirely (memory and SQLite adapters, and via the API); audit rows cannot be updated or deleted.
- **Browser workflows** — queue search, status/risk filters and per-reviewer assignment filter (options loaded from the employee directory); reviewer reject flow with required-reason validation; admin assignment then escalation by the new reviewer after switching demo identity; view-only user sees no actions; brand logo/favicon render and the Light/Dark choice survives a page refresh.

Intentional failure tests print `Unexpected data service error` to stderr — this is expected.

## Known limitations

- **Demo identity is not security.** The `demo_employee_id` cookie can be set by anyone; it exists only to simulate corporate SSO. Do not deploy as-is.
- **Local SQLite** is single-node and stored on disk; not suitable for multi-instance hosting.
- No document upload / viewing, case creation UI, notifications, pagination or reporting.
- Reviewers cannot reassign or return a case; administrators decide escalations directly (no second-level reviewer role).
- Times are shown in UTC; no localisation.
- Tested on desktop (1440px) and tablet (820px) Chromium; not tuned for phones.

## Future corporate integrations

- Corporate SSO (OIDC / SAML via gateway) → `IdentityProvider`; directory / HR groups → roles and `EmployeeDirectory`.
- Managed KYC / customer data service → `KycDataService`; forward audit events to the corporate audit / SIEM pipeline.
- Screening (sanctions / PEP / adverse media) and document-verification providers to populate case data.
- Centralised logging and monitoring in place of `console.error` in `KycService`.
