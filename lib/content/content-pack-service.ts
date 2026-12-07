
import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  createContentPackSchema,
  updateContentPackSchema,
} from "@/lib/validations/content.schema";

import {
  archiveContentPackSchema,
} from "@/lib/validations/content-draft.schema";

import {
  runContentTransaction,
} from "./content-transaction";

import {
  contentFailure,
  contentSuccess,
  ContentServiceError,
  normalizeContentMutationError,
} from "./content-service-errors";

import type {
  ContentMutationResult,
} from "./content-service-errors";


// =====================================================
// Content Pack mutation contracts
// =====================================================

export type ContentPackMutationData = {
  id: string;
  title: string;
  description: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  revision: number;
  createdAt: Date;
  updatedAt: Date;
};

export type ContentPackMutationResult =
  ContentMutationResult<ContentPackMutationData>;

const contentPackSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  revision: true,
  createdAt: true,
  updatedAt: true,
} as const;


// =====================================================
// Create Content Pack
// =====================================================

export async function createContentPack(
  input: unknown,
): Promise<ContentPackMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    createContentPackSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid Content Pack request.",
    );
  }

  const data = parsed.data;

  try {
    const pack =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          return transaction.contentPack.create({
            data: {
              title: data.title,

              description:
                data.description || null,

              ownerType: "TEACHER",

              ownerId: teacher.id,

              authorId: teacher.id,

              status: "DRAFT",
            },

            select: contentPackSelect,
          });
        },
      );

    return contentSuccess(pack);
  } catch (error) {
    return normalizeContentMutationError<
      ContentPackMutationData
    >(error);
  }
}


// =====================================================
// Update Content Pack
// =====================================================

export async function updateContentPack(
  input: unknown,
): Promise<ContentPackMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    updateContentPackSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid Content Pack request.",
    );
  }

  const data = parsed.data;

  try {
    const pack =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const existing =
            await transaction.contentPack.findFirst({
              where: {
                id: data.contentPackId,

                ownerType: "TEACHER",

                ownerId: teacher.id,
              },
            });

          if (!existing) {
            throw new ContentServiceError(
              "NOT_FOUND",
              "Content Pack not found.",
            );
          }

          if (
            existing.revision !== data.revision
          ) {
            throw new ContentServiceError(
              "CONFLICT",
              "Content Pack changed. Refresh and try again.",
            );
          }

          if (
            existing.status === "ARCHIVED"
          ) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "Archived Content Packs cannot be modified.",
            );
          }

          return transaction.contentPack.update({
            where: {
              id: existing.id,
            },

            data: {
              title: data.title,

              description:
                data.description === undefined
                  ? existing.description
                  : data.description || null,

              revision: {
                increment: 1,
              },
            },

            select: contentPackSelect,
          });
        },
      );

    return contentSuccess(pack);
  } catch (error) {
    return normalizeContentMutationError<
      ContentPackMutationData
    >(error);
  }
}


// =====================================================
// Archive Content Pack
// =====================================================

export async function archiveContentPack(
  input: unknown,
): Promise<ContentPackMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    archiveContentPackSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid Content Pack request.",
    );
  }

  const data = parsed.data;

  try {
    const pack =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const existing =
            await transaction.contentPack.findFirst({
              where: {
                id: data.contentPackId,

                ownerType: "TEACHER",

                ownerId: teacher.id,
              },
            });

          if (!existing) {
            throw new ContentServiceError(
              "NOT_FOUND",
              "Content Pack not found.",
            );
          }

          if (
            existing.revision !== data.revision
          ) {
            throw new ContentServiceError(
              "CONFLICT",
              "Content Pack changed. Refresh and try again.",
            );
          }

          if (
            existing.status === "ARCHIVED"
          ) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "Content Pack is already archived.",
            );
          }

          return transaction.contentPack.update({
            where: {
              id: existing.id,
            },

            data: {
              status: "ARCHIVED",

              revision: {
                increment: 1,
              },
            },

            select: contentPackSelect,
          });
        },
      );

    return contentSuccess(pack);
  } catch (error) {
    return normalizeContentMutationError<
      ContentPackMutationData
    >(error);
  }
}
