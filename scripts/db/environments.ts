import {
  copyFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
  constants,
} from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";

export const databaseEnvironmentDefinitions = {
  local: {
    label: "LOCAL",
    file: ".env",
    variable: "DATABASE_URL",
    hostDefault: "localhost",
    portDefault: "5432",
    databaseDefault: "e_language_platform",
    usernameDefault: "postgres",
  },
  remote: {
    label: "REMOTE",
    file: ".env",
    variable: "DATABASE_URL",
    hostDefault: "",
    portDefault: "5432",
    databaseDefault: "e_language_platform",
    usernameDefault: "postgres",
  },
  test: {
    label: "TEST",
    file: ".env.test.local",
    variable: "CONTENT_TEST_DATABASE_URL",
    hostDefault: "localhost",
    portDefault: "5432",
    databaseDefault: "e_language_platform_test",
    usernameDefault: "postgres",
  },
} as const;

export type DatabaseEnvironment =
  keyof typeof databaseEnvironmentDefinitions;

export const sslModes = [
  "disable",
  "prefer",
  "require",
  "verify-ca",
  "verify-full",
] as const;

export type SslMode = (typeof sslModes)[number];

export type DatabaseConnectionInput = {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
};

export type SaveConfigurationResult = {
  changed: boolean;
  filePath: string;
  variable: string;
  backupPath?: string;
};

export function isSslMode(value: string): value is SslMode {
  return sslModes.some((mode) => mode === value);
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");

  return ["localhost", "127.0.0.1", "::1"].includes(normalized);
}

export function validateDatabaseTarget(
  environment: DatabaseEnvironment,
  host: string,
  database: string,
): void {
  if (environment === "local" && !isLoopbackHost(host)) {
    throw new Error("Local databases must use a loopback host.");
  }

  if (environment === "remote" && isLoopbackHost(host)) {
    throw new Error(
      "Remote databases must use a non-loopback host.",
    );
  }

  if (
    environment === "test" &&
    (!isLoopbackHost(host) ||
      database !== "e_language_platform_test")
  ) {
    throw new Error(
      "Test databases must use a loopback host and the dedicated e_language_platform_test database.",
    );
  }
}

export function buildPostgresConnectionString(
  input: DatabaseConnectionInput,
  sslMode?: SslMode,
): string {
  const host = input.host.trim();
  const username = input.username.trim();
  const database = input.database.trim();

  if (!host || /[\s/@?#\\]/.test(host)) {
    throw new Error("Enter a valid PostgreSQL host.");
  }

  if (!username || /[\u0000-\u001f\u007f]/.test(username)) {
    throw new Error("Enter a valid PostgreSQL username.");
  }

  if (!database || /[\u0000-\u001f\u007f]/.test(database)) {
    throw new Error("Enter a valid PostgreSQL database name.");
  }

  if (
    !Number.isInteger(input.port) ||
    input.port < 1 ||
    input.port > 65535
  ) {
    throw new Error("Port must be a whole number between 1 and 65535.");
  }

  if (/[\u0000-\u001f\u007f]/.test(input.password)) {
    throw new Error("Password cannot contain control characters.");
  }

  const unbracketedHost = host.replace(/^\[|\]$/g, "");
  const urlHost = unbracketedHost.includes(":")
    ? `[${unbracketedHost}]`
    : unbracketedHost;

  let connectionUrl: URL;
  try {
    connectionUrl = new URL(
      `postgresql://${encodeURIComponent(username)}:${encodeURIComponent(input.password)}@${urlHost}:${input.port}/${encodeURIComponent(database)}`,
    );
  } catch {
    throw new Error("Enter a valid PostgreSQL connection configuration.");
  }

  if (sslMode) {
    connectionUrl.searchParams.set("sslmode", sslMode);
  }

  return connectionUrl.toString();
}

export function classifyDatabaseUrl(
  connectionUrl: string | undefined,
): "LOCAL" | "REMOTE" | "UNKNOWN" | "NOT CONFIGURED" {
  if (!connectionUrl?.trim()) {
    return "NOT CONFIGURED";
  }

  try {
    const url = new URL(connectionUrl);
    if (
      url.protocol !== "postgres:" &&
      url.protocol !== "postgresql:"
    ) {
      return "UNKNOWN";
    }

    return isLoopbackHost(url.hostname) ? "LOCAL" : "REMOTE";
  } catch {
    return "UNKNOWN";
  }
}

export function readDatabaseUrl(
  environment: DatabaseEnvironment,
  rootDirectory = process.cwd(),
  processEnvironment: Readonly<Record<string, string | undefined>> =
    process.env,
): string | undefined {
  const definition = databaseEnvironmentDefinitions[environment];
  const processValue = processEnvironment[definition.variable];

  if (processValue !== undefined) {
    return processValue.trim() ? processValue : undefined;
  }

  const filePath = resolve(rootDirectory, definition.file);
  if (!existsSync(filePath)) {
    return undefined;
  }

  const values = dotenv.parse(readFileSync(filePath));
  return values[definition.variable];
}

export function saveDatabaseConfiguration(
  environment: DatabaseEnvironment,
  connectionUrl: string,
  rootDirectory = process.cwd(),
): SaveConfigurationResult {
  const definition = databaseEnvironmentDefinitions[environment];
  const filePath = resolve(rootDirectory, definition.file);

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(connectionUrl);
  } catch {
    throw new Error("Refusing to save an invalid PostgreSQL URL.");
  }

  if (
    parsedUrl.protocol !== "postgres:" &&
    parsedUrl.protocol !== "postgresql:"
  ) {
    throw new Error("Refusing to save a non-PostgreSQL URL.");
  }

  const originalContent = existsSync(filePath)
    ? readFileSync(filePath, "utf8")
    : "";
  const updatedContent = updateEnvironmentContent(
    originalContent,
    definition.variable,
    connectionUrl,
  );

  if (updatedContent === originalContent) {
    return {
      changed: false,
      filePath,
      variable: definition.variable,
    };
  }

  let backupPath: string | undefined;
  if (existsSync(filePath)) {
    backupPath = createBackupPath(filePath);
    copyFileSync(filePath, backupPath, constants.COPYFILE_EXCL);
  }

  writeFileSync(filePath, updatedContent, "utf8");

  return {
    changed: true,
    filePath,
    variable: definition.variable,
    ...(backupPath ? { backupPath } : {}),
  };
}

function updateEnvironmentContent(
  content: string,
  variable: string,
  value: string,
): string {
  if (dotenv.parse(content)[variable] === value) {
    return content;
  }

  const segments = content.split(/(\r\n|\n|\r)/);
  const assignmentPattern = new RegExp(
    `^([\\t ]*(?:export[\\t ]+)?${variable}[\\t ]*=[\\t ]*)(.*)$`,
  );
  let assignmentIndex = -1;
  let assignmentMatch: RegExpExecArray | null = null;

  for (let index = 0; index < segments.length; index += 2) {
    const match = assignmentPattern.exec(segments[index]);
    if (match) {
      assignmentIndex = index;
      assignmentMatch = match;
    }
  }

  const quotedValue = `"${value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')}"`;

  if (assignmentIndex >= 0 && assignmentMatch) {
    const existingValue = assignmentMatch[2];
    const commentIndex = findInlineComment(existingValue);
    let suffix: string;

    if (commentIndex >= 0) {
      const beforeComment = existingValue.slice(0, commentIndex);
      const spacing = beforeComment.match(/[ \t]*$/)?.[0] ?? "";
      suffix = `${spacing}${existingValue.slice(commentIndex)}`;
    } else {
      suffix = existingValue.match(/[ \t]*$/)?.[0] ?? "";
    }

    segments[assignmentIndex] =
      `${assignmentMatch[1]}${quotedValue}${suffix}`;

    return segments.join("");
  }

  const newline = content.match(/\r\n|\n|\r/)?.[0] ?? "\n";
  const endsWithNewline = /(?:\r\n|\n|\r)$/.test(content);
  const prefix =
    content && !endsWithNewline ? `${content}${newline}` : content;
  const ending = endsWithNewline ? newline : "";

  return `${prefix}${variable}=${quotedValue}${ending}`;
}

function findInlineComment(value: string): number {
  let quote: "'" | '"' | undefined;
  let escaped = false;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (quote && character === "\\" && quote === '"') {
      escaped = true;
      continue;
    }

    if (quote) {
      if (character === quote) {
        quote = undefined;
      }
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }

    if (
      character === "#" &&
      (index === 0 || /\s/.test(value[index - 1]))
    ) {
      return index;
    }
  }

  return -1;
}

function createBackupPath(filePath: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  let suffix = 0;
  let backupPath = `${filePath}.backup-${timestamp}`;

  while (existsSync(backupPath)) {
    suffix += 1;
    backupPath = `${filePath}.backup-${timestamp}-${suffix}`;
  }

  return backupPath;
}
