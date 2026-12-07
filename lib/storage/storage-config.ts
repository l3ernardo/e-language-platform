
import { z } from "zod";

export const STORAGE_PROVIDER_NAMES = [
  "local",
  "s3",
] as const;

export type StorageProviderName =
  (typeof STORAGE_PROVIDER_NAMES)[number];

export type LocalStorageConfig = {
  provider: "local";

  rootDirectory: string;
};

export type S3StorageConfig = {
  provider: "s3";

  bucket: string;

  region: string;

  endpoint: string | undefined;

  forcePathStyle: boolean;
};

export type StorageConfig =
  | LocalStorageConfig
  | S3StorageConfig;

export class StorageConfigurationError
  extends Error
{
  constructor(message: string) {
    super(message);

    this.name =
      "StorageConfigurationError";
  }
}

const providerSchema = z.enum(
  STORAGE_PROVIDER_NAMES,
);

const localStorageSchema = z.object({
  CONTENT_STORAGE_LOCAL_ROOT: z
    .string()
    .trim()
    .min(1)
    .max(4096),
});

const endpointSchema = z
  .string()
  .trim()
  .max(2048)
  .transform((value, context) => {
    try {
      const url = new URL(value);

      if (
        url.protocol !== "https:" ||
        url.username !== "" ||
        url.password !== "" ||
        url.search !== "" ||
        url.hash !== "" ||
        url.pathname !== "/"
      ) {
        throw new Error(
          "Invalid storage endpoint.",
        );
      }

      return url.origin;
    } catch {
      context.addIssue({
        code: "custom",
        message:
          "The storage endpoint must be an HTTPS origin.",
      });

      return z.NEVER;
    }
  });

const s3StorageSchema = z.object({
  CONTENT_STORAGE_S3_BUCKET: z
    .string()
    .trim()
    .min(3)
    .max(63)
    .regex(
      /^[a-z0-9][a-z0-9-]*[a-z0-9]$/,
    ),

  CONTENT_STORAGE_S3_REGION: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),

  CONTENT_STORAGE_S3_ENDPOINT:
    endpointSchema.optional(),

  CONTENT_STORAGE_S3_FORCE_PATH_STYLE:
    z
      .enum(["true", "false"])
      .default("false")
      .transform(
        (value) => value === "true",
      ),
});

/**
 * Reads storage configuration from trusted
 * server-side environment variables.
 *
 * Configuration errors deliberately avoid
 * including environment variable values.
 *
 * Credentials are handled separately by
 * the future provider adapter.
 */
export function readStorageConfig(
  env: Readonly<
    Record<string, string | undefined>
  > = process.env,
): StorageConfig {
  const providerResult =
    providerSchema.safeParse(
      env.CONTENT_STORAGE_PROVIDER,
    );

  if (!providerResult.success) {
    throw new StorageConfigurationError(
      "A supported CONTENT_STORAGE_PROVIDER must be configured.",
    );
  }

  const provider = providerResult.data;

  if (provider === "local") {
    if (env.NODE_ENV === "production") {
      throw new StorageConfigurationError(
        "Local content storage is disabled in production.",
      );
    }

    const result =
      localStorageSchema.safeParse(env);

    if (!result.success) {
      throw new StorageConfigurationError(
        "A valid CONTENT_STORAGE_LOCAL_ROOT is required.",
      );
    }

    return {
      provider: "local",

      rootDirectory:
        result.data.CONTENT_STORAGE_LOCAL_ROOT,
    };
  }

  const result =
    s3StorageSchema.safeParse(env);

  if (!result.success) {
    const invalidFields = result.error.issues
      .map((issue) =>
        issue.path.join("."),
      )
      .filter(Boolean);

    throw new StorageConfigurationError(
      `Invalid S3 storage configuration: ${
        invalidFields.join(", ")
      }.`,
    );
  }

  return {
    provider: "s3",

    bucket:
      result.data.CONTENT_STORAGE_S3_BUCKET,

    region:
      result.data.CONTENT_STORAGE_S3_REGION,

    endpoint:
      result.data.CONTENT_STORAGE_S3_ENDPOINT,

    forcePathStyle:
      result.data
        .CONTENT_STORAGE_S3_FORCE_PATH_STYLE,
  };
}
