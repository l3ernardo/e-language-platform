
## Standardized Validation Infrastructure — December 2026

### Purpose

The Foundation Consolidation Sprint standardizes
local and continuous integration validation.

This section supersedes earlier statements
that dedicated PostgreSQL test infrastructure
is unavailable.

### Standard development commands

| Command | Purpose |
|---|---|
| `npm run typecheck` | TypeScript validation |
| `npm run lint` | ESLint validation |
| `npm test` | Default regression suite |
| `npm run test:integration` | PostgreSQL regression |
| `npm run db:validate` | Prisma schema validation |
| `npm run db:generate` | Prisma Client generation |
| `npm run build` | Production build |
| `npm run validate` | Complete automated validation |

### Vitest configuration

The Vitest configuration uses:

`vitest.config.mts`

The explicit ESM extension avoids changing
the module system of the entire application.

Existing aliases, test discovery and worker
configuration are preserved.

### Dedicated PostgreSQL database

Database-backed tests require a dedicated
PostgreSQL database named:

`e_language_platform_test`

Supported local hosts:

- localhost
- 127.0.0.1
- IPv6 loopback

Local configuration is supplied through an
ignored `.env.test.local` file.

The required variable is:

`CONTENT_TEST_DATABASE_URL`

Example configuration, using placeholders:

CONTENT_TEST_DATABASE_URL=postgresql://TEST_USER:TEST_PASSWORD@localhost:5432/e_language_platform_test

Never commit actual database credentials.

Integration tests must not fall back to
the application's development database.

### Database migrations

Inspect migration status before running
database-backed integration tests.

Local migration deployment requires explicit
confirmation that the target is the isolated
test database.

Routine validation must not reset or
automatically migrate a developer database.

GitHub Actions may deploy committed migrations
to its disposable PostgreSQL service.

### PostgreSQL regression runner

The integration runner is:

`scripts/run-integration-tests.mjs`

The runner:

- Validates the dedicated database configuration.
- Enables database tests explicitly.
- Executes the registered PostgreSQL suites.
- Limits execution to one worker.
- Checks structured Vitest test results.
- Rejects missing or skipped test suites.
- Rejects incomplete test execution.
- Propagates validation failures.
- Removes temporary test reports.
- Does not intentionally log credentials.

New database-backed test files must be
registered in the integration runner.

### Continuous integration

The GitHub Actions workflow is:

`.github/workflows/ci.yml`

It is configured for:

- Pull requests targeting main.
- Pushes to main.
- Manual workflow execution where available.

The workflow provisions a disposable
PostgreSQL service with CI-only credentials.

It validates Prisma, generates the client,
applies committed test migrations, executes
static analysis and automated regression,
and creates a production build.

The first successful hosted workflow run
must be recorded before issue #66 is closed.

Required GitHub status checks and branch
protection remain subject to owner approval.

### Test evidence

Task 011 candidate f1217a7 established
the following local automated baseline:

- Default regression: 1614 tests passed.
- PostgreSQL regression: 79 tests passed.
- Total: 1693 tests passed.
- Prisma validation and generation passed.
- TypeScript and ESLint passed.
- Production build passed.

The focused 17 authorization tests are
included in the default regression count.

These results predate the F1 infrastructure
changes and must not be represented as
final F1 validation evidence.

### Remaining security boundaries

Existing PostgreSQL tests do not establish
complete real-session authentication coverage.

The following remain separate work:

- Session expiration and rejection.
- Logout invalidation.
- Session replay protection.
- Cross-user cache isolation.
- Runtime role authorization.
- Public registration rejection.
- Authenticated Student data isolation.

Manual browser, accessibility and
responsive acceptance remain required.

### Related GitHub issues

- #9 — Dedicated integration test infrastructure.
- #17 — Vite/Vitest compatibility.
- #66 — PostgreSQL continuous integration.
