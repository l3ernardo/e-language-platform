# Architecture overview

- **Status:** Draft
- **Date:** 2026-12-03

This document describes the technical shape of the pilot. It is not an implementation specification, a schema, or approval to start building.

The product being supported is the pilot in [PDR-0001](../product/decisions/PDR-0001-initial-pilot-model.md): one teacher, about 3–4 private online students, a teacher workspace, and an individual Learning Space. The educational process is the cycle in [PDR-0004](../product/decisions/PDR-0004-four-stage-learning-cycle.md), which supersedes PDR-0002.

## Intent

The platform owns the student experience and the educational records that make the learning cycle visible between live lessons. Teacher availability settings are first-party PostgreSQL data under [PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md) and [ADR-014](decisions/ADR-014-teacher-availability.md). Booking, external calendar synchronization, and video conferencing may involve later integrations; those providers do not become the system of record for students, lesson history, feedback, materials, or practice.

## Principles

1. One deployable application and one relational database, unless evidence justifies a different approach.
2. Clear domain boundaries, with no coupling that exists only for convenience.
3. A separate student experience and teacher workspace, inside the same application.
4. Third-party integrations behind explicit adapters.
5. Scheduling-provider records kept distinct from internal educational records.
6. No module built for a later phase before the product needs it.
7. A design that a small team can maintain and change.
8. No microservices or extra infrastructure for the pilot.
9. Product and business rules lead. The architecture does not decide pedagogy.

## Accepted decisions and open choices

The following accepted records are the source of truth for these decisions:

- One Next.js and TypeScript web application with PostgreSQL and Prisma.
  See [ADR-001](decisions/ADR-001-application-technology-stack.md) and
  [ADR-003](decisions/ADR-003-database-and-data-access-strategy.md).
- A modular monolith. See
  [ADR-002](decisions/ADR-002-modular-monolith-architecture.md).
- Better Auth and server-side authorization. See
  [ADR-004](decisions/ADR-004-authentication-authorization-strategy.md).
- First-party teacher-owned availability in PostgreSQL. See
  [PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md)
  and [ADR-014](decisions/ADR-014-teacher-availability.md).

Still open:

- Hosting and deployment provider.
- External booking provider, calendar synchronization, and video conferencing.
- Detailed API conventions and internal application boundaries.
- Content formats and file storage.
- Cancellation, rescheduling, and who books the lesson.
- The exact fields stored for feedback, history, and practice.

## Documents

- [system-context.md](system-context.md) — people, the platform, and external systems.
- [domain-model.md](domain-model.md) — conceptual modules and records.
- [decisions/](decisions/) — Architecture Decision Records.

Product decisions stay in [docs/product/decisions/](../product/decisions/). An ADR does not change a PDR, and a PDR does not choose a framework.

## Related

- [README](../../README.md) — architectural principles and delivery rules.
- [mvp-scope.md](../product/mvp-scope.md)
- [PDR-0003](../product/decisions/PDR-0003-ai-assisted-feedback-roadmap.md) — no model integration in the pilot.
