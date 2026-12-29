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
| Teacher confirmation deadline | 3 hours before class | Confirmed 2026-12-29 |

Centralize policy values. A request that remains pending at the three-hour cutoff expires (recorded as CANCELLED with an expiry timestamp). Confirmation is rejected at and after the cutoff. A lesson created from student booking is released when no active bookings remain; teacher-created lessons are preserved.

MC.4: Students choose a slot, explicitly confirm selection, review the teacher, date, local time, duration and confirmation deadline, then request booking. The authorized receipt reflects persisted booking state, never automatic confirmation. The expiry sweep is idempotent and uses the existing teacher row lock. Teacher dashboard/calendar and student class/receipt reads reconcile due requests. Run `npm run bookings:expire` periodically from the deployment scheduler (recommended every minute); scheduler configuration is a separate deployment task. No email or external notification delivery is introduced by this change.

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

## Class Details & Manage Booking — MC.1–MC.3

- Class Details uses authorized lesson identity, teacher name, local class schedule, status, and the existing protected meeting access. Historical published feedback remains available.
- Manage booking remains reachable during both cancellation and late-absence windows and for recorded student cancellation receipts.
- Cancel class (at least 24 elapsed hours before start) leads to a dedicated confirmation and durable receipt. A timely student cancellation is marked as class not used under the confirmed booking policy; no financial ledger entry is created.
- Notify absence (less than 24 hours before a confirmed, future, published class) records a required reason and optional details (maximum 1,000 characters), with the existing atomic ownership and deadline checks.
- Absence notification does not cancel a booking or change attendance/accounting automatically. The report remains visible to the authorized teacher for review; no separate email or push delivery is implied.
- Existing cancellation and absence records are preserved by the additive migration. Older cancelled bookings have no verified student-cancellation marker and receive only generic history status.
- Cover images, sequence metadata, preparation Building Blocks, student-facing teacher profiles and authorized class materials remain deferred to a subsequent content-integration stage until the corresponding data relationships are implemented.


## MC.5 — Absence review and outcomes

### MC.5.1 — Data model and policies

- Attendance is an academic record. Existing `MISSED` records are preserved and displayed as Absent; `EXCUSED_ABSENCE` is an additional value.
- Class accounting is independent of attendance: `NOT_DECIDED`, `USED`, or `NOT_USED`. Existing bookings remain undecided by default; the existing timely cancellation marker is preserved. No payment or financial ledger operation is performed.
- Final absence review requires a reported absence on a confirmed individual class that has ended (at or after its scheduled end, confirmed on 2026-12-29). Published and completed classes are eligible; cancelled and unconfirmed cases are not.
- The review input requires both explicit decisions. All four combinations of absent/excused and used/not-used are valid. The approved reference outcome is excused absence / not used, not an automatic policy.
- Each completed decision is designed to have an immutable revision snapshot containing teacher identity, timestamp, both outcomes, and optional student-facing message. The booking stores the current outcomes and expected review version. Reviewer identity must be derived from authenticated server context.
- The new migration adds fields and a history table without rewriting historical attendance. No review write path or student outcome page is introduced in MC.5.1. MC.5.2 must atomically update the booking and append a review version, reject stale versions and protect reviewed bookings from the ordinary attendance edit path.


### MC.5.2 — Backend absence review service

- Confirmed 2026-12-29: teachers can correct a completed review; each changed decision is appended as a new revision, retaining all earlier outcomes and reviewer timestamps.
- Authenticate the teacher server-side, confirm lesson ownership and current student assignment, and lock teacher, student, lesson, booking in the existing order. Finalization requires the reported, confirmed, ended individual class to remain eligible.
- A single transaction updates the booking's independent outcomes and appends the matching immutable snapshot. Conflicting expected versions are rejected; an identical retry of the immediate prior revision (or identical no-op at the current revision) returns the existing decision without an additional row.
- Ordinary attendance editing uses a conditional write and cannot overwrite a completed absence review. The teacher class-detail view shows reviewed attendance as read-only until the dedicated review form is introduced.
- The authorized teacher server action invalidates the student class and teacher calendar/dashboard views after success. No external notification, accounting ledger, or automatic rebooking is triggered.

### MC.5.3 — Student absence acknowledgement

- After a successful absence report, refresh the same authorized route to display a persistent receipt with “Absence notified”, acknowledgement copy, an “Under review” badge and “Back to My Classes”. A failed report stays on the form; a saved report cannot be resubmitted.
- My Classes (next class, upcoming list and history), Class Details and Manage Booking provide access to the receipt. Review state is derived from the saved report and review version; it is distinct from booking, attendance and accounting status.
- A completed review no longer shows “Under review”; the receipt displays “Review completed”. Full attendance/accounting outcomes are reserved for MC.5.5. Only the derived review state is added to the student query projections; internal revision history and private review/report details remain excluded.
- The acknowledgement accurately indicates that the teacher can access the report. No email, push notification or automatic class accounting is implied.

### MC.5.4 — Teacher absence review interface

- The teacher accesses the absence report and review panel from the authorized Calendar class-detail page, under Participants. Reported reason and optional details remain visible.
- Before the scheduled end, the report is under review and final decision controls are unavailable. The form uses the existing server-side eligibility rule, including the exact scheduled end boundary, class kind and booking/lesson status.
- The first review requires an explicit attendance outcome and class-accounting outcome, with neither preselected nor linked. The teacher may add an optional student-facing message (maximum 1,000 characters). Ordinary attendance recording remains available under the existing policy before a review is finalized; it does not settle accounting.
- A completed review displays the current outcomes and the ordered immutable decision history, including timestamp, reviewer and student-facing message. Corrections start with the saved decision, submit the expected revision, and retain the previous snapshots. Unchanged decisions, duplicate in-flight submissions and stale writes are guarded; stale/conflicting decisions require refreshing.
- Review history is queried only for bookings within the authenticated teacher's owned class and current student assignment. No external notification or financial ledger operation is introduced. The student's full outcome display follows in MC.5.5.

### MC.5.5 — Student review outcomes

- The same authorized absence route continues to display the acknowledgement for a pending review and displays “Absence review” / “Review completed” once the teacher finalizes it. It remains accessible from My Classes, Class Details and Manage Booking.
- Completed screens include the actual class, teacher and student-local schedule, plus independently labeled attendance and accounting outcomes. All four combinations remain valid; only Not used offers “Book another class”, leading to the existing availability flow without granting credits or automatically booking. Used retains navigation back to My Classes.
- The outcome summary uses the stored decisions, not a default inferred from the other field. The optional current student-facing message is displayed as plain text, separately from the standard outcome explanation.
- The authenticated student's booking selects only its latest review snapshot (revision descending, limit one), verifying it against the current booking version and projections. The student receives only the two current outcomes and optional message; no prior message, reviewer identity, revision number or internal history is exposed. An inconsistent or missing snapshot displays a safe unavailable notice instead of inventing an outcome.
- Corrections are reflected on subsequent renders; the teacher action explicitly invalidates the student My Classes, Class Details, Manage Booking and absence outcome pages, together with the teacher class details. No changes to attendance/accounting aggregation, external notification delivery or financial ledgers are made in this milestone.

### MC.5.6 — Integration and regression

- Preserve a saved report if a booking/class is cancelled, a group class is unsupported by the individual review policy, or the student's assigned teacher changes. An unfinalized ineligible report shows “Review unavailable” instead of perpetually “Under review”. Completed decisions remain visible as history; no automatic attendance or accounting decision is created. Existing group reporting is retained without promising an in-app final review.
- The My Classes attendance breakdown now counts excused absences separately from missed classes, and identifies attendance that is not yet recorded. This is an attendance summary, not a balance or accounting ledger. The existing class-completion lifecycle and other portal metrics are unchanged.
- Regression coverage includes authenticated student report submission, duplicate report preservation, exact end boundary, approval and correction, publication of only the current decision, cross-account isolation, cancellation after reporting, history access, all four independent outcomes, and blocking ordinary attendance overwrites.
- Release acceptance: run `npm run validate` against the dedicated local PostgreSQL integration database and manually verify student acknowledgement, teacher review after class end, both prototype outcomes, correction, and cancellation-after-report. No external email/push delivery, credit issuance, or automatic rebooking is in scope.
