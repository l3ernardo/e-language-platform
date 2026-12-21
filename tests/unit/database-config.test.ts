import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import dotenv from "dotenv";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  buildPostgresConnectionString,
  readDatabaseUrl,
  saveDatabaseConfiguration,
  validateDatabaseTarget,
} from "../../scripts/db/environments";

describe("database configuration", () => {
  let rootDirectory: string;

  beforeEach(() => {
    rootDirectory = mkdtempSync(join(tmpdir(), "e-language-db-config-"));
  });

  afterEach(() => {
    rmSync(rootDirectory, { recursive: true, force: true });
  });

  it("URL-encodes credentials and supports remote SSL modes", () => {
    const connectionString = buildPostgresConnectionString(
      {
        host: "db.example.test",
        port: 5432,
        database: "e_language_platform",
        username: "app@user",
        password: "p:a ss/word#%",
      },
      "verify-full",
    );
    const url = new URL(connectionString);

    expect(decodeURIComponent(url.username)).toBe("app@user");
    expect(decodeURIComponent(url.password)).toBe("p:a ss/word#%");
    expect(url.searchParams.get("sslmode")).toBe("verify-full");
  });

  it("updates local and remote DATABASE_URL while preserving unrelated content and backups", () => {
    const envPath = join(rootDirectory, ".env");
    const originalContent =
      "# keep this comment\r\n" +
      'DATABASE_URL="postgresql://old:secret@localhost:5432/old_db" # keep inline comment\r\n' +
      "BETTER_AUTH_SECRET=keep-this-value\r\n";
    writeFileSync(envPath, originalContent, "utf8");

    const localUrl = buildPostgresConnectionString({
      host: "localhost",
      port: 5432,
      database: "e_language_platform",
      username: "postgres",
      password: "local-pass",
    });
    const localSave = saveDatabaseConfiguration(
      "local",
      localUrl,
      rootDirectory,
    );

    expect(localSave.changed).toBe(true);
    expect(localSave.backupPath).toBeDefined();
    expect(readFileSync(localSave.backupPath!, "utf8")).toBe(
      originalContent,
    );

    let currentContent = readFileSync(envPath, "utf8");
    expect(currentContent).toContain("# keep this comment\r\n");
    expect(currentContent).toContain(
      `DATABASE_URL="${localUrl}" # keep inline comment\r\n`,
    );
    expect(currentContent).toContain(
      "BETTER_AUTH_SECRET=keep-this-value\r\n",
    );

    const remoteUrl = buildPostgresConnectionString(
      {
        host: "db.example.test",
        port: 5432,
        database: "e_language_platform",
        username: "remote-user",
        password: "remote-pass",
      },
      "require",
    );
    const remoteSave = saveDatabaseConfiguration(
      "remote",
      remoteUrl,
      rootDirectory,
    );

    expect(remoteSave.changed).toBe(true);
    expect(remoteSave.backupPath).toBeDefined();
    expect(readFileSync(remoteSave.backupPath!, "utf8")).toBe(
      currentContent,
    );
    currentContent = readFileSync(envPath, "utf8");
    expect(currentContent).toContain(`DATABASE_URL="${remoteUrl}"`);
    expect(currentContent).toContain(
      "BETTER_AUTH_SECRET=keep-this-value\r\n",
    );
    expect(readdirSync(rootDirectory).filter((name) =>
      name.startsWith(".env.backup-"),
    )).toHaveLength(2);
  });

  it("updates only the test URL in .env.test.local and keeps it isolated from development", () => {
    const developmentPath = join(rootDirectory, ".env");
    const testPath = join(rootDirectory, ".env.test.local");
    const developmentContent =
      "DATABASE_URL=postgresql://dev:secret@localhost:5432/e_language_platform\n" +
      "BETTER_AUTH_URL=http://localhost:3000\n";
    const testContent =
      "# dedicated test database\n" +
      "CONTENT_TEST_DATABASE_URL=postgresql://old:secret@localhost:5432/e_language_platform_test\n";
    writeFileSync(developmentPath, developmentContent, "utf8");
    writeFileSync(testPath, testContent, "utf8");

    const testUrl = buildPostgresConnectionString({
      host: "localhost",
      port: 5433,
      database: "e_language_platform_test",
      username: "test-user",
      password: "test-pass",
    });
    const result = saveDatabaseConfiguration(
      "test",
      testUrl,
      rootDirectory,
    );

    expect(result.variable).toBe("CONTENT_TEST_DATABASE_URL");
    expect(result.filePath).toBe(testPath);
    expect(result.backupPath).toBeDefined();
    expect(readFileSync(result.backupPath!, "utf8")).toBe(testContent);
    expect(readFileSync(developmentPath, "utf8")).toBe(
      developmentContent,
    );
    expect(
      dotenv.parse(readFileSync(testPath, "utf8"))
        .CONTENT_TEST_DATABASE_URL,
    ).toBe(testUrl);
    expect(existsSync(join(rootDirectory, "DATABASE_URL"))).toBe(false);
  });

  it("uses the established environment variable names and honors process overrides", () => {
    const developmentUrl =
      "postgresql://dev:secret@localhost:5432/e_language_platform";
    const testUrl =
      "postgresql://test:secret@localhost:5432/e_language_platform_test";
    writeFileSync(
      join(rootDirectory, ".env"),
      `DATABASE_URL=${developmentUrl}\n`,
      "utf8",
    );
    writeFileSync(
      join(rootDirectory, ".env.test.local"),
      `CONTENT_TEST_DATABASE_URL=${testUrl}\n`,
      "utf8",
    );

    expect(
      readDatabaseUrl("local", rootDirectory, {}),
    ).toBe(developmentUrl);
    expect(
      readDatabaseUrl("test", rootDirectory, {}),
    ).toBe(testUrl);
    expect(
      readDatabaseUrl("local", rootDirectory, {
        DATABASE_URL: "postgresql://shell:secret@localhost/db",
      }),
    ).toBe("postgresql://shell:secret@localhost/db");
  });

  it("requires the isolated local test database", () => {
    expect(() =>
      validateDatabaseTarget(
        "test",
        "db.example.test",
        "e_language_platform_test",
      ),
    ).toThrow(/loopback host/);
    expect(() =>
      validateDatabaseTarget(
        "test",
        "localhost",
        "e_language_platform",
      ),
    ).toThrow(/dedicated e_language_platform_test database/);
  });
});
