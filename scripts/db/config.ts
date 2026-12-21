import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { checkDatabaseConnection } from "./connection";
import {
  buildPostgresConnectionString,
  classifyDatabaseUrl,
  databaseEnvironmentDefinitions,
  isSslMode,
  readDatabaseUrl,
  saveDatabaseConfiguration,
  sslModes,
  validateDatabaseTarget,
  type DatabaseEnvironment,
  type SslMode,
} from "./environments";

let suppressReadlineOutput = false;
const readlineOutput = new Writable({
  write(chunk, encoding, callback) {
    if (suppressReadlineOutput) {
      callback();
      return;
    }

    process.stdout.write(chunk, encoding, callback);
  },
});

const readline = createInterface({
  input: process.stdin,
  output: readlineOutput,
  terminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
});

const queuedLines: string[] = [];
let pendingLine:
  | ((line: string | undefined) => void)
  | undefined;
let inputClosed = false;

readline.on("line", (line) => {
  if (pendingLine) {
    const resolveLine = pendingLine;
    pendingLine = undefined;
    resolveLine(line);
    return;
  }

  queuedLines.push(line);
});

readline.on("close", () => {
  inputClosed = true;
  if (pendingLine) {
    const resolveLine = pendingLine;
    pendingLine = undefined;
    resolveLine(undefined);
  }
});

type ActiveDatabase = {
  url: string;
  environment: string;
};

let activeDatabase = initialDatabase();

function initialDatabase(): ActiveDatabase | undefined {
  const url = readDatabaseUrl("local");
  if (!url) {
    return undefined;
  }

  return {
    url,
    environment: classifyDatabaseUrl(url),
  };
}

function nextLine(): Promise<string | undefined> {
  if (queuedLines.length > 0) {
    return Promise.resolve(queuedLines.shift());
  }

  if (inputClosed) {
    return Promise.resolve(undefined);
  }

  return new Promise((resolveLine) => {
    pendingLine = resolveLine;
  });
}

async function ask(
  question: string,
): Promise<string | undefined> {
  readlineOutput.write(question);
  return nextLine();
}

async function askWithDefault(
  question: string,
  defaultValue: string,
): Promise<string> {
  const suffix = defaultValue ? ` (default: ${defaultValue})` : "";
  const answer = await ask(`${question}${suffix}: `);
  return answer?.trim() || defaultValue;
}

async function askHidden(question: string): Promise<string> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      "Password input requires an interactive terminal.",
    );
  }

  readlineOutput.write(question);
  suppressReadlineOutput = true;

  try {
    const password = await nextLine();
    if (password === undefined) {
      throw new Error("Password input ended before a value was entered.");
    }
    return password;
  } finally {
    suppressReadlineOutput = false;
    process.stdout.write("\n");
  }
}

function printMenu(): void {
  console.log("========================================");
  console.log("          2WE DATABASE MANAGER");
  console.log("========================================");
  console.log("");
  console.log(
    `Current environment: ${activeDatabase?.environment ?? "NOT CONFIGURED"}`,
  );
  console.log("");
  console.log("1. Configure local database");
  console.log("2. Configure remote database");
  console.log("3. Configure test database");
  console.log("4. Check database connection");
  console.log("5. Check migration status");
  console.log("6. Exit");
  console.log("");
}

async function configureDatabase(
  environment: DatabaseEnvironment,
): Promise<ActiveDatabase | undefined> {
  const definition = databaseEnvironmentDefinitions[environment];
  const host = await askWithDefault(
    "Host",
    definition.hostDefault,
  );
  const portInput = await askWithDefault(
    "Port",
    definition.portDefault,
  );
  const port = Number(portInput);
  const database = await askWithDefault(
    "Database name",
    definition.databaseDefault,
  );
  const username = await askWithDefault(
    "Username",
    definition.usernameDefault,
  );

  validateDatabaseTarget(environment, host, database);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Port must be a whole number between 1 and 65535.");
  }

  let sslMode: SslMode | undefined;
  if (environment === "remote") {
    const input = (
      await askWithDefault(
        `SSL mode (${sslModes.join(", ")})`,
        "require",
      )
    ).toLowerCase();

    if (!isSslMode(input)) {
      throw new Error(
        `Choose one of these SSL modes: ${sslModes.join(", ")}.`,
      );
    }
    sslMode = input;
  }

  const password = await askHidden("Password (hidden input): ");
  const connectionString = buildPostgresConnectionString(
    {
      host,
      port,
      database,
      username,
      password,
    },
    sslMode,
  );

  const confirmation = (
    (await ask(
      `Save ${definition.variable} in ${definition.file}? (y/N): `,
    )) ?? ""
  )
    .trim()
    .toLowerCase();

  if (confirmation !== "y" && confirmation !== "yes") {
    console.log("Configuration cancelled; no file was modified.");
    return undefined;
  }

  const result = saveDatabaseConfiguration(
    environment,
    connectionString,
  );

  if (!result.changed) {
    console.log("Configuration is already current.");
  } else {
    console.log(
      `Updated ${result.variable} in ${definition.file}.`,
    );
    if (result.backupPath) {
      console.log(
        `Backup created: ${result.backupPath}`,
      );
    }
  }

  return {
    url: connectionString,
    environment: definition.label,
  };
}

async function checkConnection(): Promise<void> {
  if (!activeDatabase) {
    console.log(
      "No database is selected. Configure a database first.",
    );
    return;
  }

  const result = await checkDatabaseConnection(activeDatabase.url);
  console.log(
    `Database connection: ${result.success ? "SUCCESS" : "FAILED"}`,
  );

  if (result.details) {
    console.log(`Host: ${result.details.host}`);
    console.log(`Port: ${result.details.port}`);
    console.log(`Database: ${result.details.database}`);
  }

  console.log(`Environment: ${activeDatabase.environment}`);

  if (!result.success) {
    console.log(`Reason: ${result.reason}`);
  }
}

function checkMigrationStatus(): void {
  if (!activeDatabase) {
    console.log(
      "No database is selected. Configure a database first.",
    );
    return;
  }

  const prismaCli = getPrismaCliPath();
  const result = spawnSync(
    process.execPath,
    [prismaCli, "migrate", "status"],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: activeDatabase.url,
      },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000,
      maxBuffer: 1024 * 1024,
      shell: false,
    },
  );

  const output = sanitizePrismaOutput(
    `${result.stdout ?? ""}${result.stderr ?? ""}`,
    activeDatabase.url,
  ).trim();
  const pending =
    /not yet been applied|pending migration|have not been applied/i.test(
      result.stdout + result.stderr,
    );
  const connectionFailure =
    /\bP100[0-9]\b|ECONNREFUSED|ETIMEDOUT|can't reach database server|connection refused/i.test(
      result.stdout + result.stderr,
    );

  if (pending) {
    console.log(
      "Migration status: PENDING MIGRATIONS DETECTED (none were applied).",
    );
  } else if (connectionFailure) {
    console.log("Migration status: CONNECTION ERROR.");
  } else if (result.status === 0) {
    console.log("Migration status: CHECK COMPLETE.");
  } else {
    console.log("Migration status: FAILED.");
  }

  if (result.error) {
    console.log("Could not complete the Prisma migration status check.");
  }

  if (output) {
    console.log(output);
  }
}

function getPrismaCliPath(): string {
  const packagePath = resolve(
    process.cwd(),
    "node_modules",
    "prisma",
    "package.json",
  );
  if (!existsSync(packagePath)) {
    throw new Error("Prisma CLI is not installed in this project.");
  }

  const prismaPackage = JSON.parse(
    readFileSync(packagePath, "utf8"),
  ) as {
    bin?: string | Record<string, string>;
  };
  const binary =
    typeof prismaPackage.bin === "string"
      ? prismaPackage.bin
      : prismaPackage.bin?.prisma;

  if (!binary) {
    throw new Error("Prisma CLI entrypoint is not configured.");
  }

  const cliPath = resolve(dirname(packagePath), binary);
  if (!existsSync(cliPath)) {
    throw new Error("Prisma CLI entrypoint could not be found.");
  }

  return cliPath;
}

function sanitizePrismaOutput(
  output: string,
  connectionString: string,
): string {
  let safeOutput = output.replace(
    /postgres(?:ql)?:\/\/[^\s"'<>]+/gi,
    "[connection string redacted]",
  );

  try {
    const url = new URL(connectionString);
    const secrets = [
      url.username,
      url.password,
      decodeURIComponent(url.username),
      decodeURIComponent(url.password),
    ].filter(Boolean);

    for (const secret of new Set(secrets)) {
      safeOutput = safeOutput.split(secret).join("[redacted]");
    }
  } catch {
    return "[Prisma output omitted because the selected URL is invalid.]";
  }

  return safeOutput;
}

async function main(): Promise<void> {
  while (true) {
    printMenu();
    const answer = await ask("Select an option: ");
    if (answer === undefined) {
      console.log("Input closed. Exiting.");
      return;
    }
    const option = answer.trim();

    if (option === "6") {
      console.log("Goodbye.");
      return;
    }

    if (option === "1" || option === "2" || option === "3") {
      const environment: DatabaseEnvironment =
        option === "1"
          ? "local"
          : option === "2"
            ? "remote"
            : "test";

      try {
        const selected = await configureDatabase(environment);
        if (selected) {
          activeDatabase = selected;
        }
      } catch (error) {
        console.error(
          error instanceof Error
            ? error.message
            : "Database configuration failed.",
        );
      }

      continue;
    }

    if (option === "4") {
      await checkConnection();
      continue;
    }

    if (option === "5") {
      checkMigrationStatus();
      continue;
    }

    console.log("Select a menu option from 1 to 6.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error
        ? error.message
        : "Database configuration CLI failed.",
    );
    process.exitCode = 1;
  })
  .finally(() => {
    readline.close();
  });
