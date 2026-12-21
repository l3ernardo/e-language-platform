import { Client } from "pg";

export type DatabaseConnectionDetails = {
  host: string;
  port: number;
  database: string;
};

export type DatabaseConnectionResult =
  | {
      success: true;
      details: DatabaseConnectionDetails;
    }
  | {
      success: false;
      details?: DatabaseConnectionDetails;
      reason: string;
    };

export async function checkDatabaseConnection(
  connectionString: string,
): Promise<DatabaseConnectionResult> {
  let connectionUrl: URL;
  try {
    connectionUrl = new URL(connectionString);
  } catch {
    return {
      success: false,
      reason: "Invalid PostgreSQL connection URL.",
    };
  }

  if (
    connectionUrl.protocol !== "postgres:" &&
    connectionUrl.protocol !== "postgresql:"
  ) {
    return {
      success: false,
      reason: "The selected URL is not a PostgreSQL connection.",
    };
  }

  let details: DatabaseConnectionDetails;
  try {
    details = {
      host: connectionUrl.hostname.replace(/^\[|\]$/g, ""),
      port: Number(connectionUrl.port || 5432),
      database: decodeURIComponent(connectionUrl.pathname.slice(1)),
    };
  } catch {
    return {
      success: false,
      reason: "The PostgreSQL connection URL contains invalid components.",
    };
  }

  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5000,
  });

  let connected = false;
  let failureReason: string | undefined;

  try {
    await client.connect();
    connected = true;
    await client.query("SELECT 1");
  } catch (error) {
    failureReason = safeConnectionFailure(error);
  }

  if (connected) {
    try {
      await client.end();
    } catch {
      failureReason ??=
        "The connection worked, but PostgreSQL did not close it cleanly.";
    }
  }

  return failureReason
    ? { success: false, details, reason: failureReason }
    : { success: true, details };
}

function safeConnectionFailure(error: unknown): string {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : undefined;

  switch (code) {
    case "28P01":
    case "28000":
      return "Authentication failed. Check the configured username and password.";
    case "3D000":
      return "The database does not exist.";
    case "ECONNREFUSED":
      return "Connection refused. Confirm PostgreSQL is running and accepting connections.";
    case "ENOTFOUND":
    case "EAI_AGAIN":
      return "The database host could not be resolved.";
    case "ETIMEDOUT":
    case "ESOCKETTIMEDOUT":
      return "The connection timed out.";
    default:
      return code
        ? `PostgreSQL connection failed (${code}).`
        : "An unexpected PostgreSQL connection error occurred.";
  }
}
