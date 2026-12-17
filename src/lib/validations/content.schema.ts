
import { z } from "zod";

import {
  CONTENT_STATUSES,
  RESOURCE_TYPES,
} from "@/lib/content/content-types";

const MAX_INTEGER = 2_147_483_647;

const identifierSchema = z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(MAX_INTEGER);

const titleSchema = z
  .string()
  .trim()
  .min(1, "A title is required.")
  .max(200, "The title is too long.");

const descriptionSchema = z
  .string()
  .trim()
  .max(5000)
  .nullable()
  .optional();

const positionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(MAX_INTEGER);

export const contentStatusSchema =
  z.enum(CONTENT_STATUSES);

export const resourceTypeSchema =
  z.enum(RESOURCE_TYPES);

/**
 * External resources are represented as HTTPS URLs.
 *
 * This validation does not authorize server-side
 * fetching or guarantee that a remote resource is safe.
 */
export const externalResourceUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .transform((value, context) => {
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      context.addIssue({
        code: "custom",
        message: "Enter a valid resource URL.",
      });

      return z.NEVER;
    }

    if (
      url.protocol !== "https:" ||
      url.username !== "" ||
      url.password !== "" ||
      url.port !== ""
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Enter a valid HTTPS resource URL.",
      });

      return z.NEVER;
    }

    return url.toString();
  });

/**
 * Content Pack input contracts.
 *
 * Ownership must be determined by the server,
 * not accepted from client-controlled input.
 */
export const createContentPackSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema,
  })
  .strict();

export const updateContentPackSchema = z
  .object({
    contentPackId: identifierSchema,
    revision: revisionSchema,
    title: titleSchema,
    description: descriptionSchema,
  })
  .strict();

/**
 * Learning Capsule input contracts.
 *
 * A new capsule will begin as a draft.
 * Publication is a separate operation.
 */
export const createLearningCapsuleSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema,
    contentPackId: identifierSchema.optional(),
  })
  .strict();

export const updateCapsuleVersionSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    revision: revisionSchema,
    title: titleSchema,
    description: descriptionSchema,
  })
  .strict();

/**
 * Resource payloads.
 *
 * FILE resources reference a server-managed
 * asset identifier. They do not accept arbitrary
 * storage keys or client-provided file URLs.
 */

const resourceBaseShape = {
  title: titleSchema,
  description: descriptionSchema,
  position: positionSchema,
};

const nativeTextResourceSchema = z
  .object({
    ...resourceBaseShape,

    type: z.literal("TEXT"),
    source: z.literal("NATIVE"),

    text: z
      .string()
      .trim()
      .min(1, "Text content is required.")
      .max(100_000),

    allowDownload: z
      .literal(false)
      .default(false),
  })
  .strict();

const fileResourceSchema = z
  .object({
    ...resourceBaseShape,

    type: z.enum([
      "DOCUMENT",
      "IMAGE",
      "AUDIO",
      "PRESENTATION",
      "INTERACTIVE_HTML",
    ]),

    source: z.literal("FILE"),

    assetId: identifierSchema,

    allowDownload: z
      .boolean()
      .default(false),
  })
  .strict();

const externalResourceSchema = z
  .object({
    ...resourceBaseShape,

    type: z.enum([
      "EXTERNAL_VIDEO",
      "EXTERNAL_ACTIVITY",
      "PRESENTATION",
    ]),

    source: z.literal("EXTERNAL"),

    url: externalResourceUrlSchema,

    allowDownload: z
      .literal(false)
      .default(false),
  })
  .strict();

export const learningResourceSchema =
  z.discriminatedUnion("source", [
    nativeTextResourceSchema,
    fileResourceSchema,
    externalResourceSchema,
  ]);

export const addLearningResourceSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    revision: revisionSchema,
    resource: learningResourceSchema,
  })
  .strict();

export const updateLearningResourceSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    resourceId: identifierSchema,
    revision: revisionSchema,
    resource: learningResourceSchema,
  })
  .strict();

export const removeLearningResourceSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    resourceId: identifierSchema,
    revision: revisionSchema,
  })
  .strict();

/**
 * Publication and version lifecycle operations.
 */

export const publishCapsuleVersionSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    revision: revisionSchema,
  })
  .strict();

export const createCapsuleVersionSchema = z
  .object({
    capsuleId: identifierSchema,
    sourceVersionId: identifierSchema,
    revision: revisionSchema,
  })
  .strict();

export const archiveLearningCapsuleSchema = z
  .object({
    capsuleId: identifierSchema,
    revision: revisionSchema,
  })
  .strict();

/**
 * Content Library discovery.
 *
 * Pedagogical filters will be introduced after
 * the metadata taxonomy is agreed.
 */

export const contentLibraryFilterSchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(200)
      .optional(),

    status: contentStatusSchema.optional(),

    contentPackId: identifierSchema.optional(),

    resourceType: resourceTypeSchema.optional(),

    page: z
      .number()
      .int()
      .min(1)
      .max(10_000)
      .default(1),

    pageSize: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),
  })
  .strict();

/**
 * Parsed input contracts for future services.
 */

export type CreateContentPackInput = z.infer<
  typeof createContentPackSchema
>;

export type UpdateContentPackInput = z.infer<
  typeof updateContentPackSchema
>;

export type CreateLearningCapsuleInput = z.infer<
  typeof createLearningCapsuleSchema
>;

export type UpdateCapsuleVersionInput = z.infer<
  typeof updateCapsuleVersionSchema
>;

export type LearningResourceInput = z.infer<
  typeof learningResourceSchema
>;

export type AddLearningResourceInput = z.infer<
  typeof addLearningResourceSchema
>;

export type UpdateLearningResourceInput = z.infer<
  typeof updateLearningResourceSchema
>;

export type RemoveLearningResourceInput = z.infer<
  typeof removeLearningResourceSchema
>;

export type PublishCapsuleVersionInput = z.infer<
  typeof publishCapsuleVersionSchema
>;

export type CreateCapsuleVersionInput = z.infer<
  typeof createCapsuleVersionSchema
>;

export type ArchiveLearningCapsuleInput = z.infer<
  typeof archiveLearningCapsuleSchema
>;

export type ContentLibraryFilterInput = z.infer<
  typeof contentLibraryFilterSchema
>;
