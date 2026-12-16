# Student Profile — Assessments

## Purpose

Provide teachers with a student-scoped view of class feedback and an explicit publication step. Published feedback is readable by the student who owns the corresponding lesson booking.

## Class Feedback

- Reuse the existing `TeacherClassAssessment` record and its five teacher-authored fields.
- The profile list includes only the authenticated teacher's student and completed, confirmed individual lesson bookings that are already eligible for the existing assessment editor.
- A lesson without an assessment is `Not started`.
- A saved assessment with no publication timestamp is `Ready for review` (teacher-only draft).
- An assessment with `publishedAt` is `Published`.
- Saving changes resets publication to draft. The teacher must explicitly publish again.
- Publishing requires at least one non-empty assessment field.
- The teacher identity is derived from the authenticated session. Student ownership and lesson ownership are checked server-side.
- Student access is scoped to the student's own confirmed lesson booking and published feedback only. Draft feedback is never selected for the student view. Students read published feedback from the corresponding lesson details under My Lessons.

## Learning Snapshots

Keep the section visible as a future capability. Do not create snapshot records, counts, scores, or generation behavior until the product workflow is defined.

## Course Assessments & Reports

Show the reference categories as unavailable future capabilities. Do not create assessment workflows or reports in this phase.

## Explicit boundaries

- No change to the Student Profile Overview or Progress.
- No attendance inference.
- No assessment of group lessons; the current assessment workflow supports completed individual lessons only.
- No AI-generated content is published automatically. Existing transcript analysis remains teacher-reviewed; publication is a separate teacher action.
- No aggregate proficiency score or learning snapshot is inferred from class feedback.


## Assessment overview presentation alignment

- Keep the student Assessments tab as the student-scoped overview for class feedback.
- Present each eligible completed individual lesson as a distinct feedback row with lesson title, lesson date, publication state, and a clear create/review destination.
- Distinguish the three lifecycle states: Not started, Ready for review, and Published.
- Keep Learning Snapshots visible as a future capability; do not create snapshot records or expose a generation action until its workflow is defined.
- Keep Course Assessments & Reports visible as future capabilities: Progress Assessment, Progress Review, Final Assessment, and Learning Report.
- Do not invent snapshot counts, progress values, assessment dates, or course-level statuses.

## Student profile navigation

- Primary visible tabs are Overview, Progress, Attendance, Assessments, Learning GPS, and Notes.
- Classes, Academic Records, and Details are removed from the primary tab navigation.
- Preserve legacy destinations for existing internal actions and saved links: Classes and Academic Records remain routable by their existing query values; Details remains the destination for Edit Profile and Manage Status actions.
- Removing a primary tab does not delete the underlying class history, academic record, profile editing, or status-management functionality.
- Assessment links in the Progress area should point to the Assessments tab, not the removed Academic Records tab.
