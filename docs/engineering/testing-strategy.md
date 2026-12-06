# Testing Strategy

## 1. Purpose

This document defines the testing approach for the e-language-platform project.

The objective is to detect regressions, validate business rules, and provide confidence that application behavior matches the approved requirements.

Testing should be automated wherever practical.

Tests are part of the implementation, not an activity postponed until the end of development.

## 2. Testing Principles

Follow these principles:

1. Test observable behavior rather than implementation details.
2. Test business rules and critical application boundaries.
3. Keep tests independent and repeatable.
4. Avoid unnecessary dependencies on external services.
5. Use mocks only when they provide a clear testing boundary.
6. Use real infrastructure when integration behavior needs to be verified.
7. Do not introduce temporary application routes or pages solely for testing.
8. Do not weaken tests to make an implementation pass.
9. Run the relevant test suite before declaring work complete.

## 3. Testing Levels

The project will use three main testing levels.

### 3.1 Unit Tests

Unit tests validate isolated functions and business rules.

Examples:

- Role validation.
- Input validation.
- Permission evaluation.
- Business calculations.
- Data transformation.
- Utility functions.

Characteristics:

- Fast execution.
- No database required.
- No external network calls.
- Minimal dependencies.
- Deterministic results.

### 3.2 Integration Tests

Integration tests validate interactions between multiple application components.

Examples:

- Authentication and session retrieval.
- Authorization helpers.
- Application services interacting with Prisma.
- Database persistence.
- API request validation and responses.
- Transaction behavior.

Use mocks for external boundaries when appropriate.

Use a dedicated test database when the behavior under test depends on actual database interactions.

Never run integration tests against production data.

### 3.3 End-to-End Tests

End-to-end tests validate complete user workflows through the application.

Examples:

- User signs in.
- Unauthorized users cannot access protected areas.
- A teacher accesses the Teacher Workspace.
- A teacher creates or updates a student record.
- A student accesses their permitted learning experience.

End-to-end testing can be introduced as the application develops.

Do not introduce a browser automation framework before the first workflows justify it.

## 4. Testing Tools

The project currently uses Vitest for unit and mocked authorization helper
tests.

| Purpose | Tool | Status |
|---|---|---|
| Unit testing | Vitest | In use; run with `npm test` |
| Authorization helper testing | Vitest | In use with mocked session and redirect boundaries |
| Database-backed authentication testing | Vitest with dedicated PostgreSQL | Deferred; required before external production release |
| React component testing | React Testing Library | Not currently installed; consider only if needed |
| Browser end-to-end testing | Playwright | Future consideration; not currently installed |
| Static analysis | ESLint | In use |
| Type checking | TypeScript compiler | In use |
| Production build validation | Next.js build | In use |
| Database schema validation | Prisma CLI | Available |

Do not assume a proposed testing dependency is installed until the package
configuration confirms it.

No new testing dependencies are authorized by this strategy. Before adopting
another tool, verify compatibility with the current Next.js, TypeScript, and
Node.js versions.

## 5. Test Organization

The preferred initial test organization is:

```text
tests/
├── unit/
│   ├── auth-roles.test.ts
│   └── validations/
│
├── integration/
│   ├── auth-authorization.test.ts
│   ├── authentication/
│   └── students/
│
└── e2e/
    ├── authentication/
    └── teacher-workspace/
```

The current test files are:

- `tests/unit/account-status.test.ts`
- `tests/unit/activation-service.test.ts`
- `tests/unit/auth-config.test.ts`
- `tests/unit/auth-permissions.test.ts`
- `tests/unit/auth-roles.test.ts`
- `tests/unit/role-management.test.ts`
- `tests/unit/student-management.test.ts`
- `tests/unit/student-provisioning.test.ts`
- `tests/unit/workspace-routing.test.ts`
- `tests/integration/auth-authorization.test.ts`
- `tests/integration/dashboard-routing.test.ts`
- `tests/integration/student-workspace-authorization.test.ts`
- `tests/unit/availability-domain.test.ts`
- `tests/unit/availability-schema.test.ts`
- `tests/unit/availability-service.test.ts`
- `tests/unit/calendar-events.test.ts`

The authorization test mocks session retrieval and redirects. It validates
the helper's policy decisions, but it does not exercise Better Auth with
Prisma or a real HTTP request. Keep any future database-backed runtime suite
opt-in so the ordinary `npm test` command does not require a database.

Test files should have descriptive names ending in:

- `.test.ts`
- `.test.tsx`

Keep tests close to their intended responsibility and follow one consistent organization convention.

Do not duplicate test coverage in multiple locations without a clear reason.

## 6. Authentication and Authorization Testing

Authentication and authorization are critical security boundaries.

They must be tested independently and together.

### 6.1 Role Validation Unit Tests

For `lib/auth-roles.ts`, validate:

| Input | Expected result |
|---|---|
| `ADMIN` | Valid |
| `TEACHER` | Valid |
| `STUDENT` | Valid |
| Unknown string | Invalid |
| Empty string | Invalid |
| `null` | Invalid |
| `undefined` | Invalid |
| Number | Invalid |
| Object | Invalid |

### 6.2 Authorization Helper Tests

The existing tests for `lib/auth-authorization.ts` mock the session and
Next.js redirect boundaries. They validate:

| Scenario | Expected behavior |
|---|---|
| No authenticated session | Redirect to `/sign-in` |
| ADMIN accessing `teacher-workspace` | Access granted |
| ADMIN accessing `student-learning-space` | Redirect to `/unauthorized` |
| ADMIN accessing `administrative-functions` | Access granted |
| TEACHER accessing `teacher-workspace` | Access granted |
| TEACHER accessing `student-learning-space` | Redirect to `/unauthorized` |
| STUDENT accessing the `student-learning-space` permission | Permission granted |
| STUDENT Workspace request without a linked ACTIVE profile | Redirect to `/unauthorized` |
| STUDENT accessing `teacher-workspace` or `administrative-functions` | Redirect to `/unauthorized` |
| Invalid role accessing any permission | Redirect to `/unauthorized` |

The tests should verify both authentication enforcement and role enforcement.
Permissions are explicit: ADMIN's `teacher-workspace` permission does not imply
any Student Workspace access. Student data access additionally checks the
authenticated user's profile ownership and ACTIVE academic status.

Student Workspace authorization is covered by
`tests/integration/student-workspace-authorization.test.ts`; fixed dashboard
destinations are covered by `tests/integration/dashboard-routing.test.ts` and
`tests/unit/workspace-routing.test.ts`. These tests use mocked session and
database boundaries. They do not prove real database isolation, concurrent
session behavior, or cross-request cache isolation. The sequential identity
test verifies that profile queries use each current authenticated user ID; it
does not substitute for database-backed or running-route isolation tests.

### 6.3 Test Boundaries

For authorization helper tests:

- Mock session retrieval at the authentication boundary.
- Mock or capture Next.js redirects.
- Verify the correct destination.
- Verify that unauthorized execution does not continue.
- Avoid requiring a real browser or database when testing the helper's isolated behavior.

Separate tests should validate the integration with the actual authentication and database infrastructure where necessary.

Do not expose test-only routes in the production application.

The project owner has deferred a dedicated test database and real session
lifecycle integration tests. These cases are **pending, not passed**, and
remain technical debt before external production release:

- Expired and invalid sessions are rejected.
- A signed-out session remains unusable when its previous cookie is replayed.
- Protected routes reject requests after sign-out.
- Authenticated requests for two users remain isolated.
- ADMIN and TEACHER access and STUDENT denial are verified through the
  running protected route.
- A direct public sign-up request is rejected and creates no account.

Do not use the development or production database to run these tests. They
require an explicitly isolated, dedicated test database.

### 6.4 Scheduling and Calendar Tests

Task 008's automated tests cover:

- Interval boundaries, adjacency, overlap, multiple intervals, and the
  cross-midnight policy.
- IANA time-zone validation and UTC conversion.
- DST gaps, folds, and intervals spanning a DST transition.
- Date override replacement and all-day unavailability semantics.
- Current-teacher scoping, server-side role rechecks, and stale revisions.
- A mocked serialized-write scenario in which a stale concurrent request is
  rejected.
- Calendar event mapping that distinguishes configured availability from
  all-day unavailability and does not invent lessons or bookings.

The service tests mock Prisma. The concurrent-write test simulates transaction
serialization and verifies revision handling; it does **not** prove
PostgreSQL `FOR UPDATE` behavior, database constraints, or real transaction
isolation. Those checks remain pending until an explicitly isolated
PostgreSQL test database is approved and available.

React Testing Library and browser automation are not installed. Responsive
calendar controls, keyboard interaction, focus visibility, screen-reader
announcements, and mobile layouts therefore require manual browser validation.
Source-level labels and automated linting do not establish accessibility
conformance.

### 6.5 Security Considerations

Tests must verify that:

- Client-supplied role values cannot grant privileged access.
- Protected server operations validate permissions.
- A valid session alone does not grant access to every resource.
- Student data access is restricted to the appropriate authorization context.
- UI visibility is never treated as the security boundary.

## 7. Database Testing

When testing database behavior:

- Use a dedicated test database.
- Keep test data isolated.
- Ensure tests are repeatable.
- Clean up data created by tests.
- Avoid destructive operations against development or production databases.
- Validate migration behavior when database schema changes are introduced.

Task 008's generated scheduling migration has not been applied. Automated
Prisma validation checks the Prisma model, while interval-boundary checks in
the migration and transaction locks have not been exercised against a
database.

Use transactions or explicit cleanup strategies where appropriate.

Do not assume that a unit test validates database constraints or transaction behavior.

The current project does not have a dedicated authentication test database
configured. Do not fall back to the application `.env` database for
integration tests. Provision an isolated test database and obtain approval
before any schema setup or migration is run against it.

## 8. Validation Before Completion

The current project uses the following validation commands:

```bash
npx tsc --noEmit
npm run lint
npm run build
npx prisma validate
```

Run the commands relevant to the change.

The standard validation workflow is:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

For database-related changes, also validate the Prisma schema and migration state as appropriate.

Do not run migrations simply as part of routine test validation without approval.

## 9. Test Quality Expectations

Tests should:

- Have descriptive names.
- Follow Arrange → Act → Assert where practical.
- Cover expected behavior.
- Cover relevant failure cases.
- Avoid dependence on execution order.
- Avoid unnecessary mocking.
- Avoid testing private implementation details.
- Be maintainable as the application evolves.

Prefer a small number of meaningful tests over a large number of low-value tests.

Do not pursue arbitrary coverage percentages without considering the risk and importance of the code.

## 10. Definition of Done

A change is not considered technically complete until:

- Relevant automated tests have been added or updated.
- Relevant tests pass.
- TypeScript validation passes.
- Linting passes.
- Production build validation passes when appropriate.
- Database validation is performed when applicable.
- Documentation is updated when necessary.
- Known failures and limitations are reported.

The implementation report must identify the commands executed and their actual results.

## 11. Evolution of the Testing Strategy

The testing strategy should evolve with the product.

Continue prioritizing:

1. Authentication and authorization.
2. Database operations.
3. Input validation.
4. Student management.
5. Teacher workflows.

Introduce component and end-to-end testing only as meaningful user workflows
justify them. The real-session security scenarios listed above are a release
gate even though their implementation has been deferred.

The objective is to build confidence in the platform without creating an unnecessarily complex testing infrastructure.