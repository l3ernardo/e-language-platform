# PDR-0005: Teacher availability source of truth

- **Status:** Accepted
- **Date:** 2026-06-14
- **Related:** [PDR-0001](PDR-0001-initial-pilot-model.md), [ADR-014](../../architecture/decisions/ADR-014-teacher-availability.md)

## Context

The pilot remains one teacher and approximately 3–4 private online students.
The teacher needs to manage availability before student booking is introduced.
The availability model should be teacher-owned so it can support more
teachers later without expanding the initial pilot.

## Decision

- PostgreSQL first-party teacher availability settings are the source of
  truth.
- Teachers configure recurring weekly local wall-clock intervals and
  date-specific availability overrides in a confirmed IANA time zone.
- A date override replaces that date's recurring schedule. An override with
  no intervals means unavailable all day.
- Configured availability is not a confirmed booking and does not guarantee
  that a time is bookable.
- Student booking, cancellation, rescheduling, notifications, external
  calendar synchronization, and meeting-provider integration are outside
  Task 008.
- The browser's time zone may be suggested, but the teacher must explicitly
  confirm the selection.

## Consequences

- The initial implementation remains within PDR-0001's one-teacher pilot.
- Teacher identity owns each availability record; administrative access to
  the broader Teacher Workspace does not grant schedule ownership.
- Booking and future scheduled lessons require separate product and technical
  decisions. Future bookings must preserve their absolute scheduled instants.
- Changing the configured time zone preserves local calendar dates and
  wall-clock hours, while changing the corresponding UTC instants. The UI
  must explain this consequence.

## Related

- [MVP scope](../mvp-scope.md)
- [Domain model](../../architecture/domain-model.md)
- [ADR-014: Teacher availability](../../architecture/decisions/ADR-014-teacher-availability.md)
