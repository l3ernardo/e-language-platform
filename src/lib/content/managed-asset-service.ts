
import {
  createHash,
  randomUUID,
} from "node:crypto";

import { prisma } from "@/lib/prisma";

import {
  getCurrentUser,
} from "@/lib/auth-authorization";

import {
  createConfiguredStorageProvider,
} from "@/lib/storage/storage-factory";

import {
  deleteManagedAssetSchema,
  managedAssetLookupSchema,
} from "@/lib/validations/asset.schema";

import {
  createAssetStorageKey,
  canFinalizeManagedAsset,
  canBeginAssetDeletion,
  matchesStoredAssetMetadata,
} from "./asset-domain";

import {
  assertDevelopmentAssetAccess,
  validateDevelopmentUpload,
  getDevelopmentAssetSizeLimit,
  MAX_TEACHER_STORAGE_BYTES,
  MAX_TEACHER_ASSETS,
} from "./asset-upload-policy";

import {
  ContentServiceError,
} from "./content-service-errors";

import {
  runContentTransaction,
} from "./content-transaction";

import type {
  StorageBody,
} from "@/lib/storage/storage-types";

async function requireAssetTeacher() {
  const user = await getCurrentUser();

  if (!user || user.role !== "TEACHER") {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Teacher access is required.",
    );
  }

  assertDevelopmentAssetAccess();

  return user;
}

function getAssetStorageProvider() {
  assertDevelopmentAssetAccess();

  const provider =
    createConfiguredStorageProvider();

  if (provider.name !== "local") {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Only development filesystem storage is enabled.",
    );
  }

  return provider;
}

function createBinaryBody(
  bytes: Uint8Array,
): StorageBody {
  return (
    async function* () {
      yield bytes;
    }
  )();
}

const publicAssetSelect = {
  id: true,
  originalFilename: true,
  resourceType: true,
  contentType: true,
  sizeBytes: true,
  status: true,
  revision: true,
  createdAt: true,
} as const;

export async function uploadManagedAsset(
  filename: string,
  declaredContentType: string,
  bytes: Uint8Array,
) {
  const teacher = await requireAssetTeacher();

  const policy =
    validateDevelopmentUpload(
      filename,
      declaredContentType,
      bytes,
    );

  const provider = getAssetStorageProvider();

  const id = randomUUID();

  const storageKey =
    createAssetStorageKey(id);

  const checksumSha256 =
    createHash("sha256")
      .update(bytes)
      .digest("hex");

  const asset =
    await runContentTransaction(
      teacher.id,

      async (transaction) => {
        const usage =
          await transaction.managedAsset.aggregate({
            where: {
              ownerType: "TEACHER",
              ownerId: teacher.id,
              status: {
                not: "DELETED",
              },
            },

            _sum: {
              sizeBytes: true,
            },

            _count: {
              _all: true,
            },
          });

        if (
          usage._count._all >= MAX_TEACHER_ASSETS ||
          (usage._sum.sizeBytes ?? 0) +
            bytes.byteLength >
            MAX_TEACHER_STORAGE_BYTES
        ) {
          throw new ContentServiceError(
            "LIMIT_EXCEEDED",
            "Your development asset storage limit has been reached.",
          );
        }

        return transaction.managedAsset.create({
          data: {
            id,
            ownerType: "TEACHER",
            ownerId: teacher.id,
            authorId: teacher.id,

            storageProvider: provider.name,
            storageKey,

            originalFilename: policy.filename,
            resourceType: policy.format.resourceType,
            contentType: policy.format.contentType,

            sizeBytes: bytes.byteLength,
            checksumSha256,

            status: "PENDING",
          },
        });
      },
    );

  try {
    const stored =
      await provider.putObject({
        key: asset.storageKey,

        body: createBinaryBody(bytes),

        contentType: asset.contentType,

        expectedSizeBytes: asset.sizeBytes,

        expectedChecksum: {
          algorithm: "SHA256",
          value: asset.checksumSha256,
        },
      });

    if (
      !canFinalizeManagedAsset(
        {
          status: asset.status,
          storageKey: asset.storageKey,
          contentType: asset.contentType,
          sizeBytes: asset.sizeBytes,
          checksum: {
            algorithm: "SHA256",
            value: asset.checksumSha256,
          },
        },
        stored.metadata,
      )
    ) {
      throw new ContentServiceError(
        "ASSET_NOT_READY",
        "Stored file integrity verification failed.",
      );
    }

    // READY currently means development storage
    // verification only, not malware clearance.
    return await runContentTransaction(
      teacher.id,

      async (transaction) => {
        const updated =
          await transaction.managedAsset.updateMany({
            where: {
              id: asset.id,
              ownerType: "TEACHER",
              ownerId: teacher.id,
              revision: asset.revision,
              status: "PENDING",
            },

            data: {
              status: "READY",
              revision: {
                increment: 1,
              },
            },
          });

        if (updated.count !== 1) {
          throw new ContentServiceError(
            "CONFLICT",
            "Asset state changed during upload.",
          );
        }

        return transaction.managedAsset.findUniqueOrThrow({
          where: {
            id: asset.id,
          },

          select: publicAssetSelect,
        });
      },
    );
  } catch (error) {
    // Keep the record for explicit cleanup.
    // Never blindly delete an object after an
    // ambiguous storage or database failure.

    try {
      await prisma.managedAsset.updateMany({
        where: {
          id: asset.id,
          ownerId: teacher.id,
          status: "PENDING",
          revision: asset.revision,
        },

        data: {
          status: "FAILED",
          revision: {
            increment: 1,
          },
        },
      });
    } catch {
      console.error(
        "[Managed Assets] Failed to record upload failure.",
      );
    }

    if (error instanceof ContentServiceError) {
      throw error;
    }

    throw new ContentServiceError(
      "INTERNAL_ERROR",
      "The file could not be stored.",
    );
  }
}

export async function associateTranscriptWithLesson(
  assetId: string,
  lessonBookingId: string,
) {
  const teacher = await requireAssetTeacher();

  return runContentTransaction(
    teacher.id,
    async (transaction) => {
      const booking = await transaction.lessonBooking.findFirst({
        where: {
          id: lessonBookingId,
          status: "CONFIRMED",
          lesson: {
            teacherId: teacher.id,
            kind: "INDIVIDUAL",
            endsAt: {
              lt: new Date(),
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!booking) {
        throw new ContentServiceError(
          "INVALID_INPUT",
          "The selected lesson is not eligible for transcript association.",
        );
      }

      const asset = await transaction.managedAsset.findFirst({
        where: {
          id: assetId,
          ownerType: "TEACHER",
          ownerId: teacher.id,
          resourceType: "DOCUMENT",
          status: "READY",
        },
        select: {
          id: true,
        },
      });

      if (!asset) {
        throw new ContentServiceError(
          "NOT_FOUND",
          "Transcript asset not found.",
        );
      }

      const existingAssociation =
        await transaction.lessonTranscript.findUnique({
          where: {
            assetId,
          },
          select: {
            id: true,
          },
        });

      if (existingAssociation) {
        throw new ContentServiceError(
          "CONFLICT",
          "This transcript is already associated with a lesson.",
        );
      }

      return transaction.lessonTranscript.create({
        data: {
          lessonBookingId: booking.id,
          assetId: asset.id,
        },
      });
    },
  );
}

export async function retrieveManagedAsset(
  assetId: string,
) {
  const teacher = await requireAssetTeacher();

  if (
    !managedAssetLookupSchema.safeParse({
      assetId,
    }).success
  ) {
    throw new ContentServiceError(
      "NOT_FOUND",
      "Asset not found.",
    );
  }

  const asset =
    await prisma.managedAsset.findFirst({
      where: {
        id: assetId,
        ownerType: "TEACHER",
        ownerId: teacher.id,
        status: "READY",
      },
    });

  if (!asset) {
    throw new ContentServiceError(
      "NOT_FOUND",
      "Asset not found.",
    );
  }

  const provider = getAssetStorageProvider();
  const maximumBytes = getDevelopmentAssetSizeLimit(asset.resourceType);

  if (
    provider.name !== asset.storageProvider ||
    asset.storageKey !==
      createAssetStorageKey(asset.id) ||
    asset.sizeBytes <= 0 ||
    asset.sizeBytes > maximumBytes
  ) {
    throw new ContentServiceError(
      "ASSET_NOT_READY",
      "Asset storage is unavailable.",
    );
  }

  const object =
    await provider.openObject(
      asset.storageKey,
    );

  const expected = {
    storageKey: asset.storageKey,
    contentType: asset.contentType,
    sizeBytes: asset.sizeBytes,
    checksum: {
      algorithm: "SHA256" as const,
      value: asset.checksumSha256,
    },
  };

  // Buffer bounded development files so integrity
  // is verified before HTTP response bytes are sent.

  const chunks: Buffer[] = [];
  const hash = createHash("sha256");

  let received = 0;

  const metadataMatches =
    matchesStoredAssetMetadata(
      expected,
      object.metadata,
    );

  for await (const chunk of object.body) {
    if (
      !metadataMatches ||
      !(chunk instanceof Uint8Array)
    ) {
      throw new ContentServiceError(
        "ASSET_NOT_READY",
        "Stored file metadata is invalid.",
      );
    }

    received += chunk.byteLength;

    if (
      received > asset.sizeBytes ||
      received > maximumBytes
    ) {
      throw new ContentServiceError(
        "ASSET_NOT_READY",
        "Stored file size is invalid.",
      );
    }

    hash.update(chunk);

    chunks.push(
      Buffer.from(chunk),
    );
  }

  if (
    !metadataMatches ||
    received !== asset.sizeBytes ||
    hash.digest("hex") !== asset.checksumSha256
  ) {
    throw new ContentServiceError(
      "ASSET_NOT_READY",
      "Stored file integrity verification failed.",
    );
  }

  return {
    filename: asset.originalFilename,
    bytes: Buffer.concat(chunks, received),
  };
}

export async function deleteManagedAsset(
  input: unknown,
) {
  const teacher = await requireAssetTeacher();

  const parsed =
    deleteManagedAssetSchema.safeParse(input);

  if (!parsed.success) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "Invalid asset deletion request.",
    );
  }

  const provider = getAssetStorageProvider();

  const { assetId, revision } = parsed.data;

  const asset =
    await runContentTransaction(
      teacher.id,

      async (transaction) => {
        const existing =
          await transaction.managedAsset.findFirst({
            where: {
              id: assetId,
              ownerType: "TEACHER",
              ownerId: teacher.id,
            },

            include: {
              _count: {
                select: {
                  resources: true,
                },
              },
            },
          });

        if (!existing) {
          throw new ContentServiceError(
            "NOT_FOUND",
            "Asset not found.",
          );
        }

        if (existing.revision !== revision) {
          throw new ContentServiceError(
            "CONFLICT",
            "Asset changed. Refresh and try again.",
          );
        }

        if (
          existing.storageProvider !== provider.name ||
          existing.storageKey !==
            createAssetStorageKey(existing.id)
        ) {
          throw new ContentServiceError(
            "ASSET_NOT_READY",
            "Asset storage is unavailable.",
          );
        }

        if (existing._count.resources !== 0) {
          throw new ContentServiceError(
            "INVALID_STATUS",
            "This asset is referenced by retained learning content.",
          );
        }

        // A failed deletion may be retried.
        if (existing.status === "DELETING") {
          return existing;
        }

        if (
          !canBeginAssetDeletion(
            existing.status,
            existing._count.resources,
          )
        ) {
          throw new ContentServiceError(
            "INVALID_STATUS",
            "The asset cannot be deleted in its current state.",
          );
        }

        return transaction.managedAsset.update({
          where: {
            id: existing.id,
          },

          data: {
            status: "DELETING",
            revision: {
              increment: 1,
            },
          },
        });
      },
    );

  // Do not hold a database transaction open
  // while performing filesystem operations.

  await provider.deleteObject(
    asset.storageKey,
  );

  await runContentTransaction(
    teacher.id,

    async (transaction) => {
      const updated =
        await transaction.managedAsset.updateMany({
          where: {
            id: asset.id,
            ownerId: teacher.id,
            status: "DELETING",
            revision: asset.revision,
          },

          data: {
            status: "DELETED",
            revision: {
              increment: 1,
            },
          },
        });

      if (updated.count !== 1) {
        throw new ContentServiceError(
          "CONFLICT",
          "Asset state changed. Refresh the asset library.",
        );
      }
    },
  );

  return {
    id: asset.id,
    status: "DELETED" as const,
  };
}
