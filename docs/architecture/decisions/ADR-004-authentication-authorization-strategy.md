- Status: Accepted
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-002 — Modular Monolith Architecture; ADR-003 — Database and Data Access Strategy
Context
The platform needs a secure way for the teacher and students to access their respective workspaces. The initial pilot is intentionally small and teacher-led. Student access should be controlled by the teacher rather than opened through unrestricted public registration.

The authentication approach must fit the approved application direction: a single Next.js application, PostgreSQL persistence, and a modular-monolith architecture. Authentication establishes who a user is; authorization determines what that user is allowed to access.

The platform must also distinguish an account used to sign in from a student profile containing educational information. These concepts are related, but they are not interchangeable.
Decision
1. Authentication framework
Use Better Auth as the application's authentication framework.

Better Auth will manage the authentication lifecycle and user sessions. Its persistence will use the PostgreSQL database established in ADR-003.
2. Login method
The MVP will support email and password authentication only.

Google sign-in and other social login providers are not included in the initial implementation. Adding another identity provider can be considered later through a separate decision or an explicit revision to this ADR.
3. Student account provisioning
There will be no public self-registration in the MVP.

The teacher will create or invite student accounts. The implementation must ensure that an invitation or account-provisioning flow does not allow an uninvited person to gain access merely by registering with an email address.

The precise invitation delivery mechanism and email service provider are implementation details to be selected separately. This ADR does not choose an email delivery vendor.
4. Roles and authorization ownership
The application role set for the initial platform includes:
- `ADMIN` — platform-level administrative access.
- `TEACHER` — teacher workspace and teacher-authorized operations.
- `STUDENT` — personal Student Workspace access.

Permissions are explicit and workspace-specific:
- `ADMIN` may access the protected System Admin workspace only. It does not receive the Teacher Workspace, Student Learning Space, or Parent Learning Space permission.
- `TEACHER` may access the Teacher Workspace and teacher-authorized operations.
- `STUDENT` may access only the personal Student Workspace under the eligibility and ownership checks below.
- `PARENT` access is governed by ADR-015 and requires an active guardian-student relationship.

System Admin may manage approved platform account identity and access operations. The `ADMIN` role does not grant access to student academic profiles, learning records, assessments, attendance, private teacher notes, internal school records, teacher-owned scheduling data, student preview, impersonation, or cross-student access. Account identity metadata exposed to System Admin is limited by the approved Identity & Access projection; it is not a grant to read the linked student profile.

Workspace access, operation capability, resource ownership/relationship, and field/data projection are separate server-side authorization requirements. A workspace permission must never be treated as a substitute for resource-scope or field-level authorization.

The application owns role assignment and authorization decisions. Roles must be assigned and changed through trusted server-side application logic; they must not be accepted from client-controlled input.

Authorization checks must be performed on the server for protected pages, server actions, API endpoints, and access to protected learning data. Hiding a user interface element is not an authorization control.
5. Account identity and student profile
A user account represents an identity that can authenticate.

A student profile represents the student's educational record within the platform.

These will be modeled as distinct concepts and explicitly linked when a student account is provisioned. The implementation must not assume that every user account is itself a student profile.
6. Student data isolation
A student may access only their own permitted learning space and associated records.

The teacher may access and manage student records within the teacher's authorized scope. These ownership and relationship checks must be enforced server-side, including when data is accessed through routes, server actions, APIs, or file references.

Student Workspace access additionally requires an authenticated,
non-suspended account whose current database role is `STUDENT`, a linked
academic Student profile with `ACTIVE` status, and ownership derived only from
the authenticated user ID. Missing, inactive, or mismatched profiles are
denied. The policy does not provide administrative preview or impersonation.
7. Session and persistence strategy
Better Auth will manage authentication sessions, with persistence aligned to the PostgreSQL and Prisma strategy defined in ADR-003.

Application business logic and authorization policies must remain under application control rather than being implicitly delegated to the authentication provider.
Consequences
Positive consequences
- A single authentication framework supports the initial teacher and student experiences.
- Email/password keeps the MVP's login options narrow and avoids introducing an external identity-provider configuration.
- Teacher-controlled provisioning prevents unrestricted public account creation.
- Application-owned roles keep authorization aligned with the platform's business rules.
- Separating user accounts from student profiles preserves a clear distinction between access identity and educational data.
- Server-side ownership checks provide a foundation for protecting each student's learning space.
Trade-offs and responsibilities
- The application must support secure password handling and account recovery.
- An email delivery provider and the operational details for invitation and password-recovery emails still need to be selected.
- The team must implement and test server-side authorization consistently across all protected access paths.
- Teacher-managed provisioning adds an operational step when onboarding students.
Out of Scope
The following are not part of this decision or the initial MVP unless separately approved:
- Google sign-in or other social identity providers.
- Public self-registration.
- Guardian or parent accounts (superseded by ADR-015, which defines the approved parent identity and guardian-student authorization model).
- Multiple teacher organizations, complex organization membership, or advanced permission hierarchies.
- Google Drive, Google Calendar, or other third-party API access.
Revisit This Decision When
Revisit this ADR if the product requires social login, multiple teachers with differentiated access, organization-level tenancy, materially different account-provisioning needs, or a material change to the parent/guardian access model defined in ADR-015.
Implementation Notes
Implementation must follow this ADR and the related accepted architecture decisions. Before implementation, the coding agent may inspect the repository and report compatibility concerns, but must not independently change the selected authentication framework, login method, provisioning policy, or authorization model.

The email delivery provider and detailed invitation/password-recovery mechanics remain open implementation decisions and should be brought back for approval if they require a new architectural or vendor commitment.