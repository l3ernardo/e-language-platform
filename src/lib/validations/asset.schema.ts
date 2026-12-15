
import { z } from "zod";

import {
  MANAGED_ASSET_RESOURCE_TYPES,
  isValidAssetChecksum,
} from "@/lib/content/asset-domain";

import {
  MAX_FILENAME_LENGTH,
  MAX_UPLOAD_SIZE_BYTES,
  sanitizeOriginalFilename,
  validateFileUploadDescriptor,
} from "@/lib/storage/file-policy";

const MAX_INTEGER = 2_147_483_647;

const identifierSchema =
  z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(MAX_INTEGER);

export const managedAssetResourceTypeSchema =
  z.enum(MANAGED_ASSET_RESOURCE_TYPES);

export const originalFilenameSchema = z
  .string()
  .max(1000)
  .transform((value, context) => {
    const filename =
      sanitizeOriginalFilename(value);

    if (
      filename === null ||
      filename.length > MAX_FILENAME_LENGTH
    ) {
      context.addIssue({
        code: "custom",
        message: "The filename is invalid.",
      });

      return z.NEVER;
    }

    return filename;
  });

export const assetChecksumSchema = z
  .object({
    algorithm: z.literal("SHA256"),

    value: z
      .string()
      .length(64),
  })
  .strict()
  .refine(
    isValidAssetChecksum,
    {
      message:
        "A valid SHA-256 checksum is required.",
    },
  );

/**
 * Upload registration metadata.
 *
 * The server must independently establish
 * actual file size, content and checksum.
 */
export const registerManagedAssetSchema = z
  .object({
    originalFilename:
      originalFilenameSchema,

    resourceType:
      managedAssetResourceTypeSchema,

    contentType: z
      .string()
      .trim()
      .min(1)
      .max(200),

    sizeBytes: z
      .number()
      .int()
      .positive()
      .max(MAX_UPLOAD_SIZE_BYTES),

    checksum: assetChecksumSchema,
  })
  .strict()
  .superRefine((input, context) => {
    const result =
      validateFileUploadDescriptor(input);

    if (!result.success) {
      context.addIssue({
        code: "custom",
        message: result.message,
      });
    }
  });

/**
 * The client identifies the registered asset.
 *
 * Ownership, provider and storage key must
 * be resolved from trusted server records.
 */
export const finalizeManagedAssetSchema = z
  .object({
    assetId: identifierSchema,

    revision: revisionSchema,
  })
  .strict();

/**
 * Asset deletion must be authorized and
 * must preserve all retained references.
 */
export const deleteManagedAssetSchema = z
  .object({
    assetId: identifierSchema,

    revision: revisionSchema,
  })
  .strict();

export const managedAssetLookupSchema = z
  .object({
    assetId: identifierSchema,
  })
  .strict();

export type RegisterManagedAssetInput =
  z.infer<typeof registerManagedAssetSchema>;

export type FinalizeManagedAssetInput =
  z.infer<typeof finalizeManagedAssetSchema>;

export type DeleteManagedAssetInput =
  z.infer<typeof deleteManagedAssetSchema>;

export type ManagedAssetLookupInput =
  z.infer<typeof managedAssetLookupSchema>;
