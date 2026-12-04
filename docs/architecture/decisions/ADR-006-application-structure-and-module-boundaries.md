- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-002 — Modular Monolith Architecture

Context
This decision will define how the Next.js application is organized internally.

The stack and the modular monolith are already accepted. This record is reserved for the folder layout, where module code lives, and how the Teacher Workspace and the Student Learning Space are separated inside one application.

Decision
Not decided.

To be resolved
- Where application modules live in the Next.js project.
- How the Teacher Workspace and the Student Learning Space are separated in the application structure.
- How a module exposes its interface to the rest of the application.
- Which boundaries exist only as structure, and which are implemented for the pilot.

Does not change
- ADR-001: one Next.js application, TypeScript, and one deployment.
- ADR-002: a modular monolith. This record does not reopen that architecture or introduce separate services.
