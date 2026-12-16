# Teacher My Students — Research and Implementation Plan

- **Status:** Implemented — awaiting local validation
- **Date:** 2026-12-16
- **Base:** `main` at `abe081032d9d3c81dc186c32e7883bbc52793200`
- **Feature branch:** `feature/student-enhancement-view`

## 1. Objective

Improve the Teacher Portal's **My Students** experience so teachers can quickly find assigned students, understand their academic status, and open a focused profile for each student. Preserve the current product scope, data ownership, security boundaries, and existing workflows.

This is an enhancement to the existing Student Management capability, not a redesign of the entire Teacher Portal or a new domain implementation.

## 2. Research findings — current implementation

### Student Directory

- Route: `/teacher/students`.
- Server page loads records through `getStudents()`.
- `getStudents()` calls `requireTeacher()` and scopes the query by the authenticated teacher's `teacherId`.
- The directory currently provides name/email/phone search, academic-status filtering, status counters, responsive desktop table/mobile cards, and navigation to each profile.
- Available list data includes name, preferred name, contact details, learning language, proficiency level, academic status/reason, and whether a user account is linked.
- The current directory does not have a proficiency-level filter.

### Student Profile

- Route: `/teacher/students/[studentId]`.
- `getStudent(studentId)` is teacher-scoped through `requireTeacher()`.
- Existing tabs: Overview, Learning, Classes, Academic Records, Details.
- Learning already contains Learning Goals, Assigned Learning and Current Focus.
- Classes presents class/booking history; it explicitly does not claim that completed classes prove attendance.
- Academic Records contains existing records and explicitly identifies formal assessment results as not yet supported by the academic-records module.
- Teacher Private Notes already have a persisted service and UI component, but are currently embedded in Overview rather than having a dedicated profile section.
- Details contains profile editing, academic status management/history and student portal access/provisioning/invitation workflows.

### Existing data and capability boundaries

- Student records include academic status, learning language, proficiency level, learning goals, current focus, teacher ownership, optional linked user account, teacher notes and guardian relationships.
- Lesson and LessonBooking represent scheduled classes and bookings. `LessonKind.GROUP` describes a group lesson; it is not a persistent student cohort/group entity.
- Student assignments and resource completions are implemented separately from the Student record.
- Teacher class assessments exist, but the current profile's Academic Records UI states that formal assessment results are not yet supported as a complete academic-record workflow.
- There is no verified attendance-record model in the current Student Profile implementation.
- There is no standardized, validated learning-progress percentage or on-track/needs-attention rule.
- There is no basis for inventing program labels such as Kids/Teens/Professionals or persistent group labels in the directory.

## 3. Product and domain decisions

1. **Keep Student Management as the owner of student identity/profile, academic status and teacher ownership.**
2. Treat the Teacher Directory and Student Profile as application/presentation experiences that compose existing capabilities; do not create a new bounded context for either screen.
3. Keep Learning Goals, Assigned Learning and Current Focus within the existing Learning area.
4. Give existing Teacher Private Notes a dedicated **Notes** profile tab, reusing the current persistence, authorization and CRUD workflow.
5. Add a proficiency-level filter using the values actually present in the teacher's student records. Do not impose a new proficiency taxonomy or migrate data as part of this UI enhancement.
6. Use truthful directory summary metrics based on the existing academic-status model:
   - Total students
   - Active students
   - Inactive or archived students
7. Do not label academic status as learning performance. In particular, do not introduce "On track", "Needs attention", attendance percentages, skill progress percentages, or assessment counts until the product has explicit definitions and reliable data for those concepts.
8. Preserve the distinction between academic student status and authentication/portal account status.

## 4. Implementation scope

### Included

- Improve the directory summary into three clear, clickable status cards.
- Keep the existing academic-status filter semantics and allow the combined inactive/archived card to filter both statuses.
- Add a proficiency-level filter derived from available student data.
- Keep search, status and level filters composable.
- Preserve responsive desktop/mobile presentation and accessible labels.
- Add a dedicated Notes tab to Student Profile and move the existing private-notes panel there without changing its persistence or business rules.
- Add this research and implementation record to the repository.

### Explicitly excluded

- New attendance tracking or attendance percentages.
- New assessment workflow, grading, or fabricated pending-assessment counts.
- New learning-progress calculations, skill scores, or performance classifications.
- Persistent student groups/cohorts or program entities.
- Changes to student enrollment lifecycle, account provisioning, invitation, authorization or security rules.
- New bounded contexts, microservices, or database migrations.
- Changes to the existing Learning Goals / Assigned Learning / Current Focus behavior.

## 5. Implementation sequence

1. Record baseline research and domain decisions.
2. Enhance the Students Directory with accurate summary cards and combined filters.
3. Add the Notes tab, reusing the current private-notes component and service.
4. Review the diff for unintended behavior and architectural boundary changes.
5. Validate with project checks and local browser testing.

## 6. Acceptance criteria

- The directory shows accurate Total, Active, and Inactive or archived counts.
- Selecting a summary card applies its corresponding academic-status filter.
- The proficiency-level filter contains only levels present in the teacher's own student records and can be combined with search/status.
- Search, filters, clear-filters behavior, empty states and profile navigation continue to work.
- Desktop table and mobile card layouts remain responsive.
- Student Profile has a Notes tab.
- Existing private notes can be read, created, edited and deleted through the Notes tab using the existing server-side authorization and persistence.
- Overview no longer duplicates the Notes panel.
- No unsupported progress, attendance, assessment, program or cohort data is fabricated.
- Existing teacher ownership checks and portal access behavior remain unchanged.

## 7. Implementation status

Implemented on `feature/student-enhancement-view`:

- Student Directory now has three accurate, clickable summary cards: Total students, Active, and Inactive or archived.
- The combined Inactive or archived card applies a filter covering both academic statuses. Individual Inactive and Archived filters remain available in the status selector.
- Added a proficiency-level selector derived from the teacher's actual student records. Search, status and proficiency filters compose; Clear filters resets all three.
- Added a dedicated Notes tab to Student Profile and moved the existing private-notes panel out of Overview. The existing notes service, persistence and actions are reused.
- No database schema or migration changes were introduced.
- No unsupported progress, attendance, assessment, program or cohort metrics were added.

## 8. Validation evidence

Remote GitHub file operations can create and commit source changes, but they cannot run this repository's local Node.js, Prisma, Vitest, lint, typecheck or Next.js build commands. Those checks must be run in the local development environment and their actual results recorded before merge.

Suggested local checks:

```bash
npm run validate
```

Then manually verify:

- Directory counts and combined inactive/archived filtering.
- Search + proficiency + status filter combinations.
- Empty states and clearing filters.
- Desktop and mobile layouts.
- Student profile tabs and Notes CRUD.
- Teacher A cannot access Teacher B's students or notes.
