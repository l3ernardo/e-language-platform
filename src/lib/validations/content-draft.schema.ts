
import { z } from "zod";

import {
  createLearningCapsuleSchema,
  learningResourceSchema,
} from "./content.schema";

import {
  pedagogicalMetadataSchema,
} from "./content-metadata.schema";

export const MAX_DRAFT_RESOURCES = 50;

export const MAX_DRAFT_TEXT_LENGTH = 500_000;

export const MAX_CAPSULE_PACK_MEMBERSHIPS = 50;

const identifierSchema =
  z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(2_147_483_647);

const contentPackIdsSchema = z
  .array(identifierSchema)
  .max(MAX_CAPSULE_PACK_MEMBERSHIPS)
  .refine(
    (values) =>
      new Set(values).size === values.length,
    {
      message:
        "Content Pack memberships must be unique.",
    },
  );

const draftResourceListSchema = z
  .array(learningResourceSchema)
  .max(MAX_DRAFT_RESOURCES)
  .superRefine((resources, context) => {
    let totalTextLength = 0;

    resources.forEach((resource, index) => {
      if (resource.position !== index) {
        context.addIssue({
          code: "custom",
          path: [index, "position"],
          message:
            "Resource positions must follow their array order.",
        });
      }

      if (resource.source === "NATIVE") {
        totalTextLength +=
          resource.text.length;
      }
    });

    if (
      totalTextLength > MAX_DRAFT_TEXT_LENGTH
    ) {
      context.addIssue({
        code: "custom",
        message:
          "The draft contains too much native text.",
      });
    }
  });

const draftPayloadSchema =
  createLearningCapsuleSchema
    .omit({
      contentPackId: true,
    })
    .extend({
      contentPackIds:
        contentPackIdsSchema,

      metadata:
        pedagogicalMetadataSchema,

      resources:
        draftResourceListSchema,
    })
    .strict();

export const createCapsuleDraftSchema =
  draftPayloadSchema;

export const saveCapsuleDraftSchema =
  draftPayloadSchema
    .extend({
      capsuleId: identifierSchema,

      capsuleVersionId:
        identifierSchema,

      revision: revisionSchema,
    })
    .strict();

export const archiveContentPackSchema = z
  .object({
    contentPackId:
      identifierSchema,

    revision:
      revisionSchema,
  })
  .strict();

export const contentEntityIdSchema =
  identifierSchema;

export type CreateCapsuleDraftInput =
  z.infer<typeof createCapsuleDraftSchema>;

export type SaveCapsuleDraftInput =
  z.infer<typeof saveCapsuleDraftSchema>;
