
import { z } from "zod";

import {
  LEARNING_CYCLE_STAGES,
  MAX_ESTIMATED_DURATION_MINUTES,
  canonicalizeLanguageCode,
  hasDuplicateMetadataTerms,
  hasDuplicateProficiencyReferences,
  normalizeMetadataTerm,
} from "@/lib/content/content-metadata";

import {
  PEDAGOGICAL_SOURCES,
  PEDAGOGICAL_RESOURCE_TYPES,
} from "@/lib/content/content-taxonomy";

import type {
  PedagogicalMetadata,
} from "@/lib/content/content-metadata";

const MAX_INTEGER = 2_147_483_647;

const identifierSchema =
  z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(MAX_INTEGER);

export const metadataTermSchema = z
  .string()
  .max(500)
  .transform(normalizeMetadataTerm)
  .pipe(
    z
      .string()
      .min(1, "A metadata value is required.")
      .max(100),
  );

export const learningObjectiveSchema = z
  .string()
  .trim()
  .min(1, "A learning objective is required.")
  .max(1000);

export const languageCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .transform((value, context) => {
    const languageCode =
      canonicalizeLanguageCode(value);

    if (!languageCode) {
      context.addIssue({
        code: "custom",
        message:
          "Enter a valid language identifier.",
      });

      return z.NEVER;
    }

    return languageCode;
  });

export const proficiencyReferenceSchema = z
  .object({
    framework: metadataTermSchema,
    level: metadataTermSchema,
  })
  .strict();

export const learningCycleStageSchema =
  z.enum(LEARNING_CYCLE_STAGES);

export const estimatedDurationSchema = z
  .number()
  .int()
  .min(1)
  .max(MAX_ESTIMATED_DURATION_MINUTES);

export const capsuleCategorySchema = z.enum([
  "LEARNING_CAPSULE",
  "TEACHER_MADE_MATERIAL",
]);

export const pedagogicalSourceSchema =
  z.enum(PEDAGOGICAL_SOURCES);

export const pedagogicalResourceTypeSchema =
  z.enum(PEDAGOGICAL_RESOURCE_TYPES);

const pedagogicalResourceTypeListSchema = z
  .array(pedagogicalResourceTypeSchema)
  .max(PEDAGOGICAL_RESOURCE_TYPES.length)
  .refine(
    (types) =>
      new Set(types).size === types.length,
    {
      message:
        "Resource classifications must be unique.",
    },
  );

const classificationListSchema = z
  .array(metadataTermSchema)
  .max(50)
  .refine(
    (values) =>
      !hasDuplicateMetadataTerms(values),
    {
      message:
        "Classification values must be unique.",
    },
  );

const proficiencyListSchema = z
  .array(proficiencyReferenceSchema)
  .max(20)
  .refine(
    (references) =>
      !hasDuplicateProficiencyReferences(
        references,
      ),
    {
      message:
        "Proficiency references must be unique.",
    },
  );

const learningObjectiveListSchema = z
  .array(learningObjectiveSchema)
  .max(20)
  .refine(
    (values) =>
      !hasDuplicateMetadataTerms(values),
    {
      message:
        "Learning objectives must be unique.",
    },
  );

const learningCycleStageListSchema = z
  .array(learningCycleStageSchema)
  .max(LEARNING_CYCLE_STAGES.length)
  .refine(
    (stages) =>
      new Set(stages).size === stages.length,
    {
      message:
        "Learning Cycle stages must be unique.",
    },
  );

export const pedagogicalMetadataSchema = z
  .object({
    languageCode: languageCodeSchema
      .nullable()
      .default(null),

    proficiency: proficiencyListSchema
      .default([]),

    learningObjectives:
      learningObjectiveListSchema.default([]),

    skills: classificationListSchema
      .default([]),

    topics: classificationListSchema
      .default([]),

    audiences: classificationListSchema
      .default([]),

    estimatedDurationMinutes:
      estimatedDurationSchema
        .nullable()
        .default(null),

    learningCycleStages:
      learningCycleStageListSchema.default([]),

    keywords: classificationListSchema
      .default([]),

    category: capsuleCategorySchema
      .nullable()
      .optional(),

    pedagogicalSource: pedagogicalSourceSchema
      .nullable()
      .optional(),

    pedagogicalResourceTypes:
      pedagogicalResourceTypeListSchema
        .optional(),

    isAuthenticMaterial: z
      .boolean()
      .nullable()
      .optional(),
  })
  .strict();

export const updateCapsuleMetadataSchema = z
  .object({
    capsuleId: identifierSchema,
    capsuleVersionId: identifierSchema,
    revision: revisionSchema,

    metadata: pedagogicalMetadataSchema,
  })
  .strict();

export const pedagogicalMetadataFilterSchema = z
  .object({
    languageCode:
      languageCodeSchema.optional(),

    proficiency:
      proficiencyReferenceSchema.optional(),

    skill: metadataTermSchema.optional(),

    topic: metadataTermSchema.optional(),

    audience: metadataTermSchema.optional(),

    keyword: metadataTermSchema.optional(),

    learningCycleStage:
      learningCycleStageSchema.optional(),

    maxEstimatedDurationMinutes:
      estimatedDurationSchema.optional(),

    category:
      capsuleCategorySchema.optional(),

    pedagogicalSource:
      pedagogicalSourceSchema.optional(),

    pedagogicalResourceType:
      pedagogicalResourceTypeSchema.optional(),

    learningOutcome:
      learningObjectiveSchema.optional(),
  })
  .strict();

export type PedagogicalMetadataInput =
  z.input<typeof pedagogicalMetadataSchema>;

export type UpdateCapsuleMetadataInput =
  z.infer<typeof updateCapsuleMetadataSchema>;

export type PedagogicalMetadataFilterInput =
  z.infer<typeof pedagogicalMetadataFilterSchema>;

export function parsePedagogicalMetadata(
  input: unknown,
): PedagogicalMetadata {
  return pedagogicalMetadataSchema.parse(
    input,
  );
}
