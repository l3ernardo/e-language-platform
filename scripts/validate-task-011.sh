
#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
cd "$ROOT_DIR"

run() {
  printf '\n========================================\n'
  printf 'Running: %s\n' "$*"
  printf '========================================\n'

  "$@"

  printf 'PASSED: %s\n' "$*"
}

echo "Task 011 - Final Validation"
echo "Repository: $ROOT_DIR"

git branch --show-current
git log -1 --oneline
git status --short

# Keep database integration tests opt-in.
unset RUN_CONTENT_DB_TESTS

# Validate the local test configuration.

if [[ ! -f ".env.test.local" ]]; then
  echo "ERROR: .env.test.local is missing."
  exit 1
fi

if ! git check-ignore -q .env.test.local; then
  echo "ERROR: .env.test.local must be ignored."
  exit 1
fi

# Validate the isolated database connection.
# Never print credentials.

CONTENT_TEST_DATABASE_URL="$(
  node <<'NODE'
const dotenv = require("dotenv");
const fs = require("node:fs");

const config = dotenv.parse(
  fs.readFileSync(".env.test.local")
);

const value = config.CONTENT_TEST_DATABASE_URL;

if (!value) {
  console.error(
    "Missing CONTENT_TEST_DATABASE_URL."
  );
  process.exit(1);
}

let url;

try {
  url = new URL(value);
} catch {
  console.error("Invalid test database URL.");
  process.exit(1);
}

const allowedHosts = [
  "localhost",
  "127.0.0.1",
  "[::1]",
];

const allowedProtocols = [
  "postgres:",
  "postgresql:",
];

if (
  !allowedProtocols.includes(url.protocol) ||
  !allowedHosts.includes(url.hostname) ||
  url.pathname !== "/e_language_platform_test" ||
  url.search ||
  url.hash
) {
  console.error(
    "Unsafe test database configuration."
  );

  process.exit(1);
}

process.stdout.write(value);
NODE
)"

export CONTENT_TEST_DATABASE_URL

echo "Isolated database configuration verified."

INTEGRATION_TESTS=(
  "tests/integration/assignment-database-security.test.ts"
  "tests/integration/assignment-concurrency.test.ts"
  "tests/integration/assignment-progress.test.ts"
  "tests/integration/assignment-progress-concurrency.test.ts"
  "tests/integration/content-persistence.test.ts"
  "tests/integration/content-asset-references.test.ts"
  "tests/integration/content-database-security.test.ts"
)

for file in "${INTEGRATION_TESTS[@]}"; do
  if [[ ! -f "$file" ]]; then
    echo "ERROR: Missing test suite: $file"
    exit 1
  fi
done

# Phase 1 - Database schema validation.
# Migration status is read-only.
# Never apply or reset migrations here.

run env \
  DATABASE_URL="$CONTENT_TEST_DATABASE_URL" \
  npx prisma migrate status

run npx prisma validate
run npx prisma generate

# Phase 2 - Static analysis.

run npx tsc --noEmit
run npm run lint

# Phase 3 - Assignment authorization regression.

run npx vitest run \
  tests/unit/assignment-service.test.ts

# Phase 4 - Complete default regression.

run npm test

# Phase 5 - Isolated PostgreSQL regression.

printf '\n========================================\n'
echo "Running isolated PostgreSQL regression"
printf '========================================\n'

NODE_ENV=test \
RUN_CONTENT_DB_TESTS=true \
DATABASE_URL="$CONTENT_TEST_DATABASE_URL" \
npx vitest run \
  "${INTEGRATION_TESTS[@]}" \
  --maxWorkers=1

echo "PASSED: PostgreSQL regression"

# Phase 6 - Production build.

run npm run build
run npx tsc --noEmit

# Phase 7 - Git integrity.

run git diff --check
run git diff --cached --check

printf '\n========================================\n'
echo "TASK 011 AUTOMATED VALIDATION PASSED"
printf '========================================\n'

echo
echo "Manual browser acceptance remains required."
echo "Record actual results in:"
echo "docs/engineering/task-011-acceptance.md"
echo

git status --short
