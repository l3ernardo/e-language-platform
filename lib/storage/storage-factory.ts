
import {
  LocalStorageProvider,
} from "./local-storage-provider";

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
 * Dependency injection allows the production
 * adapter to be introduced without changing
 * application content services.
 */
export type StorageProviderDependencies = {
  createS3Provider?: (
    config: S3StorageConfig,
  ) => StorageProvider;
};

/**
 * Creates a provider from validated configuration.
 *
 * There is deliberately no fallback to local
 * storage if the S3 provider is unavailable.
 */
export function createStorageProvider(
  config: StorageConfig,
  dependencies: StorageProviderDependencies = {},
): StorageProvider {
  switch (config.provider) {
    case "local": {
      return new LocalStorageProvider(
        config.rootDirectory,
      );
    }

    case "s3": {
      if (!dependencies.createS3Provider) {
        throw new StorageConfigurationError(
          "The S3 storage adapter has not been configured.",
        );
      }

      return dependencies.createS3Provider(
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

/**
 * Application composition boundary.
 *
 * The environment is validated before a provider
 * is constructed.
 *
 * Future content services should receive a
 * StorageProvider dependency rather than reading
 * environment variables directly.
 */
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
