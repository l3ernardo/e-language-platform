
import type {
  ContentOwnerType,
  ResourceType,
} from "./content-types";

import type {
  AssetStatus,
} from "@/lib/storage/storage-types";

import {
  isManagedAssetResourceType,
} from "./asset-domain";

export type AssetReferenceCandidate = {
  id: string;
  ownerType: ContentOwnerType;
  ownerId: string;
  resourceType: ResourceType;
  status: AssetStatus;
  storageProvider: string;
};

export type RequestedAssetReference = {
  assetId: string;
  resourceType: ResourceType;
};

export type AssetSelectionOption = {
  id: string;
  originalFilename: string;
  resourceType: ResourceType;
  contentType: string;
  sizeBytes: number;
};

export function canUseAssetReference(
  candidate: AssetReferenceCandidate,
  teacherId: string,
  reference: RequestedAssetReference,
  developmentAssetsEnabled: boolean,
): boolean {
  return (
    developmentAssetsEnabled &&
    candidate.id === reference.assetId &&
    candidate.ownerType === "TEACHER" &&
    candidate.ownerId === teacherId &&
    candidate.status === "READY" &&
    candidate.storageProvider === "local" &&
    isManagedAssetResourceType(
      candidate.resourceType,
    ) &&
    candidate.resourceType ===
      reference.resourceType
  );
}

export function validateAssetReferences(
  references:
    readonly RequestedAssetReference[],

  candidates:
    readonly AssetReferenceCandidate[],

  teacherId: string,

  developmentAssetsEnabled: boolean,
): boolean {
  const assetsById = new Map(
    candidates.map(
      (candidate) => [
        candidate.id,
        candidate,
      ],
    ),
  );

  return references.every((reference) => {
    const candidate =
      assetsById.get(reference.assetId);

    return (
      candidate !== undefined &&
      canUseAssetReference(
        candidate,
        teacherId,
        reference,
        developmentAssetsEnabled,
      )
    );
  });
}

export function filterSelectableAssets(
  assets: readonly AssetSelectionOption[],
  resourceType: ResourceType,
): AssetSelectionOption[] {
  if (
    !isManagedAssetResourceType(
      resourceType,
    )
  ) {
    return [];
  }

  return assets.filter(
    (asset) =>
      asset.resourceType === resourceType,
  );
}

export function getAssetDownloadUrl(
  assetId: string,
): string {
  return (
    "/api/teacher/content/assets/" +
    encodeURIComponent(assetId)
  );
}
