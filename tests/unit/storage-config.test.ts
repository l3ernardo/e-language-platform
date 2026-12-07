
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  readStorageConfig,
  StorageConfigurationError,
} from "@/lib/storage/storage-config";

const validLocalEnvironment = {
  NODE_ENV: "development",

  CONTENT_STORAGE_PROVIDER: "local",

  CONTENT_STORAGE_LOCAL_ROOT:
    ".local-storage",
};

const validS3Environment = {
  NODE_ENV: "production",

  CONTENT_STORAGE_PROVIDER: "s3",

  CONTENT_STORAGE_S3_BUCKET:
    "tekombo-content",

  CONTENT_STORAGE_S3_REGION:
    "auto",

  CONTENT_STORAGE_S3_ENDPOINT:
    "https://example.r2.cloudflarestorage.com",

  CONTENT_STORAGE_S3_FORCE_PATH_STYLE:
    "true",
};

describe("storage provider configuration", () => {
  it("requires explicit provider selection", () => {
    expect(() =>
      readStorageConfig({}),
    ).toThrow(StorageConfigurationError);
  });

  it("rejects unsupported providers", () => {
    expect(() =>
      readStorageConfig({
        CONTENT_STORAGE_PROVIDER:
          "unknown",
      }),
    ).toThrow(StorageConfigurationError);
  });

  it("does not silently fall back to local storage", () => {
    expect(() =>
      readStorageConfig({
        CONTENT_STORAGE_PROVIDER: "s3",
      }),
    ).toThrow(StorageConfigurationError);
  });
});

describe("local storage configuration", () => {
  it("reads valid local configuration", () => {
    expect(
      readStorageConfig(
        validLocalEnvironment,
      ),
    ).toEqual({
      provider: "local",

      rootDirectory: ".local-storage",
    });
  });

  it("supports local storage in tests", () => {
    expect(
      readStorageConfig({
        ...validLocalEnvironment,

        NODE_ENV: "test",
      }),
    ).toMatchObject({
      provider: "local",
    });
  });

  it("rejects local storage in production", () => {
    expect(() =>
      readStorageConfig({
        ...validLocalEnvironment,

        NODE_ENV: "production",
      }),
    ).toThrow(
      "Local content storage is disabled in production.",
    );
  });

  it("requires an explicit storage root", () => {
    expect(() =>
      readStorageConfig({
        CONTENT_STORAGE_PROVIDER:
          "local",
      }),
    ).toThrow(StorageConfigurationError);
  });

  it.each([
    "",
    " ",
    "a".repeat(4097),
  ])("rejects an invalid storage root", (root) => {
    expect(() =>
      readStorageConfig({
        ...validLocalEnvironment,

        CONTENT_STORAGE_LOCAL_ROOT:
          root,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it("normalizes surrounding whitespace", () => {
    expect(
      readStorageConfig({
        ...validLocalEnvironment,

        CONTENT_STORAGE_LOCAL_ROOT:
          "  .local-storage  ",
      }),
    ).toMatchObject({
      rootDirectory: ".local-storage",
    });
  });
});

describe("S3-compatible storage configuration", () => {
  it("reads valid S3 configuration", () => {
    expect(
      readStorageConfig(
        validS3Environment,
      ),
    ).toEqual({
      provider: "s3",

      bucket: "tekombo-content",

      region: "auto",

      endpoint:
        "https://example.r2.cloudflarestorage.com",

      forcePathStyle: true,
    });
  });

  it("supports native AWS region configuration", () => {
    expect(
      readStorageConfig({
        CONTENT_STORAGE_PROVIDER:
          "s3",

        CONTENT_STORAGE_S3_BUCKET:
          "tekombo-content",

        CONTENT_STORAGE_S3_REGION:
          "sa-east-1",
      }),
    ).toEqual({
      provider: "s3",

      bucket: "tekombo-content",

      region: "sa-east-1",

      endpoint: undefined,

      forcePathStyle: false,
    });
  });

  it("requires a bucket", () => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_BUCKET:
          undefined,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it("requires a region", () => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_REGION:
          undefined,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it.each([
    "",
    "ab",
    "UPPERCASE",
    "bucket_with_underscores",
    "-invalid-bucket",
    "invalid-bucket-",
    "a".repeat(64),
  ])("rejects invalid bucket name %s", (bucket) => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_BUCKET:
          bucket,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it.each([
    "",
    "invalid region",
    "region/invalid",
    "REGION",
  ])("rejects invalid region %s", (region) => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_REGION:
          region,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it("normalizes an endpoint trailing slash", () => {
    expect(
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_ENDPOINT:
          "https://example.com/",
      }),
    ).toMatchObject({
      endpoint: "https://example.com",
    });
  });

  it.each([
    "",
    "not-a-url",
    "http://example.com",
    "ftp://example.com",
    "https://user:secret@example.com",
    "https://example.com/path",
    "https://example.com?token=value",
    "https://example.com#fragment",
  ])("rejects invalid endpoints", (endpoint) => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_ENDPOINT:
          endpoint,
      }),
    ).toThrow(StorageConfigurationError);
  });

  it.each([
    ["true", true],
    ["false", false],
  ])(
    "parses path style setting %s",
    (input, expected) => {
      expect(
        readStorageConfig({
          ...validS3Environment,

          CONTENT_STORAGE_S3_FORCE_PATH_STYLE:
            input,
        }),
      ).toMatchObject({
        forcePathStyle: expected,
      });
    },
  );

  it("rejects ambiguous boolean settings", () => {
    expect(() =>
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_FORCE_PATH_STYLE:
          "yes",
      }),
    ).toThrow(StorageConfigurationError);
  });

  it("does not include credentials in configuration output", () => {
    const result = readStorageConfig({
      ...validS3Environment,

      AWS_ACCESS_KEY_ID:
        "test-access-key",

      AWS_SECRET_ACCESS_KEY:
        "test-secret",
    });

    expect(result).not.toHaveProperty(
      "AWS_ACCESS_KEY_ID",
    );

    expect(result).not.toHaveProperty(
      "AWS_SECRET_ACCESS_KEY",
    );

    expect(JSON.stringify(result))
      .not.toContain("test-secret");
  });

  it("does not expose invalid endpoint credentials in errors", () => {
    try {
      readStorageConfig({
        ...validS3Environment,

        CONTENT_STORAGE_S3_ENDPOINT:
          "https://user:private-secret@example.com",
      });

      throw new Error(
        "Expected configuration failure.",
      );
    } catch (error) {
      expect(error).toBeInstanceOf(
        StorageConfigurationError,
      );

      expect(
        (error as Error).message,
      ).not.toContain(
        "private-secret",
      );
    }
  });
});
