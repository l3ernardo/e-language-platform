# Teacher Overview — Design Alignment and Implementation Plan

## Status

Research complete. The existing Teacher Overview already implements the primary proposed layout. This phase will preserve that implementation and make only evidence-based refinements where the current UI does not meet the agreed design or where an interaction is incomplete.

**Base:** `main` at `58a99215fabd1b01b25d79789c4d12e1b9bc7d85`
**Branch:** `feature/teacher-overview-design-alignment`

## Design reference

The proposed Teacher Overview is a daily operational command center, not an analytics dashboard.

### Desktop composition

1. Personalized greeting and local date.
2. Quick Add action in the header area.
3. Clickable summary indicators.
4. Two-column content area:
   - Today's Classes on the left.
   - Needs Your Attention on the right.
5. Workspace shortcuts below the main content.

### Mobile composition

Keep the same information and hierarchy, stacked in this order:

1. Greeting and date.
2. Summary indicators.
3. Today's Classes.
4. Needs Your Attention.
5. Workspace shortcuts.
6. Quick Add remains available and usable.

### Visual language

- Reuse `TeacherWorkspaceShell` and the existing Teacher Workspace navigation.
- Keep the current neutral surfaces, borders, spacing, typography, and light/dark theme behavior.
- Preserve keyboard focus visibility and semantic section headings.
- Do not introduce a new component library or a parallel page shell.

## Current implementation research

The Overview is already implemented at `src/app/teacher/page.tsx`.

| Design element | Existing implementation | Assessment |
|---|---|---|
| Greeting and local date | `DashboardGreeting` | Present; uses the teacher scheduling time zone. |
| Quick Add | `QuickAdd` | Present; links to student registration and class scheduling. |
| Summary indicators | `DashboardIndicators` | Present: active students and pending actions. Both are navigable. |
| Today's Classes | `TodaysClasses` | Present; shows scheduled/completed lessons, student names, duration, details, and eligible Meet links. |
| Needs Your Attention | `PendingActions` | Present; displays actionable booking requests and an all-caught-up state. |
| Workspace shortcuts | `WorkspaceShortcuts` | Present: Content Library, Calendar, and My Students. |
| Loading state | `DashboardSkeleton` | Present. |
| Route-level error recovery | `src/app/teacher/error.tsx` | Present. |
| Responsive shell | `TeacherWorkspaceShell` and dashboard grids | Present; desktop sidebar and mobile navigation are reused. |

### Data and authorization

- Dashboard reads are scoped through the authenticated teacher identity.
- Active student count uses students with `ACTIVE` academic status.
- Pending actions are derived from `REQUESTED` bookings for the teacher's published lessons and teacher-owned students.
- The pending count is derived from the same collection rendered in Needs Your Attention.
- Today's classes use the teacher's configured time zone and Temporal local-day boundaries.
- Class meeting URLs are validated using the existing Google Meet URL schema.
- Existing routes and workflows are reused; no dashboard-owned domain or database schema is required.

## Design decisions and exclusions

The design must not be filled with invented data or controls.

- Do not add an Active Groups metric or Create Group action: there is no persistent student-group capability.
- Do not add a Student Progress Snapshot or progress percentages: there is no verified, standardized progress read model to support them.
- Do not add attendance or assessment indicators without their underlying domain workflows and records.
- Do not add missing-meeting-link alerts without an explicit business rule.
- Keep pending actions limited to the currently supported booking-request workflow.
- The Students — Main view enhancement was delivered separately and merged in PR #105. This phase should not rework that page unless a concrete integration issue is found.

## Implementation plan

1. Compare the current Overview at desktop and mobile widths against the composition above.
2. Verify every summary card, shortcut, Quick Add item, class link, and booking-request action has a valid destination.
3. Verify empty, loading, missing-time-zone, and error states.
4. Check keyboard navigation, focus visibility, semantic headings, and light/dark appearance.
5. Make only the specific UI or interaction refinements required by those checks.
6. Add or update focused tests for any changed behavior.
7. Run the repository validation command and provide a manual UI checklist for local acceptance.

## Acceptance criteria

- [ ] The desktop composition follows the agreed greeting → indicators → two-column classes/attention → shortcuts hierarchy.
- [ ] The mobile layout preserves the agreed reading order without horizontal overflow.
- [ ] Quick Add is accessible and every offered action leads to an existing workflow.
- [ ] Active students indicator opens the student directory with the Active filter applied.
- [ ] Pending actions indicator moves to Needs Your Attention.
- [ ] Today's Classes uses teacher-local date boundaries and only displays the authenticated teacher's lessons.
- [ ] Needs Your Attention shows only supported, actionable booking requests.
- [ ] All empty/loading/error/time-zone states remain understandable.
- [ ] No unsupported progress, attendance, assessment, group, or analytics data is fabricated.
- [ ] Existing Teacher Workspace shell, authorization, and design language are preserved.
- [ ] Automated checks and manual UI validation pass.

## Implementation status

- Updated the responsive placement of Quick Add: desktop keeps it beside the greeting; mobile places it after Workspace Shortcuts.
- Kept a single Quick Add instance in the rendered page to avoid duplicate element IDs and duplicate interactive controls.
- Updated the loading skeleton to mirror the responsive placement.
- No data model, database schema, dependency, or authorization changes.
- Local validation and browser verification remain pending.

## Validation notes

The repository contains unit tests for dashboard query behavior and date/time-zone calculations, plus dashboard routing integration coverage. These tests are useful evidence but do not replace visual, responsive, keyboard, or real database-backed tenant-isolation checks.

No local test or browser execution has been performed as part of this remote repository research pass. The project owner will perform local validation after implementation changes are pushed.
