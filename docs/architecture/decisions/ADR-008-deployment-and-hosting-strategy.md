- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-003 — Database and Data Access Strategy

Context
This decision will decide where and how the application runs.

ADR-001 left the hosting provider and deployment platform open. This record is reserved for how the single Next.js application and PostgreSQL are hosted, configured, and promoted for the pilot.

Decision
Not decided.

To be resolved
- Where the Next.js application is hosted.
- Where PostgreSQL is hosted, and how the application connects to it.
- How environment configuration and secrets are supplied.
- How a change is deployed for the pilot.

Does not change
- ADR-001: one application deployment, not separately deployed frontend and backend applications.
- ADR-003: PostgreSQL remains the database. This record does not choose a different database.
