# Task 008 — Scheduling & Availability Handoff

## Status

Implementation is complete for local review on
`feature/task-008-scheduling-availability`. No commit, push, merge, issue
update, database creation, or migration application has occurred.

## Repository baseline

- Baseline commit: `7a9748f4abcf0238f6b79136962e77c987e4bb7b`
- Branch: `feature/task-008-scheduling-availability`
- The branch was created from the clean Task 007 baseline.
- The working tree now contains the Task 008 implementation and documentation
  changes; it is not clean.

## Scope and issue mapping

GitHub issue #50 is the parent requirement for Task 008. The work implements
teacher-owned availability only. Student booking, cancellation, rescheduling,
notifications, external calendar synchronization, and meeting-provider
integration remain out of scope. No GitHub issue was edited.

| Increment | Implementation |
| --- | --- |
| 008.1 — Requirements and provider decision | Accepted [PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md) and [ADR-014](../architecture/decisions/ADR-014-teacher-availability.md); FullCalendar Standard and Temporal dependencies selected. |
| 008.2 — Calendar UX/UI | Responsive weekly/monthly/list calendar and availability editor. |
| 008.3 — Domain model and migration | Four normalized scheduling models and generated, reviewed, unapplied migration. |
| 008.4 — Time-zone and availability logic | Interval validation, IANA validation, UTC conversion, and DST gap/fold handling. |
| 008.5 — Persistence and authorization | Teacher-scoped reads and mutations, transactional locking, and revision checks. |
| 008.6 — Reusable calendar | Serializable-event FullCalendar boundary in `components/calendar/`. |
| 008.7 — Weekly availability | Multiple recurring intervals per weekday. |
| 008.8 — Date overrides | Full-day replacement, partial availability, additional intervals, and all-day unavailability. |
| 008.9 — Routes and navigation | `/teacher/calendar`, `/teacher/calendar/availability`, and TEACHER-only Calendar navigation. |
| 008.10 — Validation and handoff | Automated tests, documentation, and this handoff. Manual browser and real-database checks remain pending. |

## Implementation inventory

### Routes and UI

- `/teacher/calendar` displays configured availability in weekly, monthly,
  and list views. It explicitly states that availability is not a confirmed
  lesson or a guarantee of bookable time.
- `/teacher/calendar/availability` manages a confirmed time zone, recurring
  intervals, and date overrides.
- Teacher navigation includes Students and Calendar destinations. Calendar
  and Students links are shown only to TEACHER accounts; server-side checks
  remain the security boundary.
- The reusable FullCalendar component receives events and a time zone. It
  contains no persistence or scheduling-domain logic.
- Essential operations do not require drag-and-drop.

### Authorization and concurrency

- Protected pages, calendar reads, and each mutation use `requireTeacher`.
- The owner is derived only from the authenticated server-side user ID.
- Reads and mutations are scoped through that teacher's preferences; no
  client-supplied teacher ID is accepted as ownership.
- Each mutation runs in a transaction, locks the authenticated user row,
  rechecks the current TEACHER role and suspension state, locks the
  preferences row, checks the submitted revision, and increments it on
  success. All scheduling mutations use this policy.
- Prisma service tests mock the transaction boundary. They do not prove
  PostgreSQL locking, concurrent-session behavior, or database isolation.

### Data and interval rules

The schema adds:

- `TeacherSchedulingPreferences`: unique teacher owner, IANA time zone, and
  optimistic revision.
- `WeeklyAvailabilityInterval`: weekday and local start/end minutes.
- `AvailabilityDateOverride`: unique local calendar date per preference.
- `AvailabilityDateOverrideInterval`: local start/end minutes for an
  override.

Foreign keys cascade from teacher preferences through their intervals.
Indexes support owner, weekday, date, and interval lookups. The migration
adds PostgreSQL checks for `0 <= start < end <= 1440`.

Intervals are half-open `[start, end)`. Adjacent intervals are allowed;
overlaps and cross-midnight intervals are rejected. End minute `1440` is
supported. A date override replaces that date's full weekly schedule; an
override with no intervals means unavailable all day. Weekly schedule
changes do not alter saved overrides.

Recurring intervals and overrides are local wall-clock values. Time-zone
changes preserve local dates and hours while changing their UTC mapping; the
editor explains this before saving. Future bookings must store their absolute
scheduled instants.

Temporal conversion produces no instant for nonexistent local minutes and
can produce two windows for repeated local minutes. Automated domain tests
cover gaps, folds, and intervals spanning DST changes. No manual UTC offset
arithmetic is used.

## Dependencies and licensing

| Package | Pinned version | Purpose and compatibility | License |
| --- | --- | --- | --- |
| `@fullcalendar/react` | `7.1.5` | FullCalendar Standard React integration; its peer range accepts React 19. Only day-grid, time-grid, and list plugins are imported. | MIT |
| `temporal-polyfill` | `1.0.9` | Temporal-based IANA time-zone conversion; satisfies FullCalendar's `^1.0.7` peer requirement. | MIT |
| `@fullcalendar/core`, `@full-ui/headless-calendar` | `7.1.5` | FullCalendar transitive packages. | MIT |
| `temporal-spec`, `temporal-utils` | `1.0.1`, `1.0.5` | Temporal polyfill transitives. | Apache-2.0, MIT |

The installed Next.js `16.5.0` and React `19.3.1` combination passed the
production build. No FullCalendar Premium package, external calendar
provider, drag-and-drop package, or additional test dependency was added.
The calendar adds a client-rendered calendar and its three selected Standard
views; the production build passed, but no dedicated bundle-size budget or
browser performance measurement was performed.

## Migration review and status

`prisma/migrations/20260614000000_add_teacher_scheduling/migration.sql` was
generated from the baseline schema and reviewed for the four models, indexes,
foreign keys, and interval-boundary checks. The migration is **not applied**.
No database was created, reset, or modified.

Before any later application:

1. Review the migration SQL and generated schema together.
2. Obtain explicit authorization and confirm the exact isolated target
   database.
3. Validate constraints and transaction behavior against that isolated
   PostgreSQL database before considering any production deployment.
4. Do not apply it to a development or production database as part of this
   handoff.

## Automated validation

The following checks passed:

| Command | Result |
| --- | --- |
| `npm test` | 166 tests passed across 16 files. |
| `npx tsc --noEmit` | Passed. |
| `npm run lint` | Passed. |
| `npx prisma validate` | Passed. |
| `npm run build` | Passed; both calendar routes were included. |
| `git diff --check` | Passed. |

The existing Vite `configLoader: 'native'` compatibility warning still
appears during tests. It predates Task 008 and was not suppressed or changed.

## Manual validation checklist

No manual browser validation has been performed by the agent, and no
owner-reported Task 008 browser results were provided. Validate before
acceptance:

- [ ] TEACHER can open both calendar routes; ADMIN and other roles cannot
      read or mutate scheduling data, including by direct action invocation.
- [ ] Teacher A cannot read, update, or delete Teacher B's preferences,
      intervals, or overrides.
- [ ] Calendar navigation appears only for TEACHER accounts, including in
      the mobile navigation.
- [ ] Weekly, monthly, and list views render configured availability in the
      selected time zone; empty states are accurate and no lesson, booking,
      or external conflict is fabricated.
- [ ] Browser time-zone suggestion requires an explicit action and a separate
      save. Changing a saved zone displays the wall-clock/UTC consequence.
- [ ] Multiple weekday intervals, adjacent intervals, `24:00`, overlap
      feedback, and cross-midnight rejection behave as specified.
- [ ] Overrides replace the full recurring day; all-day unavailable,
      partial-day, and additional intervals work; editing the weekly schedule
      does not alter existing overrides.
- [ ] Stale revisions are rejected with a useful message in two tabs or
      sessions.
- [ ] Exercise spring-forward gaps, fall-back folds, and intervals spanning
      both transitions in the browser calendar.
- [ ] Keyboard-only operation, focus order and visibility, screen-reader
      labels/announcements, contrast, zoom, and small-screen layouts are
      usable. Essential actions must not depend on drag-and-drop.

## Outstanding risks and technical debt

- Real PostgreSQL check constraints, row locks, revision races, and
  cross-teacher isolation have not been exercised. The mocked serialization
  test is not database evidence.
- Real Better Auth session lifecycle and database isolation checks deferred
  from Task 007 remain pending, not passed.
- Responsive behavior and accessibility need browser and assistive
  technology validation; static labels and lint do not establish conformance.
- `npm audit` during Task 008 reported three HIGH advisories on the existing
  Prisma 7.10.1 → `@prisma/config` → `effect@3.20.0` dependency path. The
  suggested remediation requires a major Prisma downgrade; no dependency
  downgrade or unrelated security change was made. Resolve or formally
  accept this debt before external production release.
- Formal security acceptance and production readiness remain pending.
- Availability configuration is not booking, and no external calendar
  synchronization or booking conflict detection exists.

## Recommended next steps

1. Complete the manual checklist and record owner-reported results separately
   from automated evidence.
2. Obtain approval for an isolated PostgreSQL test environment, then validate
   the migration, ownership boundaries, transaction locks, and constraints
   without using production or personal student data.
3. Resolve the outstanding security/dependency and accessibility work before
   external release.
4. Review the complete local diff before any separately authorized commit or
   publication.
