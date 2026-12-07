
import { prisma } from "@/lib/prisma";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  contentEntityIdSchema,
} from "@/lib/validations/content-draft.schema";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

import {
  learningResourceSchema,
} from "@/lib/validations/content.schema";

import type {
  CapsuleCatalogItem,
} from "./content-catalog";

import type {
  CapsuleEditorState,
  EditorResource,
} from "./capsule-editor";

import type {
  ResourceType,
} from "./content-types";

import {
  buildContentPackCatalog,
} from "./content-pack-catalog";

export async function getContentLibraryCatalog() {
  const teacher = await requireTeacher();

  const capsules =
    await prisma.learningCapsule.findMany({
      where: {
        ownerType: "TEACHER",
        ownerId: teacher.id,
      },

      select: {
        id: true,

        status: true,

        revision: true,

        versions: {
          orderBy: {
            versionNumber: "desc",
          },

          select: {
            id: true,

            versionNumber: true,

            title: true,

            description: true,

            status: true,

            metadata: true,

            resources: {
              select: {
                type: true,
              },
            },
          },
        },

        memberships: {
          where: {
            contentPack: {
              ownerType: "TEACHER",
              ownerId: teacher.id,
            },
          },

          select: {
            contentPack: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },

      orderBy: [
        { updatedAt: "desc" },
        { id: "asc" },
      ],
    });

  const result: CapsuleCatalogItem[] = [];

  for (const capsule of capsules) {
    const publishedVersion =
      capsule.versions.find(
        (version) =>
          version.status === "PUBLISHED",
      );

    const draftVersion =
      capsule.versions.find(
        (version) =>
          version.status === "DRAFT",
      );

    const visibleVersion =
      capsule.status === "PUBLISHED"
        ? publishedVersion
        : capsule.status === "DRAFT"
          ? draftVersion
          : capsule.versions[0];

    if (!visibleVersion) {
      throw new Error(
        "Inconsistent capsule version state.",
      );
    }

    const metadata =
      pedagogicalMetadataSchema.parse(
        visibleVersion.metadata,
      );

    const resourceTypes = [
      ...new Set<ResourceType>(
        visibleVersion.resources.map(
          (resource) => resource.type,
        ),
      ),
    ];

    result.push({
      id: capsule.id,

      versionId: visibleVersion.id,

      versionNumber:
        visibleVersion.versionNumber,

      title: visibleVersion.title,

      description:
        visibleVersion.description,

      status: capsule.status,

      metadata,

      contentPackIds:
        capsule.memberships.map(
          (membership) =>
            membership.contentPack.id,
        ),

      contentPackTitles:
        capsule.memberships.map(
          (membership) =>
            membership.contentPack.title,
        ),

      resourceTypes,

      resourceCount:
        visibleVersion.resources.length,

      hasActiveDraft:
        draftVersion !== undefined,
    });
  }

  return result;
}

export async function getContentPackOptions(
  includeArchived = false,
) {
  const teacher = await requireTeacher();

  return prisma.contentPack.findMany({
    where: {
      ownerType: "TEACHER",

      ownerId: teacher.id,

      ...(includeArchived
        ? {}
        : {
            status: {
              not: "ARCHIVED" as const,
            },
          }),
    },

    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      revision: true,
    },

    orderBy: [
      { title: "asc" },
      { id: "asc" },
    ],
  });
}

export async function getContentPacksCatalog() {
  const [packs, capsules] =
    await Promise.all([
      getContentPackOptions(true),
      getContentLibraryCatalog(),
    ]);

  const catalog =
    buildContentPackCatalog(
      packs,
      capsules,
    );

  return catalog.map((item) => {
    const pack = packs.find(
      (entry) => entry.id === item.id,
    );

    if (!pack) {
      throw new Error(
        "Inconsistent Content Pack state.",
      );
    }

    return {
      ...item,

      status: pack.status,

      revision: pack.revision,
    };
  });
}

export async function getContentPackDetails(
  contentPackId: string,
) {
  const teacher = await requireTeacher();

  if (
    !contentEntityIdSchema.safeParse(
      contentPackId,
    ).success
  ) {
    return null;
  }

  const pack =
    await prisma.contentPack.findFirst({
      where: {
        id: contentPackId,

        ownerType: "TEACHER",

        ownerId: teacher.id,
      },

      select: {
        id: true,

        title: true,

        description: true,

        status: true,

        revision: true,

        createdAt: true,

        updatedAt: true,
      },
    });

  if (!pack) {
    return null;
  }

  const capsules =
    await getContentLibraryCatalog();

  return {
    ...pack,

    capsules: capsules.filter(
      (capsule) =>
        capsule.contentPackIds.includes(
          pack.id,
        ),
    ),
  };
}

export async function getCapsuleEditorData(
  capsuleId: string,

  requestedVersionId?: string,
) {
  const teacher = await requireTeacher();

  if (
    !contentEntityIdSchema.safeParse(
      capsuleId,
    ).success
  ) {
    return null;
  }

  if (
    requestedVersionId !== undefined &&
    !contentEntityIdSchema.safeParse(
      requestedVersionId,
    ).success
  ) {
    return null;
  }

  const capsule =
    await prisma.learningCapsule.findFirst({
      where: {
        id: capsuleId,

        ownerType: "TEACHER",

        ownerId: teacher.id,
      },

      include: {
        versions: {
          orderBy: {
            versionNumber: "desc",
          },

          include: {
            resources: {
              orderBy: {
                position: "asc",
              },
            },
          },
        },

        memberships: {
          where: {
            contentPack: {
              ownerType: "TEACHER",

              ownerId: teacher.id,
            },
          },

          select: {
            contentPackId: true,
          },
        },
      },
    });

  if (!capsule) {
    return null;
  }

  const activeDraft =
    capsule.versions.find(
      (version) =>
        version.status === "DRAFT",
    );

  const currentPublished =
    capsule.versions.find(
      (version) =>
        version.status === "PUBLISHED",
    );

  const version =
    requestedVersionId
      ? capsule.versions.find(
          (item) =>
            item.id === requestedVersionId,
        )
      : activeDraft ??
        currentPublished ??
        capsule.versions[0];

  if (!version) {
    return null;
  }

  const resources: EditorResource[] =
    version.resources.map(
      (resource) => {
        const base = {
          title: resource.title,

          description:
            resource.description,

          type: resource.type,

          source: resource.source,

          position: resource.position,

          allowDownload:
            resource.allowDownload,
        };

        const payload =
          resource.source === "NATIVE"
            ? {
                ...base,
                text: resource.text,
              }
            : resource.source === "EXTERNAL"
              ? {
                  ...base,
                  url: resource.url,
                }
              : {
                  ...base,
                  assetId: resource.assetId,
                };

        return {
          id: resource.id,

          resource:
            learningResourceSchema.parse(
              payload,
            ),
        };
      },
    );

  const initialState: CapsuleEditorState = {
    title: version.title,

    description:
      version.description ?? "",

    contentPackIds:
      capsule.memberships.map(
        (membership) =>
          membership.contentPackId,
      ),

    metadata:
      pedagogicalMetadataSchema.parse(
        version.metadata,
      ),

    resources,
  };

  return {
    capsuleId: capsule.id,

    capsuleVersionId: version.id,

    revision: capsule.revision,

    capsuleStatus: capsule.status,

    versionStatus: version.status,

    versionNumber:
      version.versionNumber,

    hasActiveDraft:
      activeDraft !== undefined,

    currentPublishedVersionId:
      currentPublished?.id ?? null,

    initialState,

    versions:
      capsule.versions.map((item) => ({
        id: item.id,

        versionNumber:
          item.versionNumber,

        title: item.title,

        status: item.status,

        publishedAt:
          item.publishedAt,

        createdAt:
          item.createdAt,
      })),
  };
}

export async function getManagedAssetCatalog() {
  const teacher = await requireTeacher();

  return prisma.managedAsset.findMany({
    where: {
      ownerType: "TEACHER",

      ownerId: teacher.id,

      status: {
        not: "DELETED",
      },
    },

    select: {
      id: true,

      originalFilename: true,

      resourceType: true,

      contentType: true,

      sizeBytes: true,

      status: true,

      revision: true,

      createdAt: true,

      updatedAt: true,

      _count: {
        select: {
          resources: true,
        },
      },
    },

    orderBy: [
      { createdAt: "desc" },
      { id: "asc" },
    ],
  });
}
