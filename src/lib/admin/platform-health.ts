import { requireRole } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";
import {
  readStorageConfig,
  StorageConfigurationError,
} from "@/lib/storage/storage-config";

export type PlatformHealthState =
  | "healthy"
  | "degraded"
  | "unavailable"
  | "unknown"
  | "configured"
  | "not_configured";

export interface PlatformHealthIndicator {
  id: "application" | "database" | "storage" | "ai";
  title: string;
  state: PlatformHealthState;
  summary: string;
  checkedAt: string;
  latencyMs?: number;
}

export interface PlatformHealthSnapshot {
  checkedAt: string;
  indicators: PlatformHealthIndicator[];
}

async function checkDatabase(
  checkedAt: string,
): Promise<PlatformHealthIndicator> {
  const startedAt = Date.now();

  try {
    await prisma.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`SET LOCAL statement_timeout = '3000ms'`;
        await transaction.$queryRaw`SELECT 1`;
      },
      {
        maxWait: 3_000,
        timeout: 5_000,
      },
    );

    return {
      id: "database",
      title: "Database",
      state: "healthy",
      summary: "PostgreSQL connectivity check succeeded.",
      checkedAt,
      latencyMs: Date.now() - startedAt,
    };
  } catch {
    return {
      id: "database",
      title: "Database",
      state: "unavailable",
      summary:
        "The database connectivity check did not complete successfully. Diagnostic details are not exposed here.",
      checkedAt,
      latencyMs: Date.now() - startedAt,
    };
  }
}

function checkStorage(
  checkedAt: string,
): PlatformHealthIndicator {
  const provider = process.env.CONTENT_STORAGE_PROVIDER?.trim();

  if (!provider) {
    return {
      id: "storage",
      title: "File storage",
      state: "not_configured",
      summary: "No file-storage provider is configured.",
      checkedAt,
    };
  }

  try {
    const config = readStorageConfig();

    return {
      id: "storage",
      title: "File storage",
      state: "configured",
      summary:
        config.provider === "s3"
          ? "S3 storage configuration is valid. Provider connectivity is not checked."
          : "Local storage configuration is valid. Storage availability is not checked.",
      checkedAt,
    };
  } catch (error) {
    const configurationError =
      error instanceof StorageConfigurationError;
    const summary = configurationError
      ? "File-storage configuration is incomplete or invalid."
      : "File-storage configuration could not be evaluated.";

    return {
      id: "storage",
      title: "File storage",
      state: configurationError ? "degraded" : "unknown",
      summary,
      checkedAt,
    };
  }
}

function checkAIProvider(
  checkedAt: string,
): PlatformHealthIndicator {
  // Transcript analysis currently constructs OllamaProvider directly.
  // Its default URL/model are provider implementation details and are
  // deliberately not returned to the Admin UI.
  return {
    id: "ai",
    title: "AI provider",
    state: "configured",
    summary:
      "The Ollama provider adapter is wired into transcript analysis. Provider reachability is not checked.",
    checkedAt,
  };
}

export async function getPlatformHealth(): Promise<PlatformHealthSnapshot> {
  await requireRole("ADMIN");

  const checkedAt = new Date().toISOString();

  const database = await checkDatabase(checkedAt);

  return {
    checkedAt,
    indicators: [
      {
        id: "application",
        title: "Application",
        state: "healthy",
        summary:
          "The System Admin Overview request is being served by the application.",
        checkedAt,
      },
      database,
      checkStorage(checkedAt),
      checkAIProvider(checkedAt),
    ],
  };
}
