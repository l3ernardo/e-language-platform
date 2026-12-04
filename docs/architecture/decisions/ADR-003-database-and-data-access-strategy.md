- Status: Accepted
- Date: 2026-12-03
- Decision owners: Founders
- Related documents: ADR-001-application-technology-stack.md, ADR-002-modular-monolith-architecture.md
Context
The application needs persistent storage for its initial learning and operational capabilities.

The architecture is a modular monolith with one Next.js application and one relational database. The data-access approach should work well with TypeScript, support controlled schema evolution and preserve the application's module boundaries.
Decision
Adopt the following database and data-access strategy:
- Database: PostgreSQL
- ORM: Prisma
- Database migrations: Prisma Migrate
- Data validation: Zod
- Access approach: Access the database through application services and repository/data-access abstractions where appropriate.
Business logic must not be coupled directly to Prisma-specific persistence details.

Zod will be used to validate data at application boundaries, particularly input received from users or external systems.

Database schema changes and migrations must be version-controlled.
Rationale
PostgreSQL provides the relational persistence direction already established in ADR-001.

Prisma provides a TypeScript-oriented ORM and migration workflow that supports application development and schema evolution.

Zod provides runtime validation for data entering the application. This complements, rather than replaces, database constraints and domain-level business rules.

Keeping persistence concerns behind application-level boundaries helps reduce coupling between business logic and the selected ORM.
Alternatives considered
The agreed discussion selected Prisma and Zod as the initial approach. A detailed comparative evaluation of alternative ORMs, migration tools or validation libraries was not part of this decision process.
Consequences
Positive consequences
- A consistent TypeScript-oriented data-access workflow.
- Version-controlled database migrations.
- Runtime validation at application boundaries.
- A clearer separation between business logic and persistence implementation.
Trade-offs and constraints
- The team must manage Prisma schema and migrations as part of the codebase.
- Prisma-specific types and APIs should not leak unnecessarily into domain logic.
- Zod validation does not replace database constraints, authorization checks or business-rule validation.
- Module boundaries must still be enforced when modules share one database.
Revisit conditions
Reconsider this decision if Prisma or Zod proves unsuitable for concrete application requirements, or if performance, database capabilities, operational constraints or maintainability evidence justify a change.