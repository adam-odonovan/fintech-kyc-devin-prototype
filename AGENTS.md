# Engineering instructions

Read `docs/ARCHITECTURE.md`, `docs/ACCEPTANCE_TESTS.md`, and `docs/UI_DESIGN.md` before implementation.

## Build
- Deliver a working, maintainable KYC review application.
- Follow the architecture's identity and data interfaces and keep business logic independent of the user interface and data source.
- Use fictional data and clearly labeled demo identities. Do not commit secrets.

## Verify
- Enforce permissions and validate changes on the server.
- Save case decisions and audit records consistently.
- Test workflows, unauthorized actions, invalid changes, and persistence. Report actual results.

## Deliver
- Work on a feature branch and open a pull request to `main`. Do not merge it.
- Document setup, key technical choices, tests, limitations, and future corporate integrations in `README.md` and the pull request.
