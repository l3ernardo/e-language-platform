# Architecture overview

- **Status:** Draft
- **Date:** 2026-12-03

This document describes the technical shape of the pilot. It is not an implementation specification, a schema, or approval to start building.

The product being supported is the pilot in [PDR-0001](../product/decisions/PDR-0001-initial-pilot-model.md): one teacher, about 3–4 private online students, a teacher workspace, and an individual Learning Space. The educational process is the cycle in [PDR-0002](../product/decisions/PDR-0002-learning-cycle.md).

## Intent

The platform owns the student experience and the educational records that make the learning cycle visible between live lessons. Scheduling, calendar, and video conferencing may stay with existing tools during the pilot. Those tools do not become the system of record for students, lesson history, feedback, materials, or practice.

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

## Decided and open

Decided at the level of direction, and recorded as proposed ADRs until the technical design is approved:

- A modular monolith. See [ADR-002](decisions/ADR-002-modular-monolith-architecture.md).
- One web application, one relational database, and adapters at the edges. See [ADR-001](decisions/ADR-001-application-technology-stack.md).

Still open, and therefore not fixed here:

- Language, framework, database product, and host.
- Authentication mechanism and student onboarding.
- Scheduling provider, calendar, and video conferencing.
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
