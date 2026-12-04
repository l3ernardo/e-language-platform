- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-002 — Modular Monolith Architecture; ADR-003 — Database and Data Access Strategy

Context
This decision will define how modules, the UI, and backend operations communicate.

ADR-001 left API conventions and boundaries open. This record is reserved for how the Teacher Workspace and the Student Learning Space call server-side operations, and how modules call each other inside the one application.

Decision
Not decided.

To be resolved
- Which server mechanisms the UI uses for protected operations.
- How one module calls another without reading that module's private data.
- How external adapters are reached from application code.
- What is considered a public application boundary versus an internal call.

Does not change
- ADR-001: one full-stack Next.js application, not a separately deployed frontend and backend.
- ADR-003: the UI does not become a second way to reach Prisma. Database access stays behind application services and data-access abstractions.
