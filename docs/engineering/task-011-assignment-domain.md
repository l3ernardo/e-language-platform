# Task 011 — Student Assignments and Progress Foundation

Date: 2026-12-07

Branch: feature/task-011-2-assignment-domain

Status: Package A1 implementation in progress

## Source specifications

This record consolidates the approved implementation inputs recovered
from the Task 011 planning and architecture sessions:

- Task 011.1 Product Requirements and Functional Specification.
- Task 011 Package A Assignment Backend Foundation proposal.
- The Package A architecture review amendments.
- Task 011 — Package A1 Database and Domain Implementation.

Parent issue: l3ernardo/e-language-platform#53.

Task 010 remains an implementation candidate until its formal
acceptance is completed.

## Package A1 scope

Package A1 implements assignment database models, resource completion
records, PostgreSQL integrity constraints, historical protection,
assignment domain functions, eligibility policies, Zod validation,
derived progress, and unit and isolated PostgreSQL tests.

It does not implement assignment services beyond the domain foundation,
teacher or student UI, API routes or Server Actions, progress mutation
services, lesson association, managed binary delivery, quizzes, AI,
Learning GPS or Teacher Copilot.

## Functional baseline

- Assignments belong to academic `Student` profiles, not authentication
  `User` accounts.
- An active Student may receive an assignment before account activation.
- Assignments permanently pin an exact published `CapsuleVersion`.
- New assignments resolve the latest eligible published version.
- Never silently fall back to an older version.
- A stale confirmation is rejected; package A2 will add the final
  service-level confirmation UX.
- All resources are required for Package A1.
- One active assignment is allowed per Student and pinned version.
- Revocation is a new lifecycle state and reassignment creates a new
  assignment row after revocation.
- `ACTIVE` assignments may transition only to `REVOKED`.
- Explicit student start and resource completion operations are supported
  by domain contracts.
- Resource completion represents learner-reported participation, not
  mastery or academic evaluation.
- Completion, assignment metadata and progress remain separate concerns.
- Historical assignment and completion records are preserved.
- Revocation may expose metadata but does not expose assigned content.
- Archiving a capsule prevents new assignments without automatically
  invalidating existing assignments.

## Assignment and progress model

`StudentCapsuleAssignment` records the authorization grant and historical
assignment:

- `studentId`
- `assignedByTeacherId`
- `capsuleVersionId`
- `status`
- `instructions`
- `dueDate`
- `assignedAt`
- `revokedAt`
- `startedAt`
- `revision`
- timestamps

It does not persist a redundant capsule ID. The capsule is derived through
the pinned `CapsuleVersion`.

`StudentResourceCompletion` records one explicit completion per
assignment/resource pair:

- `assignmentId`
- `resourceId`
- `capsuleVersionId`
- `completedAt`

Progress is derived, never persisted:

- `NOT_STARTED`: no `startedAt` and no completions.
- `IN_PROGRESS`: started and not all required resources complete.
- `COMPLETED`: every required resource complete.

The completion timestamp is derived from the latest required-resource
completion. Package A1 does not add persistent progress status,
percentage or completion-summary fields.

## Eligibility policy

The request must be for the current teacher-owned, non-archived
`LearningCapsule`. The pinned version must be published and equal to the
capsule's latest published version.

Supported assignment resources are:

- native `TEXT`;
- validated HTTPS `EXTERNAL_VIDEO`;
- validated HTTPS `EXTERNAL_ACTIVITY`;
- validated HTTPS `PRESENTATION`.

External resources are normal outbound links. No arbitrary HTML,
embedded markup or native quiz behavior is allowed.

Managed `FILE` resources, including documents, images and audio, remain
unsupported for student assignment. Unsupported latest-published
resources reject assignment instead of selecting an older version.

## PostgreSQL integrity

The migration must provide:

- A partial unique index for one active assignment per Student and
  CapsuleVersion.
- Restricted foreign keys for students, teachers, pinned versions,
  assignments and resources.
- Composite resource-to-version integrity for completions.
- Unique assignment/resource completion records.
- Nonnegative assignment revisions.
- Valid revocation timestamps and irreversible active-to-revoked
  transitions.
- Immutable assignment identity, assigned timestamps and established
  start timestamps.
- Immutable completion records.
- Protection against deleting resources in assigned versions, including
  resources without completion records.
- Protection against deleting pinned versions and assignment histories.
- Appropriate Student, teacher and date indexes.

Previously applied migrations must not be modified.

## Validation contracts

The future service boundary will use strict Zod objects for:

- create assignment;
- update assignment metadata;
- revoke assignment;
- assignment lookup;
- Student assignment listing;
- start assignment;
- complete resource.

Create assignment accepts `studentId`, `capsuleId`,
`confirmedVersionId`, `expectedCapsuleRevision`, optional `instructions`
and optional `dueDate`. Instructions are limited to 5,000 characters.
Due dates are calendar dates with PostgreSQL `DATE` semantics. Real
calendar dates are required and timezone-dependent shifts are prohibited.

Unexpected fields and invalid UUID identifiers are rejected.

## Transaction and locking notes for later packages

Later mutation services must reuse an explicit teacher or Student
transaction boundary and lock rows in deterministic order:

- Teacher mutations: Teacher User, Student, CapsuleVersion,
  LearningCapsule, Assignment, completion rows.
- Student mutations: authenticated Student User, Student profile,
  Assignment, completion rows.
- Account relinking: affected User rows in deterministic ID order,
  followed by the Student profile.

Assignment creation must re-read the latest published version and
compare both the confirmed version ID and capsule revision.
Concurrent duplicates are enforced by the partial unique index.
Concurrent completion and revocation serialize on the assignment row.
Suspension and deactivation are rechecked inside the transaction.
No automatic ownership transfer is implemented.

## Acceptance mapping

Package A1 acceptance requires:

- Valid assignments can be persisted for active teacher-owned Students.
- Invalid foreign keys and cross-owner relationships are rejected.
- Duplicate active assignments are rejected and reassignment succeeds
  after revocation.
- Assignment lifecycle and timestamp transitions are enforced.
- Assignment identity, start timestamps and completion histories are
  immutable.
- Cross-version resource completions are rejected.
- Pinned versions and assigned resources cannot be deleted.
- Instructions and due dates validate as specified.
- Empty capsules and unsupported latest-published resources are rejected.
- Latest-published, stale-version and archived-capsule policies are
  covered.
- Derived NOT_STARTED, IN_PROGRESS and COMPLETED states are correct.
- Completion percentage and completion timestamp are derived correctly.
- Existing Task 010 PostgreSQL tests detect no migration regressions.
- All database tests use only the guarded local
  `e_language_platform_test` database.

## Package A2 service contracts

Package A2 provides server-side assignment services and authorization
query boundaries. It does not add assignment UI, Server Actions, API
routes or progress mutation operations.

### Teacher services

- `listAssignableCapsules`
- `createStudentAssignment`
- `updateAssignment`
- `revokeAssignment`
- `listStudentAssignments`
- `getTeacherAssignment`
- `getStudentProgress`

Teacher operations require the current non-suspended `TEACHER` role.
Student targets must remain owned by the teacher. Assignment creation
is allowed for active academic Students, including profiles that do not
yet have a linked platform account. Active assignment revocation remains
available when a Student becomes inactive.

`updateAssignment` distinguishes omitted fields from explicit `null`
clearing and requires the assignment revision. `revokeAssignment`
preserves the original revocation timestamp on repeated revoke requests.

### Student services

- `listMyAssignments`
- `getMyAssignment`
- `getMyAssignedCapsule`
- `getMyAuthorizedResource`
- `getMyAssignmentProgress`
- `listMyAssignmentHistory`

Student identity is derived from the authenticated database User and
the current academic `Student.userId` linkage. Every operation requires
the current non-suspended `STUDENT` role and an active academic profile.
The assigning teacher must remain the Student's owner and an eligible
non-suspended teacher.

Revoked assignments expose metadata and derived progress only. They do
not expose native payloads, external URLs or managed asset information.
Active archived-capsule assignments remain accessible because archival
does not mutate the pinned published version.

### Resource delivery

Package A2 returns native text and validated HTTPS external video,
activity and presentation resources. It never returns `FILE` resources,
storage keys or private asset URLs. External resources are delivered as
links only; the server does not fetch or execute external markup.

### Transaction and locking

Teacher mutations lock the teacher `User`, then the target Student,
capsule, pinned version and assignment in deterministic order.
Student reads lock the authenticated Student `User`, linked Student
profile, assignment and assigning teacher. Account relinking therefore
loses old-account access because every request rechecks `Student.userId`.

Package A1 partial uniqueness, foreign keys and triggers remain the final
integrity boundary. `P2002` duplicate assignment conflicts are returned
as `DUPLICATE_ASSIGNMENT`; stale publication and revision confirmations
return `STALE_VERSION`.

### Structured errors

Assignment services use `INVALID_INPUT`, `FORBIDDEN`, `NOT_FOUND`,
`NOT_ASSIGNABLE`, `UNSUPPORTED_RESOURCE`, `STALE_VERSION`,
`DUPLICATE_ASSIGNMENT`, `CONFLICT`, `INVALID_STATUS`,
`RESOURCE_UNAVAILABLE` and `INTERNAL_ERROR`.

Foreign IDs and inaccessible data use non-disclosing `NOT_FOUND`,
`FORBIDDEN` or `NOT_ASSIGNABLE` outcomes. Raw Prisma and PostgreSQL
errors are not returned to callers.

### Package A2 acceptance coverage

- Teacher and Student account, role and suspension boundaries.
- Foreign and inactive Student/teacher ownership boundaries.
- Latest-published stale confirmation and unsupported resource rejection.
- Exact pinned-version assignment and historical access.
- Metadata update, explicit clearing and optimistic revision checks.
- Idempotent revocation and historical progress preservation.
- Active assignment access after capsule archival.
- Cross-version and managed-file resource denial.
- Request-scoped, non-cached teacher and Student DTO projections.

## Package A2 finalization evidence

### PostgreSQL concurrency guarantees

The dedicated suite is
`tests/integration/assignment-concurrency.test.ts`. It uses
independent Prisma/PostgreSQL transactions and row-lock controlled
synchronization; it does not simulate concurrency with mocked promises.

Covered outcomes:

- Two simultaneous active inserts yield exactly one assignment and one
  `P2002` partial-unique-index conflict.
- Publication and assignment creation serialize on the capsule row.
  Assignment creation succeeds only after the version/capsule is published.
- A stale old-version insert is rejected after a newer version publishes.
- Two metadata updates against revision zero yield exactly one persisted
  update and revision one.
- Archival winning the capsule race rejects assignment creation.
- Student deactivation winning the profile race rejects assignment
  creation.
- Teacher suspension winning the teacher-row race rejects assignment
  creation.

The transaction boundaries do not disable Package A1 triggers or
integrity constraints. Database rejections remain the final boundary;
service helpers translate duplicate conflicts and stale conditions into
stable structured outcomes.

### Authorization acceptance mapping

| Acceptance requirement | Unit or mocked coverage | Real PostgreSQL coverage |
|---|---|---|
| Cross-teacher assignment isolation | `assignment-service.test.ts`: `rejects ADMIN in teacher operations` | `assignment-database-security.test.ts`: `rejects foreign-owner student assignment` |
| Cross-student assignment isolation | No Student lookup is trusted by caller-supplied identity | `assignment-database-security.test.ts`: `isolates assignments across academic Students and current account linkage` |
| ADMIN denial | `assignment-service.test.ts`: `rejects ADMIN in teacher operations`; `assignment-authorization.test.ts`: `rejects ADMIN accounts as teachers` | N/A; role enforcement is service-level |
| Suspended teacher access restrictions | `assignment-authorization.test.ts`: suspension expiration; `assignment-service.test.ts`: suspended state | `assignment-concurrency.test.ts`: `rejects assignment creation after teacher suspension wins` |
| Suspended Student account restrictions | `assignment-service.test.ts`: suspended state; `assignment-authorization.test.ts`: `accepts active unsuspended students` | Student account transaction helper rechecks current User state |
| Inactive academic Student restrictions | `assignment-authorization.test.ts`: `requires an active linked student profile` | `assignment-database-security.test.ts`: `rejects inactive student assignment`; concurrency: deactivation winner |
| Current account linkage and former-account denial | `assignment-authorization.test.ts`: `rejects former account linkage` | `assignment-database-security.test.ts`: `isolates assignments across academic Students and current account linkage` |
| Revoked metadata-only history | `assignment-service.test.ts`: `returns metadata-only revoked assignment history` | Revoke and history preservation tests in `assignment-database-security.test.ts` |
| Archived capsule access for existing assignments | Student content service rejects revoked only; active pinned access remains separate from capsule lifecycle | `assignment-database-security.test.ts`: `preserves existing assignments after capsule archival` |
| Exact pinned-version access | Pinned version selection is tested in assignment domain/policy | Stale-old and version deletion tests in `assignment-database-security.test.ts` |
| Cross-version resource denial | `assignment-service.test.ts`: `denies cross-version and managed FILE resource access` | `assignment-database-security.test.ts`: completion cross-version integrity; `assignment-concurrency.test.ts`: stale publication |
| Managed FILE resource denial | `assignment-policy.test.ts`: rejects managed file resources; `assignment-service.test.ts`: managed FILE denial | Resource payload remains denied by the student service |

Real-session HTTP and browser acceptance remain deferred because Package A2
does not add routes or UI.

### Final test counts

- Package A2 baseline: 1,588 passed, 67 skipped before A3.
- Final default suite: 1,596 passed, 79 skipped.
- Assignment progress unit tests: 8 passed.
- Combined Package A3 progress persistence and concurrency suites:
  12 passed.
- Combined Package A3, A2, A1 and Task 010 PostgreSQL suite:
  79 passed across seven integration files.
- Prisma validate and generate: passed.
- TypeScript: passed.
- ESLint: passed.
- Production build: passed.
- Isolated PostgreSQL migrations:
  16 migrations applied and `e_language_platform_test` up to date.
- `git diff --check`: passed.

### Remaining manual acceptance requirements

- Browser and real-session HTTP authorization.
- Teacher workspace assignment operation acceptance.
- Student workspace materials presentation and navigation.
- Real external HTTPS worksheet availability.
- Independent owner review of Task 010 and Task 011 formal acceptance.

### Package A3 integration contracts

Package A3 may add only the excluded progress mutation operations:

- `startAssignment`
- `completeResource`

Package A3 must use the active assignment and exact pinned resource
relationships, serialize on the assignment row, make completion
idempotent, preserve completion history and reject progress mutations
after revocation. Package A3 must not relax existing account, ownership,
suspension or cross-version constraints.

## Package A3 learning progress services

### Exported service contracts

- `startMyAssignment(input)` sets `startedAt` exactly once and returns
  derived progress.
- `completeMyResource(input)` creates or preserves one immutable
  assignment/resource completion and returns derived progress.

Both operations return `AssignmentResult<T>` and never expose raw Prisma,
PostgreSQL or storage details.

### Progress DTO

Progress responses include:

- `state`: `NOT_STARTED`, `IN_PROGRESS` or `COMPLETED`;
- `requiredResourceCount`;
- `completedResourceCount`;
- `completionPercentage`;
- `startedAt`;
- `completedAt`;
- `completedResourceIds`.

All resources in the pinned published version are required. The state is
derived from `startedAt` and completion records. No progress status,
percentage or completion timestamp is persisted.

### Authorization and mutation rules

Progress mutations require the current non-suspended `STUDENT` account,
the currently linked active academic Student, the owned active
assignment, and a non-suspended owning teacher. Assignment and resource
queries recheck these boundaries inside the transaction.

Start and completion do not run for `REVOKED` assignments. Resource
completion requires explicit start, exact pinned-version membership and
an eligible native-text or validated HTTPS external resource. Managed
`FILE` resources remain unsupported.

Repeated start and completion preserve the original timestamps.
Concurrent resource completions serialize on the assignment row and the
unique `(assignmentId, resourceId)` key remains authoritative.

### A3 PostgreSQL and unit evidence

`tests/unit/assignment-progress-service.test.ts` covers Student-only
authorization, invalid input, explicit start, repeated start,
partial completion, repeated completion and completion timestamp
preservation.

`tests/integration/assignment-progress.test.ts` covers persistence of
start/completion records, before-start rejection, partial/final state,
cross-version rejection, managed-file denial, revocation and inactive
Student behavior.

`tests/integration/assignment-progress-concurrency.test.ts` covers
concurrent starts, duplicate and different-resource completions,
completion-versus-revoke races and status changes. Independent
PostgreSQL transactions and assignment-row locking are used.

No migration is required for A3. A1's immutable timestamp, status,
foreign-key and completion uniqueness protections are reused.

## Package B — Teacher Assignment Workspace

The teacher workflow is integrated into the existing Student profile
without changing Student Management or platform-account provisioning:

- `/teacher/students/[studentId]` shows authorized assignment totals,
  active/revoked lifecycle counts, derived progress counts and history.
- `/teacher/students/[studentId]/assignments` presents the full
  active and revoked history.
- `/teacher/students/[studentId]/assignments/new` lists eligible and
  ineligible teacher-owned capsules and confirms the latest published
  version and capsule revision before assignment.
- `/teacher/students/[studentId]/assignments/[assignmentId]` shows
  pinned-version metadata, derived progress and per-resource completion,
  edits instructions and due dates using optimistic revisions, and
  requires explicit confirmation before revocation.

The teacher assignment Server Actions accept only form values and pass
mutations to the existing authorized assignment services. Those services
derive teacher identity from the current session and recheck ownership,
eligibility, active Student status, exact published-version confirmation
and assignment revision in the transaction. Server Actions validate
revision and route identifiers before use, preserve omitted metadata
fields, and revalidate the profile, history, creation and current detail
routes after success.

Teacher projections expose resource titles, ordering and completion
timestamps for progress review, but do not expose resource payloads,
external URLs or managed asset data. Summary progress-state totals include
revoked assignments so historical learner progress remains visible.
Capsule-version conflicts require a full refresh and a fresh selection;
metadata revision conflicts offer a refresh path rather than overwriting
concurrent edits.

The assignment routes provide loading, empty, pending and structured
error states. Revocation and conflict feedback use text labels, and form
controls expose keyboard focus indicators. Assignment creation remains
available for active academic Students without an activated platform
account and does not create accounts or invitations.

## Package C — Student Materials and Learning Capsule Player

The student-facing workflow is exposed inside the existing Student
Workspace:

- `/student/materials` lists the current Student's authorized active and
  revoked assignments, derived progress, pinned capsule metadata,
  Learning Cycle classifications, resource counts and informational due
  dates. Loading, empty and query-error states are distinct.
- The All, Explore, Connect, Reflect and Practise controls filter the
  descriptive capsule classifications. Assignments with no classification
  remain available through All.
- `/student/materials/[assignmentId]` presents the exact pinned
  `CapsuleVersion`, teacher instructions, assignment and due dates,
  resource list, resource completion indicators and derived progress.
  Revoked assignments expose no capsule content.
- `/student/materials/[assignmentId]/resources/[resourceId]` presents an
  authorized resource player with previous/next navigation, current
  resource identification, overall progress and explicit completion.

The UI reuses `listMyAssignments`, `getMyAssignment`,
`getMyAssignedCapsule`, `getMyAuthorizedResource`,
`startMyAssignment` and `completeMyResource`. It does not derive or persist
new progress values. Page rendering and navigation do not start an
assignment. Only `startLearningAction` changes `startedAt`, and repeated
starts remain idempotent in the progress service.

Native text is rendered as text. Supported HTTPS external video, activity
and presentation resources open with `target="_blank"` and
`rel="noopener noreferrer"`; external links do not complete resources.
Managed files and unsupported payloads return unavailable states and do
not expose asset keys or private endpoints. Completion is available only
through an explicit learner button and remains idempotent through the
existing service.

The student navigation includes My Materials for Student accounts. The
workspace shell and routes use the existing responsive and focus styles.
No browser accessibility, real authenticated database isolation or
student-session acceptance was performed as part of automated
implementation validation.
