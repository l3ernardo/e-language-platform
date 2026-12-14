# ADR-015 — Parent Identity and Guardian-Student Authorization

- Status: Accepted
- Date: 2026-12-14
- Decision owners: Founders
- Related decisions: ADR-004 — Authentication and Authorization Strategy; ADR-011 — Security and Data Privacy

## Context

The Parent Portal V1 requires a parent or guardian to authenticate with an independent account and view teacher-reviewed feedback for explicitly linked student profiles. The parent account is an identity; the student remains a separate academic profile and may also have an independent student login account.

Existing guardian contact fields on Student are operational contact information. They do not establish an authenticated identity or authorize access. The existing Invitation model is a single activation invitation per user and is already used by teacher and student provisioning.

## Decision

1. Preserve Better Auth, email/password authentication, disabled public sign-up, and application-owned authorization as defined in ADR-004.
2. Add the application role `PARENT`. Parent workspace access is granted only the dedicated `parent-learning-space` permission.
3. Represent parent access with a persisted `GuardianStudent` relationship between a parent User and an academic Student profile.
4. A relationship is active or revoked. A unique guardian/student pair prevents duplicate links while allowing one parent to access multiple students and multiple parents to access one student.
5. Record the teacher who established the relationship. Teacher-managed creation must verify that the teacher is authorized for the target student.
6. Parent-facing queries must derive the guardian identity from the authenticated session and constrain every student and assessment read to an active relationship. A client-supplied student ID is never sufficient authorization.
7. Parent access is read-only for V1 and limited to the five persisted TeacherClassAssessment fields: observations, strengths, areasForImprovement, pronunciationNotes, and nextSteps.
8. Do not expose transcript content, AI analysis artifacts, StudentTeacherNote records, assignments, or credential management in this V1 parent workspace.
9. Keep the existing Invitation lifecycle unchanged for teacher and student activation. Parent activation will use a distinct invitation purpose/model so invitation targets cannot be confused across account types.
10. Revocation must be checked on each parent data access; it must take effect immediately without relying on client state or a long-lived authorization cache.

## Consequences

- The application gains an explicit, auditable relationship as the authorization boundary.
- Parent identity is independent from student identity and contact-email fields.
- The existing teacher/student invitation activation behavior remains isolated from parent activation.
- Parent account provisioning and invitation delivery remain teacher-managed. The delivery provider is not selected by this ADR.
- The parent route and its data services must enforce relationship scoping server-side and include negative authorization tests.

## Out of Scope

Public registration, shared parent/student login emails, username authentication, parent editing, messaging, billing, complex custody/delegation workflows, numeric grades, and replacement of Better Auth.
