
import type {
  ContentTransaction,
} from "./content-transaction";

import type {
  LearningResourceInput,
} from "@/lib/validations/content.schema";

import type {
  RequestedAssetReference,
} from "./asset-reference-policy";

import {
  validateAssetReferences,
} from "./asset-reference-policy";

import {
  isDevelopmentAssetAccessEnabled,
} from "./asset-upload-policy";

import {
  ContentServiceError,
} from "./content-service-errors";

export async function assertAssetReferences(
  transaction: ContentTransaction,

  teacherId: string,

  references:
    readonly RequestedAssetReference[],
): Promise<void> {
  if (references.length === 0) {
    return;
  }

  if (!isDevelopmentAssetAccessEnabled()) {
    throw new ContentServiceError(
      "ASSET_NOT_READY",
      "Managed file resources are not enabled.",
    );
  }

  const assetIds = [
    ...new Set(
      references.map(
        (reference) => reference.assetId,
      ),
    ),
  ];

  const assets =
    await transaction.managedAsset.findMany({
      where: {
        id: {
          in: assetIds,
        },

        ownerType: "TEACHER",

        ownerId: teacherId,
      },

      select: {
        id: true,
        ownerType: true,
        ownerId: true,
        status: true,
        resourceType: true,
        storageProvider: true,
      },
    });

  if (
    !validateAssetReferences(
      references,
      assets,
      teacherId,
      true,
    )
  ) {
    throw new ContentServiceError(
      "ASSET_NOT_READY",
      "One or more managed files are unavailable or do not match their resource type.",
    );
  }
}

export async function assertResourceAssetReferences(
  transaction: ContentTransaction,

  teacherId: string,

  resources:
    readonly LearningResourceInput[],
): Promise<void> {
  const references:
    RequestedAssetReference[] = [];

  for (const resource of resources) {
    if (resource.source === "FILE") {
      references.push({
        assetId: resource.assetId,
        resourceType: resource.type,
      });
    }
  }

  await assertAssetReferences(
    transaction,
    teacherId,
    references,
  );
}
