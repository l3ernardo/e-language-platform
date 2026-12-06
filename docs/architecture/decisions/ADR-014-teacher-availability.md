# ADR-014: Teacher-owned availability and calendar

- **Status:** Accepted
- **Date:** 2026-06-14
- **Related:** [PDR-0005](../../product/decisions/PDR-0005-teacher-availability-source-of-truth.md), [ADR-003](ADR-003-database-and-data-access-strategy.md), [ADR-004](ADR-004-authentication-authorization-strategy.md)

## Context

Task 008 needs teacher-owned recurring and date-specific availability that
can later support slot calculation and booking without introducing a booking
provider or changing the pilot's single-teacher scope.

## Decision

### Ownership and authorization

- Persist availability in PostgreSQL through Prisma.
- Derive the owner only from the authenticated server-side user ID.
- Use `requireTeacher` at protected page, read-service, and mutation
  boundaries. Recheck the current TEACHER role and suspension state while
  holding the transaction's user-row lock.
- Scope every read and write through that teacher's preferences. ADMIN access
  to the broader Teacher Workspace does not grant access to scheduling data.

### Data and interval semantics

- Use `TeacherSchedulingPreferences`, `WeeklyAvailabilityInterval`,
  `AvailabilityDateOverride`, and `AvailabilityDateOverrideInterval`.
- Store recurring and override intervals as local integer minutes in the
  selected time zone. Store override dates as PostgreSQL `DATE`.
- Intervals are half-open `[start, end)`. Start must be at least `0`, end
  must be greater than start and at most `1440`. Adjacent intervals are
  allowed; overlaps and cross-midnight intervals are rejected.
- PostgreSQL check constraints enforce interval bounds. Overlap validation
  is performed in the domain and all writes serialize on the teacher row
  and preferences row; no `btree_gist` extension is required.
- Date overrides fully replace recurring availability for that date. An
  override with no interval rows means all-day unavailable. Overrides do not
  change when the weekly schedule changes.
- Changing a time zone preserves the stored local dates and wall-clock
  minutes, while changing their UTC mapping.

### Time zones and DST

- Validate and canonicalize supported IANA time-zone identifiers.
- Use the maintained `temporal-polyfill` package. Do not calculate UTC
  offsets manually.
- A nonexistent local minute maps to no available instant. A repeated local
  minute can map to two distinct instants. Adjacent resulting instant windows
  are merged, while separated windows remain distinct.
- Future bookings, when separately approved, must store their absolute
  scheduled instants rather than depend on later availability settings.

### Concurrency

- Each scheduling mutation runs in a PostgreSQL transaction.
- Acquire a `FOR UPDATE` lock on the authenticated user's row, verify
  current role and suspension state, then lock that teacher's preferences
  row. The user row serializes all schedule mutations, including initial
  preferences creation; the preferences row is the schedule-specific lock.
- Compare the supplied revision before writing and increment it once after
  each successful mutation. A stale revision is rejected; no last-write-wins
  update is allowed.
- Time-zone, weekly schedule, and date-override mutations use the same lock
  and revision mechanism.

### Calendar presentation

- Use FullCalendar Standard with its React integration. Only Standard
  day-grid, time-grid, and list views are used; Premium packages and
  drag-and-drop are not used.
- Keep date and availability calculations independent of FullCalendar.
- Keep database access and authorization on the server. The reusable
  `components/calendar/` component receives serializable events and is the
  only calendar rendering boundary.
- Calendar entries are labelled as configured availability or all-day
  unavailability, never as confirmed lessons or guaranteed bookable slots.

## Alternatives considered

- An external scheduling provider was deferred; it is not the first-party
  source of truth approved for Task 008.
- PostgreSQL exclusion constraints using `btree_gist` were not selected
  because they would require an extension not approved for this task.
- Fixed UTC offsets were rejected because they do not represent IANA rules or
  daylight-saving changes.
- Premium FullCalendar features and drag-and-drop were unnecessary for the
  approved workflow.

## Consequences and limitations

- The migration contains SQL check constraints that Prisma Schema Language
  does not represent directly. Review generated SQL before applying it.
- The migration is generated and remains unapplied. No existing database is
  changed by this decision.
- Unit tests can verify domain behavior and mocked transaction sequencing,
  but PostgreSQL row-lock behavior and database constraints still require an
  explicitly isolated test database before production release.
- Browser keyboard, screen-reader, responsive, and visual behavior still
  require manual validation.
