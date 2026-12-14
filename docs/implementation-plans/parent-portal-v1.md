# Parent Portal V1 — Implementation Plan

- Status: In progress
- Target: V1
- Branch: `feature/parent-portal-v1`
- Base: `main`

## Goal

Add a separate, read-only parent experience so a parent/guardian can sign in with their own email and password and view the teacher-reviewed lesson feedback of explicitly linked student(s).

Preserve the existing Next.js modular monolith, PostgreSQL/Prisma data model, Better Auth email/password authentication, teacher-managed student provisioning, and application-owned authorization.

## Approved V1 product decisions

1. Keep Better Auth and the current email/password sign-in flow.
2. Keep public self-registration disabled.
3. Every student account has its own unique email address. If a student does not already have one, the parent arranges a separate email address for the student.
4. A parent has an independent account with the parent's own email address and password. The parent's email is not reused as the student's login email.
5. A parent account is linked to a student through an explicit, persisted relationship; email equality or contact fields do not establish authorization.
6. The parent experience is read-only in this POC and limited to persisted, teacher-reviewed lesson feedback for linked students.
7. Teachers continue to create student profiles and provision student accounts. Parent access is granted through a teacher-managed invitation/linking flow.
8. Password recovery remains email-based. No username authentication or custom recovery flow is in scope.

## Current implementation constraints observed on main

- `User.email` is required and unique; `User.role` is a string with application role validation.
- Current roles are `ADMIN`, `TEACHER`, and `STUDENT`.
- `Student` is a separate academic profile linked optionally to a `User`; its `email` is optional, while student account provisioning validates it and creates a unique `User.email`.
- `Student.guardianName`, `guardianEmail`, and `guardianPhone` are contact fields, not authenticated parent identities or authorization relationships.
- `Invitation` is currently one invitation per user, stores a SHA-256 token hash, expires after 24 hours, and is consumed during activation.
- The current assessment model (`TeacherClassAssessment`) stores qualitative feedback (observations, strengths, areas for improvement, pronunciation notes, and next steps); the schema inspected does not show a numeric grade field.
- The student workspace currently has no feedback/report page or report query. Its overview is a placeholder; the existing student lessons area is focused on lesson bookings and meeting access.
- The existing teacher class-assessment page is the only current UI for `TeacherClassAssessment`. It saves five teacher-reviewed fields: observations, strengths, areas for improvement, pronunciation notes, and next steps.
- The teacher form also handles transcript selection and AI-assisted analysis, but those are teacher workflow features and are not part of the parent read-only view.
- Better Auth is configured for email/password with public sign-up disabled.
- Application-owned role/permission checks and server-side student ownership checks already exist.
- ADR-004 currently lists guardian accounts as out of scope; this feature therefore needs an explicit decision update/addendum before implementation is considered complete.

## Proposed domain change

Add a parent role and an explicit parent-to-student relationship. Keep the student academic profile distinct from the authentication account.

Proposed minimal relationship shape (names to align with repository conventions during implementation):

- `GuardianStudent`
  - `id`
  - `guardianUserId` — FK to parent `User`
  - `studentId` — FK to academic `Student`
  - `status` — V1 can use `ACTIVE` / `REVOKED`
  - `createdAt`, `updatedAt`
  - unique constraint on (`guardianUserId`, `studentId`)
  - indexes supporting lookups by guardian and student

For V1, one parent may be linked to multiple students and a student may be linked to multiple parents. The relation—not the role or a matching email—grants access to the specific student.

Do not use the existing guardian contact fields as the source of authorization. They may remain as operational contact details during this change.

## Proposed workflows

### Teacher onboarding

1. Teacher creates/maintains the student profile as today.
2. Student account is provisioned with the student's own unique email and activated through the existing student invitation flow.
3. Teacher creates or invites the parent account using the parent's own email.
4. Parent accepts the invitation and sets a password through the existing activation mechanism.
5. The application creates/activates the explicit guardian-student relationship only after the parent account is established and the teacher-authorized link is validated.

Implementation must preserve invitation token hashing, expiry, single-use behavior, transaction boundaries, and existing activation eligibility checks. Avoid weakening the current student activation path.

### Parent access

1. Parent signs in through the existing Better Auth email/password flow.
2. Parent workspace resolves only students connected through active `GuardianStudent` records.
3. Parent can view the five persisted assessment fields for each linked student's lesson: observations, strengths, areas for improvement, pronunciation notes, and next steps.
4. Parent cannot edit assessments, access transcript content or AI analysis workflow data, access `StudentTeacherNote` records, manage student credentials, or access unlinked students.

## Authorization rules

- Add a dedicated parent permission/workspace permission.
- Parent authorization must combine role validation with relationship-scoped data access.
- Every parent-facing server page, server action, route handler, and data query must scope by the authenticated parent user ID and active guardian-student relationship.
- Never accept a student ID from the client as sufficient proof of access.
- Teacher access remains scoped to the teacher's existing student ownership/assignment rules.
- Student access remains scoped to the authenticated student's own profile.
- Admin access does not automatically imply parent or student workspace access unless explicitly authorized by a separate policy.
- Revoking a relationship must immediately prevent further parent access.

## V1 non-goals

- Username login or username-only accounts.
- Sharing a parent email between parent and student accounts.
- Parent ability to edit assessments, assignments, attendance, or student profile data.
- Parent-to-parent invitations initiated by students.
- Complex legal custody workflows, multiple guardian types, delegated access, or guardian dispute resolution.
- Parent messaging, billing, payment management, or school-wide analytics.
- Custom identity recovery. Email-based password recovery only.
- Replacing Better Auth, changing the authentication provider, or redesigning existing student/teacher authentication.

## Implementation sequence

1. **Architecture and schema**
   - Update ADR-004 or add a focused ADR documenting parent identity, relationship-based authorization, and V1 scope.
   - Add `PARENT` role and explicit relationship model.
   - Add migration and validate referential actions/constraints.
2. **Parent provisioning**
   - Extend the existing invitation lifecycle in a backward-compatible way to support parent account activation and a teacher-authorized student link.
   - Keep parent email separate from student email.
   - Ensure invitation purpose/target cannot be confused between teacher, student, and parent activation.
3. **Authorization**
   - Add parent permission and server-side `requireParent` / relationship-scoped access helpers.
   - Add tests for unlinked students, revoked links, suspended accounts, unauthenticated access, and cross-student access.
4. **Parent read-only workspace**
   - Add a protected parent route/layout and minimal dashboard.
   - Reuse the existing `TeacherClassAssessment` records and assessment field definitions; add only the relationship-scoped read query and minimal read-only presentation required for the POC.
   - There is no existing student-facing report query or page to reuse. Expose only the five persisted teacher-reviewed assessment fields listed above. Do not expose transcript content, AI-generated analysis, or `StudentTeacherNote` records.
5. **Validation**
   - Run Prisma validation/generation, typecheck, lint, unit tests, integration tests, and production build.
   - Review migration behavior and invitation regression coverage.
   - Open/maintain a PR for review; do not merge without explicit approval.

## Acceptance criteria

- Existing teacher and student sign-in and workspace behavior remain unchanged.
- Student and parent accounts require distinct, unique email addresses.
- Parent activation cannot activate or modify a student account.
- A parent can view only students with an active explicit relationship.
- A parent cannot access student assignments as the student, teacher-only notes, or grade mutation operations.
- Teacher can link a parent only to students within the teacher's authorized scope.
- Relationship revocation immediately blocks parent access.
- Invitation tokens remain hashed, expiring, and single-use.
- Automated tests cover authorization boundaries and invitation lifecycle regressions.
- All repository validation commands pass.

## Open implementation questions to resolve from the codebase

- The schema currently exposes qualitative teacher assessments and assignment/resource completion, but no explicit numeric grade entity. V1 parent scope is a consolidated view of existing student feedback, specifically to validate parent access to student report data; formal numeric grades are out of scope for this slice.
- Which current teacher UI/service is the correct entry point for creating a parent invitation and linking a student?
- Does the current invitation UI support reusing the activation screen without introducing ambiguous invitation purposes?
- Which email delivery mechanism is already available or configured? Do not select a new provider silently.

## Review boundary

The POC should establish the parent role, explicit relationship, and relationship-scoped authorization, then expose the five persisted teacher-reviewed assessment fields in a small read-only view. There is no existing student report UI/query to reuse, so reuse the current assessment records and field definitions rather than duplicating assessment capture or AI analysis workflows. The POC validates that a parent can read only information belonging to linked students.


## Implementation progress

### Completed in the first implementation slice

- Added the `PARENT` application role and registered it with Better Auth's restricted role configuration.
- Added the dedicated `parent-learning-space` permission; it is not inherited by ADMIN, TEACHER, or STUDENT.
- Added the `/parent` workspace destination and a protected parent workspace layout.
- Added the `GuardianStudent` relationship model with ACTIVE/REVOKED status, unique guardian/student pairing, teacher provenance, indexes, and restrictive foreign keys.
- Added the corresponding Prisma migration.
- Added a parent feedback query that derives the parent identity from the authenticated session and requires an ACTIVE relationship in the database query.
- Added a read-only parent page exposing only the five persisted teacher-reviewed assessment fields.
- Added unit coverage for parent role validation, permission isolation, and workspace routing.
- Added ADR-015 to record the parent identity and relationship-based authorization decision without rewriting ADR-004.

### Remaining before V1 is complete

- Implement teacher-managed parent provisioning and a distinct parent invitation/activation lifecycle. The existing teacher/student Invitation flow remains unchanged.
- Add end-to-end authorization tests for active, revoked, unlinked, cross-student, and suspended-parent cases.
- Add teacher-side UI for creating a parent invitation/link.
- Validate Prisma schema/migration, typecheck, lint, unit/integration tests, and production build in a local environment.
- Review the complete diff and CI results before marking the PR ready for review.

The PR remains a draft. No merge is authorized.
