
import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import type {
  Prisma,
} from "@/app/generated/prisma/client";

import {
  createCapsuleDraftSchema,
  saveCapsuleDraftSchema,
} from "@/lib/validations/content-draft.schema";

import {
  archiveLearningCapsuleSchema,
  createCapsuleVersionSchema,
  publishCapsuleVersionSchema,
  learningResourceSchema,
} from "@/lib/validations/content.schema";

import type {
  LearningResourceInput,
} from "@/lib/validations/content.schema";

import {
  getNextCapsuleVersionNumber,
} from "./content-relationships";

import {
  ContentServiceError,
  contentFailure,
  contentSuccess,
  normalizeContentMutationError,
} from "./content-service-errors";

import type {
  ContentMutationResult,
} from "./content-service-errors";

import {
  runContentTransaction,
} from "./content-transaction";

import type {
  ContentTransaction,
} from "./content-transaction";

import {
  assertResourceAssetReferences,
} from "./asset-reference-service";

export type CapsuleMutationData = {
  capsuleId: string;
  capsuleVersionId: string;
  revision: number;
  versionNumber: number;
};

type CapsuleMutationResult =
  ContentMutationResult<CapsuleMutationData>;

async function requireOwnedCapsule(
  transaction: ContentTransaction,
  teacherId: string,
  capsuleId: string,
  revision: number,
) {
  const capsule =
    await transaction.learningCapsule.findFirst({
      where: {
        id: capsuleId,
        ownerType: "TEACHER",
        ownerId: teacherId,
      },

      include: {
        versions: {
          orderBy: {
            versionNumber: "desc",
          },
        },
      },
    });

  if (!capsule) {
    throw new ContentServiceError(
      "NOT_FOUND",
      "Learning Capsule not found.",
    );
  }

  if (capsule.revision !== revision) {
    throw new ContentServiceError(
      "CONFLICT",
      "Learning Capsule changed. Refresh and try again.",
    );
  }

  if (capsule.status === "ARCHIVED") {
    throw new ContentServiceError(
      "INVALID_STATUS",
      "Archived capsules cannot be modified.",
    );
  }

  return capsule;
}

async function validatePackMemberships(
  transaction: ContentTransaction,
  teacherId: string,
  contentPackIds: string[],
  existingCapsuleId?: string,
) {
  if (contentPackIds.length === 0) {
    return;
  }

  const packs =
    await transaction.contentPack.findMany({
      where: {
        id: {
          in: contentPackIds,
        },

        ownerType: "TEACHER",
        ownerId: teacherId,
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (packs.length !== contentPackIds.length) {
    throw new ContentServiceError(
      "INVALID_MEMBERSHIP",
      "One or more Content Packs are unavailable.",
    );
  }

  const archivedIds = packs
    .filter(
      (pack) => pack.status === "ARCHIVED",
    )
    .map((pack) => pack.id);

  if (archivedIds.length === 0) {
    return;
  }

  if (!existingCapsuleId) {
    throw new ContentServiceError(
      "INVALID_MEMBERSHIP",
      "Archived Content Packs cannot receive new capsules.",
    );
  }

  const retainedMemberships =
    await transaction.contentPackMembership.count({
      where: {
        capsuleId: existingCapsuleId,

        contentPackId: {
          in: archivedIds,
        },
      },
    });

  if (
    retainedMemberships !== archivedIds.length
  ) {
    throw new ContentServiceError(
      "INVALID_MEMBERSHIP",
      "Archived Content Packs cannot receive new capsules.",
    );
  }
}

function createResourceRows(
  resources: readonly LearningResourceInput[],
): Prisma.LearningResourceCreateWithoutCapsuleVersionInput[] {
  return resources.map((resource) => ({
    title: resource.title,

    description:
      resource.description || null,

    type: resource.type,
    source: resource.source,

    position: resource.position,

    allowDownload:
      resource.allowDownload,

    text:
      resource.source === "NATIVE"
        ? resource.text
        : null,

    url:
      resource.source === "EXTERNAL"
        ? resource.url
        : null,

    ...(resource.source === "FILE"
      ? {
          asset: {
            connect: {
              id: resource.assetId,
            },
          },
        }
      : {}),
  }));
}

type StoredResource = {
  title: string;
  description: string | null;

  type: string;
  source: string;

  position: number;
  allowDownload: boolean;

  text: string | null;
  url: string | null;
  assetId: string | null;
};

function parseStoredResource(
  resource: StoredResource,
): LearningResourceInput {
  const base = {
    title: resource.title,
    description: resource.description,
    type: resource.type,
    source: resource.source,
    position: resource.position,
    allowDownload: resource.allowDownload,
  };

  const payload =
    resource.source === "NATIVE"
      ? {
          ...base,
          text: resource.text,
        }
      : resource.source === "FILE"
        ? {
            ...base,
            assetId: resource.assetId,
          }
        : {
            ...base,
            url: resource.url,
          };

  const parsed =
    learningResourceSchema.safeParse(payload);

  if (!parsed.success) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "Stored resource contents are invalid.",
    );
  }

  return parsed.data;
}

async function incrementCapsuleRevision(
  transaction: ContentTransaction,
  capsuleId: string,
) {
  return transaction.learningCapsule.update({
    where: {
      id: capsuleId,
    },

    data: {
      revision: {
        increment: 1,
      },
    },
  });
}

export async function createCapsuleDraft(
  input: unknown,
): Promise<CapsuleMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    createCapsuleDraftSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Provide valid capsule information.",
    );
  }

  const data = parsed.data;

  try {
    const result =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          await assertResourceAssetReferences(
            transaction,
            teacher.id,
            data.resources,
          );

          await validatePackMemberships(
            transaction,
            teacher.id,
            data.contentPackIds,
          );

          const capsule =
            await transaction.learningCapsule.create({
              data: {
                ownerType: "TEACHER",
                ownerId: teacher.id,
                authorId: teacher.id,

                status: "DRAFT",

                memberships: {
                  create:
                    data.contentPackIds.map(
                      (contentPackId) => ({
                        contentPackId,
                      }),
                    ),
                },

                versions: {
                  create: {
                    versionNumber: 1,

                    title: data.title,

                    description:
                      data.description || null,

                    status: "DRAFT",

                    metadata: data.metadata,

                    resources: {
                      create:
                        createResourceRows(
                          data.resources,
                        ),
                    },
                  },
                },
              },

              include: {
                versions: true,
              },
            });

          const version =
            capsule.versions[0];

          return {
            capsuleId: capsule.id,

            capsuleVersionId: version.id,

            revision: capsule.revision,

            versionNumber:
              version.versionNumber,
          };
        },
      );

    return contentSuccess(result);
  } catch (error) {
    return normalizeContentMutationError<
      CapsuleMutationData
    >(error);
  }
}

export async function saveCapsuleDraft(
  input: unknown,
): Promise<CapsuleMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    saveCapsuleDraftSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Review the draft fields before saving.",
    );
  }

  const data = parsed.data;

  try {
    const result =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const capsule =
            await requireOwnedCapsule(
              transaction,
              teacher.id,
              data.capsuleId,
              data.revision,
            );

          const version =
            capsule.versions.find(
              (item) =>
                item.id ===
                  data.capsuleVersionId &&
                item.status === "DRAFT",
            );

          if (!version) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "Only an active draft can be edited.",
            );
          }

          await assertResourceAssetReferences(
            transaction,
            teacher.id,
            data.resources,
          );

          await validatePackMemberships(
            transaction,
            teacher.id,
            data.contentPackIds,
            capsule.id,
          );

          await transaction.learningResource.deleteMany({
            where: {
              capsuleVersionId: version.id,
            },
          });

          await transaction.capsuleVersion.update({
            where: {
              id: version.id,
            },

            data: {
              title: data.title,

              description:
                data.description || null,

              metadata: data.metadata,

              resources: {
                create:
                  createResourceRows(
                    data.resources,
                  ),
              },
            },
          });

          await transaction.contentPackMembership.deleteMany({
            where: {
              capsuleId: capsule.id,

              contentPackId: {
                notIn: data.contentPackIds,
              },
            },
          });

          if (data.contentPackIds.length > 0) {
            await transaction.contentPackMembership.createMany({
              data:
                data.contentPackIds.map(
                  (contentPackId) => ({
                    capsuleId: capsule.id,
                    contentPackId,
                  }),
                ),

              skipDuplicates: true,
            });
          }

          const updated =
            await incrementCapsuleRevision(
              transaction,
              capsule.id,
            );

          return {
            capsuleId: capsule.id,

            capsuleVersionId: version.id,

            revision: updated.revision,

            versionNumber:
              version.versionNumber,
          };
        },
      );

    return contentSuccess(result);
  } catch (error) {
    return normalizeContentMutationError<
      CapsuleMutationData
    >(error);
  }
}

export async function openNewCapsuleVersion(
  input: unknown,
): Promise<CapsuleMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    createCapsuleVersionSchema.safeParse(input);

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid capsule version request.",
    );
  }

  const data = parsed.data;

  try {
    const result =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const capsule =
            await requireOwnedCapsule(
              transaction,
              teacher.id,
              data.capsuleId,
              data.revision,
            );

          if (
            capsule.status !== "PUBLISHED"
          ) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "The capsule must be published first.",
            );
          }

          if (
            capsule.versions.some(
              (version) =>
                version.status === "DRAFT",
            )
          ) {
            throw new ContentServiceError(
              "CONFLICT",
              "An active draft already exists.",
            );
          }

          const sourceVersion =
            capsule.versions.find(
              (version) =>
                version.status === "PUBLISHED",
            );

          if (
            !sourceVersion ||
            sourceVersion.id !==
              data.sourceVersionId
          ) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "A new draft must use the current published version.",
            );
          }

          const nextVersionNumber =
            getNextCapsuleVersionNumber(
              capsule.versions,
            );

          if (nextVersionNumber === null) {
            throw new ContentServiceError(
              "LIMIT_EXCEEDED",
              "A new version cannot be created.",
            );
          }

          const storedResources =
            await transaction.learningResource.findMany({
              where: {
                capsuleVersionId:
                  sourceVersion.id,
              },

              orderBy: {
                position: "asc",
              },
            });

          const resources =
            storedResources.map(
              parseStoredResource,
            );

          await assertResourceAssetReferences(
            transaction,
            teacher.id,
            resources,
          );

          const memberships =
            await transaction.contentPackMembership.findMany({
              where: {
                capsuleId: capsule.id,
              },

              select: {
                contentPackId: true,
              },
            });

          const draft =
            createCapsuleDraftSchema.safeParse({
              title: sourceVersion.title,

              description:
                sourceVersion.description,

              metadata: sourceVersion.metadata,

              resources,

              contentPackIds:
                memberships.map(
                  (membership) =>
                    membership.contentPackId,
                ),
            });

          if (!draft.success) {
            throw new ContentServiceError(
              "INVALID_INPUT",
              "The source version cannot be copied.",
            );
          }

          await validatePackMemberships(
            transaction,
            teacher.id,
            draft.data.contentPackIds,
            capsule.id,
          );

          const version =
            await transaction.capsuleVersion.create({
              data: {
                capsuleId: capsule.id,

                versionNumber:
                  nextVersionNumber,

                title: draft.data.title,

                description:
                  draft.data.description || null,

                status: "DRAFT",

                metadata: draft.data.metadata,

                resources: {
                  create:
                    createResourceRows(
                      draft.data.resources,
                    ),
                },
              },
            });

          const updated =
            await incrementCapsuleRevision(
              transaction,
              capsule.id,
            );

          return {
            capsuleId: capsule.id,

            capsuleVersionId: version.id,

            revision: updated.revision,

            versionNumber:
              version.versionNumber,
          };
        },
      );

    return contentSuccess(result);
  } catch (error) {
    return normalizeContentMutationError<
      CapsuleMutationData
    >(error);
  }
}

export async function publishCapsuleVersion(
  input: unknown,
): Promise<CapsuleMutationResult> {
  const teacher = await requireTeacher();

  const parsed =
    publishCapsuleVersionSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid publication request.",
    );
  }

  const data = parsed.data;

  try {
    const result =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const capsule =
            await requireOwnedCapsule(
              transaction,
              teacher.id,
              data.capsuleId,
              data.revision,
            );

          const version =
            capsule.versions.find(
              (item) =>
                item.id ===
                  data.capsuleVersionId &&
                item.status === "DRAFT",
            );

          if (!version) {
            throw new ContentServiceError(
              "INVALID_STATUS",
              "Only an active draft can be published.",
            );
          }

          const storedResources =
            await transaction.learningResource.findMany({
              where: {
                capsuleVersionId: version.id,
              },

              orderBy: {
                position: "asc",
              },
            });

          if (storedResources.length === 0) {
            throw new ContentServiceError(
              "PUBLICATION_NOT_READY",
              "Add at least one learning resource.",
            );
          }

          const resources =
            storedResources.map(
              parseStoredResource,
            );

          const memberships =
            await transaction.contentPackMembership.findMany({
              where: {
                capsuleId: capsule.id,
              },

              select: {
                contentPackId: true,
              },
            });

          const draft =
            createCapsuleDraftSchema.safeParse({
              title: version.title,

              description:
                version.description,

              metadata: version.metadata,

              resources,

              contentPackIds:
                memberships.map(
                  (membership) =>
                    membership.contentPackId,
                ),
            });

          if (!draft.success) {
            throw new ContentServiceError(
              "PUBLICATION_NOT_READY",
              "Review the draft content and metadata.",
            );
          }

          await assertResourceAssetReferences(
            transaction,
            teacher.id,
            draft.data.resources,
          );

          await validatePackMemberships(
            transaction,
            teacher.id,
            draft.data.contentPackIds,
            capsule.id,
          );

          await transaction.capsuleVersion.update({
            where: {
              id: version.id,
            },

            data: {
              status: "PUBLISHED",
              publishedAt: new Date(),
            },
          });

          const updated =
            await transaction.learningCapsule.update({
              where: {
                id: capsule.id,
              },

              data: {
                status: "PUBLISHED",

                revision: {
                  increment: 1,
                },
              },
            });

          return {
            capsuleId: capsule.id,

            capsuleVersionId: version.id,

            revision: updated.revision,

            versionNumber:
              version.versionNumber,
          };
        },
      );

    return contentSuccess(result);
  } catch (error) {
    return normalizeContentMutationError<
      CapsuleMutationData
    >(error);
  }
}

export async function archiveLearningCapsule(
  input: unknown,
): Promise<
  ContentMutationResult<{
    capsuleId: string;
    revision: number;
  }>
> {
  const teacher = await requireTeacher();

  const parsed =
    archiveLearningCapsuleSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return contentFailure(
      "INVALID_INPUT",
      "Invalid archive request.",
    );
  }

  const data = parsed.data;

  try {
    const result =
      await runContentTransaction(
        teacher.id,

        async (transaction) => {
          const capsule =
            await requireOwnedCapsule(
              transaction,
              teacher.id,
              data.capsuleId,
              data.revision,
            );

          await transaction.capsuleVersion.updateMany({
            where: {
              capsuleId: capsule.id,
              status: "DRAFT",
            },

            data: {
              status: "ARCHIVED",
            },
          });

          const updated =
            await transaction.learningCapsule.update({
              where: {
                id: capsule.id,
              },

              data: {
                status: "ARCHIVED",

                revision: {
                  increment: 1,
                },
              },
            });

          return {
            capsuleId: updated.id,
            revision: updated.revision,
          };
        },
      );

    return contentSuccess(result);
  } catch (error) {
    return normalizeContentMutationError<{
      capsuleId: string;
      revision: number;
    }>(error);
  }
}
