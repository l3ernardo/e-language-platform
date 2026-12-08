import fs from "node:fs";
import dotenv from "dotenv";
import pg from "pg";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

async function main() {
  const config = dotenv.parse(
    fs.readFileSync(".env.test.local"),
  );

  const databaseUrl =
    process.env.CONTENT_TEST_DATABASE_URL ??
    config.CONTENT_TEST_DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "CONTENT_TEST_DATABASE_URL is required.",
    );
  }

  const url = new URL(databaseUrl);

  if (
    !["postgres:", "postgresql:"].includes(
      url.protocol,
    ) ||
    ![
      "localhost",
      "127.0.0.1",
      "[::1]",
    ].includes(url.hostname) ||
    url.pathname !== "/e_language_platform_test" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "Unsafe test database configuration.",
    );
  }

  console.log("Test database destination verified.");
  console.log("Database: e_language_platform_test");

  const prismaCli = resolve(
    "node_modules/prisma/build/index.js",
  );

  if (!fs.existsSync(prismaCli)) {
    throw new Error("Prisma CLI not found.");
  }

  const environment = {
    ...process.env,
    DATABASE_URL: databaseUrl,
  };

  function runPrisma(args) {
    const result = spawnSync(
      process.execPath,
      [prismaCli, ...args],
      {
        env: environment,
        stdio: "inherit",
        shell: false,
      },
    );

    if (result.error || result.status !== 0) {
      throw new Error(
        `Prisma ${args.join(" ")} failed.`,
      );
    }
  }

  console.log("\nApplying pending migrations...");

  runPrisma(["migrate", "deploy"]);

  console.log("\nChecking migration status...");

  runPrisma(["migrate", "status"]);

  const client = new pg.Client({
    connectionString: databaseUrl,
  });

  await client.connect();

  try {
    const database = await client.query(
      "SELECT current_database() AS database",
    );

    console.table(database.rows);

    const columns = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'Student'
      ORDER BY ordinal_position
    `);

    console.table(columns.rows);

    const expectedColumns = [
      "preferredName",
      "dateOfBirth",
      "timeZone",
      "guardianName",
      "guardianEmail",
      "guardianPhone",
      "learningLanguage",
      "proficiencyLevel",
      "learningGoals",
      "statusReason",
      "statusChangedAt",
      "expectedReturnDate",
    ];

    const actualColumns = new Set(
      columns.rows.map((row) => row.column_name),
    );

    const missingColumns = expectedColumns.filter(
      (column) => !actualColumns.has(column),
    );

    if (missingColumns.length > 0) {
      throw new Error(
        `Missing columns: ${missingColumns.join(", ")}`,
      );
    }

    console.log(
      "\nAll 12 student profile columns verified.",
    );

    const tables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN (
          'StudentStatusHistory',
          'StudentTeacherNote'
        )
    `);

    console.table(tables.rows);

    if (tables.rows.length !== 2) {
      throw new Error(
        "Student profile tables are missing.",
      );
    }

    console.log(
      "\nTEST DATABASE MIGRATION PASSED.",
    );
  } finally {
    await client.end();
  }
}

main().catch(() => {
  console.error(
    "Test database migration or verification failed.",
  );

  process.exitCode = 1;
});