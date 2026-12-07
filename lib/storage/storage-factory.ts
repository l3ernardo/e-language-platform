
import {
  LocalStorageProvider,
} from "./local-storage-provider";

import {
  S3StorageProvider,
} from "./s3-storage-provider";

import {
  readStorageConfig,
  StorageConfigurationError,
} from "./storage-config";

import type {
  S3StorageConfig,
  StorageConfig,
} from "./storage-config";

import type {
  StorageProvider,
} from "./storage-provider";

/**
 * Allows tests to inject an alternative
 * S3 provider implementation.
 */
export type StorageProviderDependencies = {
  createS3Provider?: (
    config: S3StorageConfig,
  ) => StorageProvider;
};

export function createStorageProvider(
  config: StorageConfig,
  dependencies: StorageProviderDependencies = {},
): StorageProvider {
  switch (config.provider) {
    case "local": {
      if (
        process.env.NODE_ENV === "production"
      ) {
        throw new StorageConfigurationError(
          "Local content storage is disabled in production.",
        );
      }

      return new LocalStorageProvider(
        config.rootDirectory,
      );
    }

    case "s3": {
      if (
        dependencies.createS3Provider
      ) {
        return dependencies.createS3Provider(
          config,
        );
      }

      return new S3StorageProvider(
        config,
      );
    }

    default: {
      const unsupported: never = config;

      void unsupported;

      throw new StorageConfigurationError(
        "The configured storage provider is unsupported.",
      );
    }
  }
}

export function createConfiguredStorageProvider(
  env: Readonly<
    Record<string, string | undefined>
  > = process.env,

  dependencies: StorageProviderDependencies = {},
): StorageProvider {
  const config =
    readStorageConfig(env);

  return createStorageProvider(
    config,
    dependencies,
  );
}
