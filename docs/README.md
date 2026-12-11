# Documentation

This index lists the project documents that exist today and the status recorded in each file.

The project orientation, pilot direction, working principles, and delivery rules remain in the root [README.md](../README.md). That document is an initial draft, version 0.2. It is not a product requirements document, a technical specification, or authorization to implement every capability it describes.

Documents named in the root README and not listed below have not been created. In particular, `docs/product/business-rules.md` and `docs/product/open-questions.md` do not exist. Do not treat their absence as an approved decision.

## Product

Product documents describe what the platform is for. Accepted product decisions are the Product Decision Records. Other product files are briefs or a proposed scope.

| Document | Status in the file |
| --- | --- |
| [product-vision.md](product/product-vision.md) | Writing brief. The vision prose has not been written here. |
| [product-owner-discovery.md](product/product-owner-discovery.md) | Writing brief. Original discovery input has not been copied here. Proposals in discovery material are not approved requirements. |
| [discovery-decisions.md](product/discovery-decisions.md) | Writing brief. Findings have not been recorded here. |
| [student-journey.md](product/student-journey.md) | Writing brief for the seven-stage journey. |
| [learning-cycle.md](product/learning-cycle.md) | Writing brief for the current framework in PDR-0004; PDR-0002 is historical. |
| [mvp-scope.md](product/mvp-scope.md) | Proposed. Workflows and acceptance criteria are still to be defined. |
| [PDR-0001: Initial pilot model](product/decisions/PDR-0001-initial-pilot-model.md) | Accepted. |
| [PDR-0002: Learning cycle](product/decisions/PDR-0002-learning-cycle.md) | Accepted. |
| [PDR-0003: AI-assisted feedback roadmap](product/decisions/PDR-0003-ai-assisted-feedback-roadmap.md) | Accepted. AI-assisted feedback is deferred from the pilot. |
| [PDR-0004: Four-stage Learning Cycle](product/decisions/PDR-0004-four-stage-learning-cycle.md) | Accepted. Supersedes PDR-0002. |
| [PDR-0005: Teacher availability source of truth](product/decisions/PDR-0005-teacher-availability-source-of-truth.md) | Accepted. Defines Task 008's first-party availability scope. |

## Architecture

Architecture documents describe how the system is designed. An ADR does not change a PDR.

| Document | Status in the file |
| --- | --- |
| [overview.md](architecture/overview.md) | Draft. |
| [system-context.md](architecture/system-context.md) | Draft. |
| [domain-model.md](architecture/domain-model.md) | Draft, conceptual. This is not a database schema. |
| [technology-direction.md](architecture/technology-direction.md) | Pointer to the documents above and to ADR-001 and ADR-002. |
| [architecture-baseline-and-implementation-plan.md](architecture/architecture-baseline-and-implementation-plan.md) | Draft for collaborative review. Not approved for implementation. |
| [ADR-001: Application technology stack](architecture/decisions/ADR-001-application-technology-stack.md) | Accepted. |
| [ADR-002: Modular monolith architecture](architecture/decisions/ADR-002-modular-monolith-architecture.md) | Accepted. |
| [ADR-003: Database and data access strategy](architecture/decisions/ADR-003-database-and-data-access-strategy.md) | Accepted. |
| [ADR-004: Authentication and authorization strategy](architecture/decisions/ADR-004-authentication-authorization-strategy.md) | Accepted. |
| [ADR-005: File storage and media management](architecture/decisions/ADR-005-fie-storage-media-management.md) | The file header says Accepted. The body does not record a storage decision. The architecture baseline describes this record as a draft. The filename spelling `fie` is unchanged. |
| [ADR-006: Application structure and module boundaries](architecture/decisions/ADR-006-application-structure-and-module-boundaries.md) | Placeholder. Not decided. |
| [ADR-007: API and server communication](architecture/decisions/ADR-007-api-and-server-communication.md) | Placeholder. Not decided. |
| [ADR-008: Deployment and hosting strategy](architecture/decisions/ADR-008-deployment-and-hosting-strategy.md) | Placeholder. Not decided. |
| [ADR-009: Email and notifications](architecture/decisions/ADR-009-email-and-notifications.md) | Placeholder. Not decided. |
| [ADR-010: Testing strategy](architecture/decisions/ADR-010-testing-strategy.md) | Placeholder. Not decided. Practical testing guidance is in Engineering. |
| [ADR-011: Security and data privacy](architecture/decisions/ADR-011-security-and-data-privacy.md) | Placeholder. Not decided. |
| [ADR-012: Observability and error handling](architecture/decisions/ADR-012-observability-and-error-handling.md) | Placeholder. Not decided. |
| [ADR-013: Backup and recovery](architecture/decisions/ADR-013-backup-and-recovery.md) | Placeholder. Not decided. |
| [ADR-014: Teacher-owned availability and calendar](architecture/decisions/ADR-014-teacher-availability.md) | Accepted. Defines Task 008's data, time-zone, and concurrency rules. |

## Engineering

Engineering documents describe how to develop the application. They were moved from `docs/development/` without a change of meaning.

| Document | Role |
| --- | --- |
| [project-structure.md](engineering/project-structure.md) | Intended source layout for the Next.js application. |
| [coding-conventions.md](engineering/coding-conventions.md) | Coding conventions. |
| [testing-strategy.md](engineering/testing-strategy.md) | Testing approach. ADR-010 remains a placeholder and is a separate record. |
| [ui-design-system.md](engineering/ui-design-system.md) | 2Connect UI baseline, component and interaction standards, implementation inventory and pending release validation. |

These files do not carry a status line. They are working guidance. They do not replace an accepted ADR.

## Project

| Document | Status in the file |
| --- | --- |
| [Task 004 milestone handoff](engineering/task-004-milestone-handoff.md) | Records the Teacher Workspace implementation inventory, validation evidence, unresolved acceptance work, and Task 005 readiness. |
| [Task 007 Student Workspace handoff](engineering/task-007-student-workspace-handoff.md) | Records implementation, owner-reported manual validation, and outstanding security evidence. |
| [Task 008 scheduling handoff](engineering/task-008-scheduling-availability-handoff.md) | Records implementation, validation, migration status, and outstanding verification. |

Delivery rules and the Research, Plan, Implement cycle are in the root [README.md](../README.md). Possible product evolution phases in that README are directional. Implementation phases in the architecture baseline are a planning proposal and are not an approved roadmap.
