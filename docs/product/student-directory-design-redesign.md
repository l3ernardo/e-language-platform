# Students — Main View Redesign

## Status
In progress. This document records the approved design scope and implementation decisions for the Students directory.

## Reference
The approved visual reference is the user-provided **My Students** screenshot shared on 2026-12-16. It is the source of truth for the directory's information hierarchy and composition.

## Goals
- Align the desktop Students directory with the reference: page header, three summary cards, one compact filter row, and student rows.
- Make the student identity, language/proficiency, current focus, and learning status easy to scan.
- Preserve the existing Teacher Workspace shell and student profile navigation.
- Keep the layout responsive and accessible.
- Reuse existing domain records; do not invent groups or learning evidence.

## Reference composition
1. Teacher Workspace navigation with Students selected.
2. Breadcrumb/workspace context and teacher identity remain owned by the existing shell.
3. Page title, supporting copy, and Register student action.
4. Three summary cards: Total students, On track, Need attention.
5. Filter row: search, proficiency level, academic status, learning status.
6. Student rows: initials/name, language + proficiency (and group only if a real group relationship exists), current focus, learning status and a short evidence-based explanation.
7. Existing product footer is not part of the current page implementation and is not required in this phase unless an established shared footer exists.

## Domain decisions
### Learning status
The current domain has active student assignments, due dates, required resources, and resource completion records. The directory can derive a narrow operational status from that evidence:

- **Needs attention**: at least one active assignment is past its due date and is not completed.
- **On track**: at least one active assignment exists, and none are overdue and incomplete.
- **No active learning**: no active assignments exist. This is a neutral state, not a failure and not counted as On track or Need attention.

This is an assignment follow-up signal only. It does not claim to measure language proficiency, learning quality, engagement, or overall student progress. The Learning Cycle product decision explicitly does not prescribe a universal progress measure.

Date-only due dates are compared using the UTC calendar date, matching their database date representation. A due date equal to today is not overdue.

Summary counts:
- Total students: all students in the teacher's directory.
- On track: students with the derived On track status.
- Need attention: students with the derived Needs attention status.
- Students with no active learning remain included in Total, but not in either learning-status count.

### Groups
The Student model has no group/cohort relation. Lesson kind GROUP is a lesson format, not student group membership. Do not display fabricated group names or add group management/schema in this phase.

### Academic status
Keep academic status distinct from learning status. Academic status remains Active, Inactive, or Archived. It is a separate filter and is not used to infer learning status.

## Implementation scope
- Add a teacher-scoped directory query that returns student list fields and assignment progress evidence in one bounded query.
- Derive learning status in a pure function with unit tests.
- Replace academic-status summary cards with the three design summary cards.
- Add learning-status filtering while retaining academic-status and proficiency filters.
- Recompose desktop rows around student identity, language/proficiency, current focus, and learning status.
- Preserve a useful mobile card layout with the same information.
- Keep phone, platform-account details, and academic-status details available in the Student Profile rather than making them primary directory columns.
- Preserve existing search, empty states, student profile links, and teacher data isolation.

## Out of scope
- Student groups/cohorts and group management.
- New assessment, attendance, transcript, or AI-derived learning metrics.
- Calendar/Lesson Management redesign.
- Student Profile redesign (separate follow-up after the directory).
- Teacher Overview redesign (requires its own visual reference).

## Acceptance criteria
- The desktop directory follows the reference's information hierarchy and compact row composition.
- Summary cards show Total students, On track, and Need attention using the definitions above.
- Learning status is derived only from active assignment due dates and completion evidence.
- Students without active assignments show a neutral No active learning state.
- Search, proficiency, academic-status, and learning-status filters compose correctly and can be cleared.
- Student name, language/proficiency, current focus, and learning status are visible in each row.
- Group names are not fabricated.
- Mobile layout remains readable and exposes the same essential information.
- All queries remain teacher-scoped; no cross-teacher data leakage.
- Existing student profile navigation and registration flow continue to work.
- Unit tests cover learning-status derivation and filter behavior where practical.
- No schema migration or new dependency is introduced.

## Validation
The implementation will be pushed to this feature branch for local validation. The user will run `npm run validate` and manually review desktop/mobile behavior before any pull request is opened.
