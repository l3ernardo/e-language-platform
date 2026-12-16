# Student Profile — Overview Design Alignment

## Status
Approved for implementation. Reference supplied by the product owner on 2026-12-16.

## Objective
Align the first screen teachers see after opening a student with the approved Student Overview reference. Overview is a concise teaching workspace summary, not a duplicate of every student-management record.

## Target hierarchy
1. Student identity and academic context remain in the profile header.
2. Profile navigation: Overview, Progress, Attendance, Assessments, Learning GPS, Notes.
3. Current Focus as a prominent editable banner.
4. Summary metrics: Classes completed, Upcoming Classes, Attendance.
5. Needs your attention.
6. Upcoming assessments.
7. Teacher's latest note.
8. Student record last-updated context.

Existing operational sections (Classes, Academic Records, Details) remain accessible during this transition so the redesign does not remove working functionality.

## Data and domain rules

### Current Focus
- Reuse the existing Student.currentFocus field and StudentLearningEditor action.
- Move the editor from Progress into the Overview banner.
- Do not create a second source of truth.

### Summary metrics
- Classes completed and Upcoming Classes reuse the teacher-scoped StudentClassesResult counters.
- Attendance remains visible but displays an unavailable state until verified attendance records exist.
- Completed lesson/booking status is not equivalent to verified attendance; do not derive an attendance percentage.

### Needs your attention
- Show only active learning assignments whose due date is before the current UTC calendar date and whose progress state is not COMPLETED.
- Link each item to its existing assignment detail page.
- If there are no overdue incomplete assignments, show a neutral empty state.
- If assignment data fails to load, show an error state rather than an empty state.
- This is an assignment follow-up signal, not an overall learning-performance judgement.

### Upcoming assessments
- Show a clear future-capability state.
- Do not treat learning assignments as assessments or invent assessment dates.

### Teacher's latest note
- Reuse the existing teacher-scoped private notes service.
- Show the most recently created note, with author and update date.
- Preserve private-note messaging; this content is teacher-only.
- Link to the existing Notes tab for full CRUD/history.

### Future navigation areas
- Attendance, Assessments, and Learning GPS are visible destinations with explicit future-capability messaging.
- They do not expose fabricated records, values, charts or actions.
- Progress is the existing Learning area under a product-aligned label; existing `?tab=learning` links continue to resolve to Progress.

## Explicitly preserved
- Classes tab and class/booking history.
- Academic Records tab and its existing records.
- Details tab, profile editing, academic status, portal access and status history.
- Notes tab and existing persistence/authorization.
- Teacher ownership checks and current service boundaries.

## Out of scope
- Attendance tracking, attendance percentages, or attendance status.
- Assessment scheduling, grading, feedback workflow, or assessment records.
- Learning GPS calculations or AI-generated progress.
- New schema, migrations, dependencies, bounded contexts, or services.

## Acceptance criteria
- Overview is the default profile tab.
- Current Focus appears at the top of Overview and remains editable through the existing action.
- Overview shows completed and upcoming class counts from the existing class service.
- Attendance is visible but explicitly unavailable.
- Needs your attention lists only overdue incomplete active assignments and links to their existing detail pages.
- Assignment query failures are not presented as an empty state.
- Upcoming assessments is visible with a clear future-capability message.
- Latest teacher note is displayed from the existing notes service and is clearly marked private.
- Notes CRUD remains available in Notes.
- Progress contains Learning Goals and Assigned Learning; Current Focus is no longer duplicated there.
- Attendance, Assessments and Learning GPS tabs show clear future-capability states.
- Classes, Academic Records and Details remain accessible.
- Existing `?tab=learning` deep links resolve to Progress.
- No schema migration or new dependency is introduced.

## Validation
Run `npm run validate` and manually verify the Student Overview, edit/save Current Focus, overdue assignment links, latest private note, all profile tabs, and responsive layouts before a pull request is opened.
