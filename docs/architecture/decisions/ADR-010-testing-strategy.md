- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-002 — Modular Monolith Architecture; ADR-003 — Database and Data Access Strategy; ADR-004 — Authentication and Authorization Strategy

Context
This decision will define unit, integration, and end-to-end testing.

ADR-004 requires server-side authorization to be implemented and tested across protected pages, server actions, API endpoints, and access to learning data. This record is reserved for how those tests, and the rest of the pilot's tests, are organized and run.

Decision
Not decided.

To be resolved
- What unit, integration, and end-to-end tests cover for the pilot.
- How authorization checks are tested on the server.
- How tests replace external providers and the database.
- Which tests must pass before a change is accepted.

Does not change
- ADR-002: tests should be able to target a module without turning the pilot into separately deployed services.
- ADR-004: authorization remains server-side. Tests do not replace those checks.
