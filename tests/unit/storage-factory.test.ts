
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  LocalStorageProvider,
} from "@/lib/storage/local-storage-provider";

import {
  S3StorageProvider,
} from "@/lib/storage/s3-storage-provider";

import {
  StorageConfigurationError,
} from "@/lib/storage/storage-config";

import {
  createConfiguredStorageProvider,
  createStorageProvider,
} from "@/lib/storage/storage-factory";

import type {
  S3StorageConfig,
} from "@/lib/storage/storage-config";

import type {
  StorageProvider,
} from "@/lib/storage/storage-provider";

const s3Config: S3StorageConfig = {
  provider: "s3",

  bucket: "tekombo-content",

  region: "auto",

  endpoint:
    "https://example.r2.cloudflarestorage.com",

  forcePathStyle: true,
};

function createMockS3Provider():
  StorageProvider {
  return {
    name: "s3",

    putObject: vi.fn(),

    getObjectMetadata: vi.fn(),

    openObject: vi.fn(),

    deleteObject: vi.fn(),
  };
}

describe("storage provider factory", () => {
  it("creates a local storage provider", () => {
    const provider =
      createStorageProvider({
        provider: "local",

        rootDirectory:
          ".local-storage",
      });

    expect(provider).toBeInstanceOf(
      LocalStorageProvider,
    );

    expect(provider.name).toBe("local");
  });

  it("creates the native S3 adapter", () => {
    const provider =
      createStorageProvider(
        s3Config,
      );

    expect(provider).toBeInstanceOf(
      S3StorageProvider,
    );

    expect(provider.name).toBe("s3");
  });

  it("creates a native AWS provider", () => {
    const provider =
      createStorageProvider({
        provider: "s3",

        bucket: "tekombo-content",

        region: "sa-east-1",

        endpoint: undefined,

        forcePathStyle: false,
      });

    expect(provider).toBeInstanceOf(
      S3StorageProvider,
    );
  });

  it("supports an injected S3 provider", () => {
    const provider =
      createMockS3Provider();

    const createS3Provider = vi
      .fn()
      .mockReturnValue(provider);

    const result =
      createStorageProvider(
        s3Config,
        {
          createS3Provider,
        },
      );

    expect(result).toBe(provider);

    expect(
      createS3Provider,
    ).toHaveBeenCalledExactlyOnceWith(
      s3Config,
    );
  });

  it("does not initialize S3 for local storage", () => {
    const createS3Provider = vi.fn();

    createStorageProvider(
      {
        provider: "local",

        rootDirectory:
          ".local-storage",
      },
      {
        createS3Provider,
      },
    );

    expect(createS3Provider)
      .not.toHaveBeenCalled();
  });

  it("does not fall back to local storage after S3 failure", () => {
    const createS3Provider = vi.fn(
      () => {
        throw new Error(
          "Provider unavailable.",
        );
      },
    );

    expect(() =>
      createStorageProvider(
        s3Config,
        {
          createS3Provider,
        },
      ),
    ).toThrow(
      "Provider unavailable.",
    );
  });

  it("rejects direct local factory construction in production", () => {
    vi.stubEnv(
      "NODE_ENV",
      "production",
    );

    try {
      expect(() =>
        createStorageProvider({
          provider: "local",

          rootDirectory:
            ".local-storage",
        }),
      ).toThrow(
        StorageConfigurationError,
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("configured storage provider", () => {
  it("creates a local provider from environment configuration", () => {
    const result =
      createConfiguredStorageProvider({
        NODE_ENV: "development",

        CONTENT_STORAGE_PROVIDER:
          "local",

        CONTENT_STORAGE_LOCAL_ROOT:
          ".local-storage",
      });

    expect(result).toBeInstanceOf(
      LocalStorageProvider,
    );
  });

  it("rejects local storage in production", () => {
    expect(() =>
      createConfiguredStorageProvider({
        NODE_ENV: "production",

        CONTENT_STORAGE_PROVIDER:
          "local",

        CONTENT_STORAGE_LOCAL_ROOT:
          ".local-storage",
      }),
    ).toThrow(
      StorageConfigurationError,
    );
  });

  it("rejects invalid configuration before creating a provider", () => {
    const createS3Provider = vi.fn();

    expect(() =>
      createConfiguredStorageProvider(
        {
          CONTENT_STORAGE_PROVIDER:
            "s3",
        },
        {
          createS3Provider,
        },
      ),
    ).toThrow(
      StorageConfigurationError,
    );

    expect(createS3Provider)
      .not.toHaveBeenCalled();
  });

  it("passes validated configuration to the injected adapter", () => {
    const provider =
      createMockS3Provider();

    const createS3Provider = vi
      .fn()
      .mockReturnValue(provider);

    const result =
      createConfiguredStorageProvider(
        {
          NODE_ENV: "production",

          CONTENT_STORAGE_PROVIDER:
            "s3",

          CONTENT_STORAGE_S3_BUCKET:
            "tekombo-content",

          CONTENT_STORAGE_S3_REGION:
            "auto",

          CONTENT_STORAGE_S3_ENDPOINT:
            "https://example.r2.cloudflarestorage.com/",

          CONTENT_STORAGE_S3_FORCE_PATH_STYLE:
            "true",
        },
        {
          createS3Provider,
        },
      );

    expect(result).toBe(provider);

    expect(
      createS3Provider,
    ).toHaveBeenCalledExactlyOnceWith(
      s3Config,
    );
  });

  it("creates the real S3 adapter without injected dependencies", () => {
    const result =
      createConfiguredStorageProvider({
        NODE_ENV: "production",

        CONTENT_STORAGE_PROVIDER:
          "s3",

        CONTENT_STORAGE_S3_BUCKET:
          "tekombo-content",

        CONTENT_STORAGE_S3_REGION:
          "sa-east-1",
      });

    expect(result).toBeInstanceOf(
      S3StorageProvider,
    );
  });
});
