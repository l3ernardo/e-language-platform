
import { spawnSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import dotenv from "dotenv";

const rootDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
);

process.chdir(rootDir);

function fail(message) {
  throw new Error(message);
}

function validateDatabaseUrl(value) {
  if (!value) {
    fail("CONTENT_TEST_DATABASE_URL is required.");
  }

  let url;

  try {
    url = new URL(value);
  } catch {
    fail("Invalid PostgreSQL test database URL.");
  }

  if (
    !["postgres:", "postgresql:"].includes(
      url.protocol,
    )
  ) {
    fail("PostgreSQL is required.");
  }

  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(
      url.hostname,
    )
  ) {
    fail("Only local test databases are permitted.");
  }

  if (
    url.pathname !==
    "/e_language_platform_test"
  ) {
    fail("Incorrect test database name.");
  }

  if (url.search || url.hash) {
    fail("Unexpected database URL parameters.");
  }

  return value;
}

const testFiles = [
  "tests/integration/content-persistence.test.ts",
  "tests/integration/content-asset-references.test.ts",
  "tests/integration/content-database-security.test.ts",
  "tests/integration/assignment-database-security.test.ts",
  "tests/integration/assignment-concurrency.test.ts",
  "tests/integration/assignment-progress.test.ts",
  "tests/integration/assignment-progress-concurrency.test.ts",
  "tests/integration/lesson-transcript-association.test.ts",
  "tests/integration/absence-review-persistence.test.ts",
  "tests/integration/interactive-html-storage.test.ts",
  "tests/integration/student-html-completion.test.ts",
];

let reportDirectory;

try {
  const envFile = resolve(
    rootDir,
    ".env.test.local",
  );

  const localConfig = existsSync(envFile)
    ? dotenv.parse(readFileSync(envFile))
    : {};

  const databaseUrl = validateDatabaseUrl(
    process.env.CONTENT_TEST_DATABASE_URL ??
      localConfig.CONTENT_TEST_DATABASE_URL,
  );

  const testEnvironment = {
    ...process.env,
    NODE_ENV: "test",
    RUN_CONTENT_DB_TESTS: "true",
    CONTENT_TEST_DATABASE_URL: databaseUrl,
    DATABASE_URL: databaseUrl,
  };

  for (const file of testFiles) {
    if (!existsSync(resolve(rootDir, file))) {
      fail(`Missing integration suite: ${file}`);
    }
  }

  const vitestPath = resolve(
    rootDir,
    "node_modules",
    "vitest",
    "vitest.mjs",
  );

  if (!existsSync(vitestPath)) {
    fail("Vitest is not installed.");
  }

  reportDirectory = mkdtempSync(
    join(tmpdir(), "tekombo-integration-"),
  );

  const reportPath = join(
    reportDirectory,
    "results.json",
  );

  console.log("PostgreSQL integration validation");
  console.log("Database isolation verified.");
  console.log(`Expected suites: ${testFiles.length}`);
  console.log("Parallel database execution disabled.");

  // Apply migrations only after the isolated local test URL has passed validation.
  const prismaPackagePath = resolve(rootDir, "node_modules", "prisma", "package.json");
  if (!existsSync(prismaPackagePath)) {
    fail("Prisma CLI is not installed.");
  }
  const prismaPackage = JSON.parse(readFileSync(prismaPackagePath, "utf8"));
  const prismaBin = typeof prismaPackage.bin === "string"
    ? prismaPackage.bin
    : prismaPackage.bin?.prisma;
  if (typeof prismaBin !== "string") {
    fail("Prisma CLI entrypoint is missing.");
  }
  const prismaPath = resolve(dirname(prismaPackagePath), prismaBin);
  console.log("Applying pending migrations to isolated test database...");
  const migration = spawnSync(
    process.execPath,
    [prismaPath, "migrate", "deploy"],
    { cwd: rootDir, env: testEnvironment, stdio: "inherit", shell: false },
  );
  if (migration.error || migration.status !== 0) {
    fail("Test database migration failed. Integration tests were not started.");
  }

  const result = spawnSync(
    process.execPath,
    [
      vitestPath,
      "run",
      ...testFiles,
      "--maxWorkers=1",
      "--reporter=default",
      "--reporter=json",
      `--outputFile.json=${reportPath}`,
    ],
    {
      cwd: rootDir,
      env: testEnvironment,
      stdio: "inherit",
      shell: false,
    },
  );

  if (result.error) {
    fail("Unable to start Vitest.");
  }

  if (result.status !== 0) {
    fail("PostgreSQL integration validation failed.");
  }

  if (!existsSync(reportPath)) {
    fail("Vitest JSON result report is missing.");
  }

  const report = JSON.parse(
    readFileSync(reportPath, "utf8"),
  );

  if (report.success !== true) {
    fail("Vitest reported an unsuccessful run.");
  }

  if (
    !Array.isArray(report.testResults) ||
    report.testResults.length !== testFiles.length
  ) {
    fail("Unexpected integration test suite count.");
  }

  const normalize = (value) =>
    value.replace(/\\/g, "/");

  for (const expectedFile of testFiles) {
    const expectedPath = normalize(
      resolve(rootDir, expectedFile),
    );

    const suite = report.testResults.find(
      (item) =>
        typeof item.name === "string" &&
        normalize(resolve(item.name)) === expectedPath,
    );

    if (!suite) {
      fail(`Missing result for: ${expectedFile}`);
    }

    if (
      !Array.isArray(suite.assertionResults) ||
      suite.assertionResults.length === 0
    ) {
      fail(`No tests executed in: ${expectedFile}`);
    }

    for (const assertion of suite.assertionResults) {
      if (assertion.status !== "passed") {
        fail(
          `Non-passing or skipped test in: ${expectedFile}`,
        );
      }
    }
  }

  const total = report.numTotalTests;
  const passed = report.numPassedTests;

  if (
    !Number.isInteger(total) ||
    total <= 0 ||
    passed !== total
  ) {
    fail("Not all integration tests were executed and passed.");
  }

  console.log("");
  console.log("PostgreSQL integration validation PASSED");
  console.log(`Suites: ${testFiles.length}`);
  console.log(`Tests passed: ${passed}/${total}`);
  console.log("Skipped tests: 0");
} catch (error) {
  console.error(
    `[Integration tests] ${
      error instanceof Error
        ? error.message
        : "Unexpected validation failure."
    }`,
  );

  process.exitCode = 1;
} finally {
  if (reportDirectory) {
    rmSync(reportDirectory, {
      recursive: true,
      force: true,
    });
  }
}
