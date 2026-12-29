# 2WE — My Classes & Student Booking

**Status:** Implementation baseline  
**Branch:** `feature/student-my-classes-booking`  
**Scope:** Complete student dashboard, empty states, individual-class availability booking, teacher approval, attendance, and history.

## Confirmed product decisions

- Teacher approval is required for every student booking request.
- Lesson duration is fixed and configured by the teacher.
- Initial release supports individual classes only.
- Attendance is recorded by the teacher.
- Minimum advance booking notice is 24 hours.
- Students book only with their assigned teacher.
- The 24-hour minimum booking notice is confirmed.
- The booking horizon (30 days), slot increment (15 minutes), and supported duration options (30, 45, 60 minutes) are implementation defaults proposed for product confirmation.
- Existing booking conflict validation applies a 10-minute buffer. Changing it to zero requires explicit product confirmation.

## Product requirements

### My Classes dashboard

Route: `/student/lessons`.

Show:
- Next relevant class, teacher, date, time, timezone, status, and eligible join action.
- Chronological upcoming bookings, with pending and confirmed clearly distinguished.
- Class activity: classes held, attended, missed.
- Historical classes, newest first, with attendance, materials, and published feedback where available.
- Calendar navigation and a prominent Book a class action.

Upcoming, history, and activity empty states must be independent. A first-time student sees the designed empty state and a clear Find an available time action. Counters show zero when appropriate.

Metric definitions:
- Classes held: completed lessons with an applicable student booking.
- Attended/missed: completed bookings with teacher-recorded attendance.
- Pending, future, cancelled, and not-recorded bookings are not counted as attended or missed.

### Booking experience

Route: `/student/lessons/booking`.

- Resolve the assigned teacher on the server; do not trust a client-supplied teacher ID.
- Show teacher identity and configured fixed duration.
- Show only selectable dates with eligible slots.
- Selecting a date loads eligible start times.
- A slot must fit the complete lesson duration.
- Review shows teacher, individual lesson type, date, start/end, duration, timezone, and teacher-approval notice.
- Submission creates a REQUESTED booking and reports Pending, never Confirmed.
- Stale availability and duplicate submissions must be handled safely.

### Booking lifecycle

Reuse existing request, confirm, decline, and cancellation services where possible. Teacher confirmation/rejection must enforce authorization and valid state transitions. Student cancellation must enforce the authoritative server-side cancellation policy.

### Teacher duration

Persist a teacher-level default individual lesson duration, reusing an equivalent field if one already exists. Supported values: 30, 45, 60 minutes. Define a safe explicit behavior when no duration has been configured; do not silently invent a value.

### Attendance

Persist attendance against each LessonBooking, not only the Lesson, to support future group classes. Preserve three states: not recorded, attended, missed. Only authorized teachers may record/update attendance.

## Technical constraints

- Reuse TeacherSchedulingPreferences, WeeklyAvailabilityInterval, AvailabilityDateOverride, AvailabilityDateOverrideInterval, Lesson, LessonBooking, LessonMeeting, and existing assessment/material relationships.
- Do not create a parallel availability system.
- Keep business rules in server-side services/domain modules, not React components.
- Use transactions and an appropriate concurrency strategy to prevent overlapping individual bookings.
- Revalidate availability, teacher/student conflicts, duration, 24-hour notice, and 30-day horizon at submission.
- Preserve IANA timezone and DST-aware calculations.
- Apply existing authorization, validation, design-system, server-action, and query conventions.
- Avoid unnecessary dependencies and unrelated refactors.

## Booking policies

| Policy | Value | Decision status |
|---|---:|---|
| Minimum advance booking | 24 hours | Confirmed |
| Booking horizon | 30 days | Proposed implementation default |
| Slot increment | 15 minutes | Proposed implementation default |
| Conflict buffer | 10 minutes | Existing enforced behavior; change requires confirmation |
| Teacher-configurable durations | 30, 45, 60 minutes | Proposed supported options |

Centralize policy values. The three-hour teacher confirmation statement in the design reference is not an enforced SLA unless separately approved.

## Acceptance criteria

### Dashboard
- [ ] Next class, upcoming bookings, statuses, activity, and history are accurate.
- [ ] Pending and confirmed are visually distinct.
- [ ] Join is available only when booking and meeting access rules allow it.
- [ ] Materials and feedback links enforce ownership/authorization.
- [ ] Upcoming, history, and activity empty states work independently.

### Availability and booking
- [ ] Assigned teacher is resolved server-side.
- [ ] Teacher can configure a supported fixed duration.
- [ ] Student cannot change duration or teacher.
- [ ] Available dates/slots respect weekly availability and date overrides.
- [ ] Slots fit the entire duration and exclude conflicts.
- [ ] 24-hour notice and 30-day horizon are enforced server-side.
- [ ] Timezone and DST boundaries are handled correctly.
- [ ] Review displays correct booking details.
- [ ] Submission atomically creates Lesson + REQUESTED LessonBooking.
- [ ] Concurrent overlapping requests cannot both succeed.
- [ ] Stale slots and repeated submissions return safe, clear outcomes.

### Lifecycle and attendance
- [ ] Authorized teacher can confirm or decline requests.
- [ ] Invalid transitions and unauthorized actions are rejected.
- [ ] Student cancellation follows the authoritative policy.
- [ ] Teacher can record not-recorded/attended/missed attendance.
- [ ] Dashboard counters use persisted attendance and completion data.

### Quality
- [ ] Unit tests cover slot generation, policies, timezone/DST, and conflicts.
- [ ] Integration tests cover booking, approval, decline, cancellation, attendance, and authorization.
- [ ] Concurrency tests cover overlapping requests.
- [ ] Existing booking/scheduling/student/teacher tests remain green.
- [ ] Desktop/mobile UI follows the supplied design references and 2WE design system.
- [ ] Keyboard and screen-reader accessibility, loading, error, and success states are covered.
- [ ] Lint, production build, and CI pass.

## Implementation sequence

1. Audit existing UI, scheduling, booking transaction, authorization, materials, and assessment relationships.
2. Add teacher duration configuration and attendance persistence.
3. Implement bookable-slot calculation and server-side availability query.
4. Implement transactional student booking requests and concurrency protection.
5. Build calendar, slot selection, review, and request result.
6. Build dashboard, empty states, activity metrics, and history.
7. Integrate teacher approval, cancellation, attendance, meeting, materials, and feedback.
8. Complete responsive/accessibility work and regression testing.

## Definition of done

All P0 acceptance criteria pass; P1 integrations are completed or explicitly deferred; existing workflows remain intact; automated tests and CI pass; no known critical authorization or booking-integrity issue remains; PR includes implementation notes and validation evidence.


Student-originated slots are released back to teacher availability when their only pending/confirmed request is declined or cancelled.
