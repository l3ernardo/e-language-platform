
# Task 010 — Content Library Foundation

Date: 2026-12-07

Branch: feature/task-010-content-library-foundation

Status: Implementation candidate — acceptance pending

## Objective

Provide an authorized teacher workspace for creating,
organizing, versioning and reusing pedagogical content.

The Content Library is independent of any particular
language, proficiency framework or commercial content pack.

## Implemented scope

- Learning Capsule catalog.
- Content Pack catalog and management.
- Capsule creation and draft editing.
- Native text resources.
- External video and activity resources.
- External presentation resources.
- Pedagogical metadata.
- Multiple Content Pack memberships.
- Resource ordering.
- Draft persistence.
- Capsule publication.
- Historical version navigation.
- Capsule archival.
- Teacher ownership boundaries.
- Optimistic revision checks.
- Serialized teacher mutations.
- Private development asset storage.
- Asset upload and retrieval.
- Managed resource selection.
- Retained asset reference protection.
- Database integrity constraints.
- Loading, error and not-found boundaries.
- Unit and PostgreSQL integration test suites.

## Architecture

### Content identity

LearningCapsule represents stable content identity.

CapsuleVersion represents the versioned pedagogical
payload and its publication lifecycle.

LearningResource belongs to a specific CapsuleVersion.

ContentPackMembership associates a stable capsule with
one or more Content Packs.

ManagedAsset represents independently stored binary content.

### Publication

Only drafts may be edited through application services.

Publication retains historical versions.

New drafts are created from the latest published version.

Only one active draft is allowed per capsule.

Archiving prevents future content mutations and new
assignments without removing retained published versions.

### Ownership

The pilot supports teacher-owned content.

Ownership, authorship and resource references are distinct.

Cross-owner Content Pack and asset references are prohibited.

School ownership and shared teacher libraries are deferred.

### Metadata

Pedagogical metadata is stored as validated JSONB.

Proficiency frameworks are configurable references.

CEFR is supported without becoming a platform constraint.

Learning Cycle stages are Explore, Connect, Reflect
and Practise.

### Storage

Storage providers implement a common private object
storage interface.

Local filesystem storage is available for development.

An Amazon S3 adapter exists but production integration
has not been accepted.

Managed file access is disabled outside explicitly
enabled local development.

Signature inspection is not malware scanning.

Development READY assets must not be treated as
production-cleared assets.

### Concurrency

Teacher-level mutation serialization uses PostgreSQL
transactions.

Capsule revisions provide optimistic concurrency protection.

Asset deletion uses a staged lifecycle:

READY or FAILED -> DELETING -> DELETED

An asset with retained references cannot enter deletion.

## Validation

### Standard checks

Run:

    npx prisma validate
    npx prisma generate
    npx tsc --noEmit
    npm run lint
    npm test
    npm run build
    git diff --check

### PostgreSQL integration tests

Use the dedicated local database:

    e_language_platform_test

Configure CONTENT_TEST_DATABASE_URL in .env.test.local.

Never use development or production databases for tests.

Apply committed migrations to the isolated test database
before running the integration suites.

Execute:

    RUN_CONTENT_DB_TESTS=true npx vitest run \
      tests/integration/content-persistence.test.ts \
      tests/integration/content-asset-references.test.ts \
      tests/integration/content-database-security.test.ts \
      --maxWorkers=1

The ordinary npm test command does not execute the opt-in
database test suites unless explicitly enabled.

## Outstanding release requirements

- Production malware scanning.
- Deeper container inspection for restricted formats.
- Live AWS S3 integration acceptance.
- Interrupted upload recovery and reconciliation.
- Upload concurrency and request timeout controls.
- Real authentication and HTTP authorization testing.
- Production-safe file delivery.
- Database-level historical deletion protection and
  compatible fixture cleanup strategy.
- Server-side catalog pagination.
- Complete browser navigation protection for unsaved changes.
- Responsive and accessibility acceptance.
- CI/CD integration of PostgreSQL test suites.

Existing tracking:

- GitHub #9: Dedicated integration test infrastructure.
- GitHub #66: PostgreSQL integration tests in CI/CD.

Remaining release requirements must be tracked and
reviewed before external production deployment.

## Task 011 handoff

Student delivery must use authorized assignments
that reference an exact published CapsuleVersion.

Student access must not expose the teacher's complete
Content Library.

New assignments must not target archived capsules.

Historical assignments must preserve the originally
assigned version.

Managed assets must not be delivered to students until
production file security requirements are satisfied.

The Learning GPS, AI Assistant and automated evaluation
are outside Task 010 scope.

## Acceptance evidence

Record the final commit SHA, test results, migration
status, build outcome and manual acceptance results
before closing Task 010.

No unverified checks should be marked as passed.
