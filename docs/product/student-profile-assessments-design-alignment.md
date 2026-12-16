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
