# Acceptance criteria

Seed at least 12 fictional KYC cases and four demo identities: one administrator, two reviewers, and one view-only user.

| Test | Expected result |
|---|---|
| Queue | Cases can be searched and filtered by status and risk. |
| Case details | Assignment, current status, case information, and history are visible. |
| Assigned reviewer | Can approve, reject, or escalate an assigned pending case. |
| Required explanation | Reject and escalate cannot proceed with an empty reason. |
| Administrator | Can assign pending cases to reviewers. |
| View-only user | Cannot change cases, including through direct server requests. |
| Wrong reviewer | Cannot decide a case assigned to someone else. |
| Finalized case | Cannot be finalized again or changed through an invalid transition. |
| Audit history | Each successful change records actor, action, time, and any required reason. |
| Persistence | Decisions and history survive refresh and application restart. |
| Failed operation | Reports an error without leaving partial updates or a misleading audit record. |
| Setup | A new developer can run the app and tests using the README. |
| Integration separation | Tests can exercise business rules with simulated identity and data services, without a real corporate connection. |

Automate tests for permissions, invalid transitions, persistence, and audit consistency. Demonstrate a successful review and a prohibited action in the running application. Report actual test outcomes and remaining limitations.
