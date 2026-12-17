# Profile field permission matrix

Status: Initial implementation baseline  
Scope: Teacher, student, and parent/guardian views of a student profile.

This matrix defines field capabilities independently from workspace access. It does not replace authentication, record ownership, teacher scope, or guardian relationship checks.

## Actions

- **View** — read the field in the relevant profile experience.
- **Edit** — change the field's value.
- **Manage** — perform lifecycle or administrative operations associated with the field.

## Matrix

| Profile field | Admin | Teacher | Student (own profile) | Parent (linked student) |
|---|---|---|---|---|
| Name / preferred name | View, Edit, Manage | View, Edit, Manage | View | View |
| Email / phone | View, Edit, Manage | View, Edit, Manage | View | Restricted |
| Date of birth | View, Edit, Manage | View, Edit, Manage | Restricted | Restricted |
| Guardian contact details | View, Edit, Manage | View, Edit, Manage | Restricted | Restricted |
| Learning language / proficiency | View, Edit, Manage | View, Edit, Manage | View | View |
| Learning goals | View, Edit, Manage | View, Edit, Manage | View | View |
| Current learning focus | View, Edit, Manage | View, Edit, Manage | View | Restricted |
| Enrollment status | View, Edit, Manage | View, Edit, Manage | View | View |
| Status reason / history / expected return | View, Edit, Manage | View, Edit, Manage | Restricted | Restricted |
| Progress | View, Edit, Manage | View, Edit, Manage | View | View |
| Attendance | View, Edit, Manage | View, Edit, Manage | View | View |
| Assessments | View, Edit, Manage | View, Edit, Manage | View | Restricted |
| Published teacher feedback | View, Edit, Manage | View, Edit, Manage | View | View |
| Private teacher notes | View, Edit, Manage | View, Edit, Manage | Restricted | Restricted |
| Internal school records | View, Edit, Manage | View, Edit, Manage | Restricted | Restricted |

## Enforcement requirements

1. Workspace authorization is checked server-side before profile data is accessed.
2. Student records are scoped to the authenticated student's linked profile.
3. Teacher access is constrained by the teacher's authorized student scope.
4. Parent access requires an active guardian-student relationship and is scoped to linked students only.
5. Parent feedback must be published before it is exposed; private teacher notes and internal records are never included in the parent projection.
6. UI visibility is not an authorization boundary. Server actions, route handlers, queries, and file access must enforce the same policy.
7. Student and parent fields are read-only in this baseline. Self-service editing requires a separately implemented and tested workflow.

## Implementation notes

The executable policy lives in `src/lib/profile-field-permissions.ts`; unit coverage lives in `tests/unit/profile-field-permissions.test.ts`.

The existing student workspace and parent feedback readers already use explicit server-side field projections. Those projections remain important data-minimization boundaries. This policy centralizes the capability decision for future and existing access paths, but each data-access path must call or otherwise enforce it before exposing or mutating a field.

Teacher profile operations continue to require their existing workspace and student-scope authorization. Admin receives the same profile field capabilities as Teacher; this does not grant Admin student impersonation or access to the student's personal workspace.
