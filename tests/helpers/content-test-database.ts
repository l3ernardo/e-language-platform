
import { PrismaPg } from "@prisma/adapter-pg";

import {
  PrismaClient,
} from "@/app/generated/prisma/client";

export function validateTestDatabaseUrl(
  value: string | undefined,
): string {
  if (!value) {
    throw new Error(
      "CONTENT_TEST_DATABASE_URL is required.",
    );
  }

  const url = new URL(value);

  if (
    url.protocol !== "postgresql:" &&
    url.protocol !== "postgres:"
  ) {
    throw new Error(
      "A PostgreSQL test database is required.",
    );
  }

  if (
    !["localhost", "127.0.0.1", "[::1]"]
      .includes(url.hostname)
  ) {
    throw new Error(
      "Integration tests require a local database.",
    );
  }

  const databaseName =
    decodeURIComponent(
      url.pathname.slice(1),
    );

  if (databaseName !== "e_language_platform_test") {
    throw new Error(
      "Integration tests require the dedicated e_language_platform_test database.",
    );
  }

  if (url.search || url.hash) {
    throw new Error(
      "Unexpected test database URL parameters.",
    );
  }

  return value;
}

export function createContentTestDatabase() {
  if (process.env.NODE_ENV !== "test") {
    throw new Error(
      "Test database access is restricted to test environments.",
    );
  }

  const connectionString =
    validateTestDatabaseUrl(
      process.env.CONTENT_TEST_DATABASE_URL,
    );

  const adapter = new PrismaPg({
    connectionString,
  });

  return new PrismaClient({
    adapter,
  });
}
