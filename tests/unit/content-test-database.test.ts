
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  validateTestDatabaseUrl,
} from "../helpers/content-test-database";

describe("Content Library test database safety", () => {
  it("accepts the dedicated local test database", () => {
    const url =
      "postgresql://test:test@localhost:5432/e_language_platform_test";

    expect(
      validateTestDatabaseUrl(url),
    ).toBe(url);
  });

  it("accepts the local IPv4 address", () => {
    const url =
      "postgresql://test:test@127.0.0.1:5432/e_language_platform_test";

    expect(
      validateTestDatabaseUrl(url),
    ).toBe(url);
  });

  it("rejects missing configuration", () => {
    expect(() =>
      validateTestDatabaseUrl(undefined),
    ).toThrow();
  });

  it.each([
    "postgresql://test:test@localhost:5432/e_language_platform",

    "postgresql://test:test@localhost:5432/postgres",

    "postgresql://test:test@localhost:5432/production",

    "postgresql://test:test@remote.example.invalid:5432/e_language_platform_test",

    "mysql://test:test@localhost/e_language_platform_test",

    "postgresql://test:test@localhost:5432/e_language_platform_test?schema=production",

    "postgresql://test:test@localhost:5432/e_language_platform_test_backup",
  ])(
    "rejects unsafe test database configuration: %s",
    (url) => {
      expect(() =>
        validateTestDatabaseUrl(url),
      ).toThrow();
    },
  );
});
