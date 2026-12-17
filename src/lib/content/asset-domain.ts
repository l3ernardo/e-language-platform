
import type {
  ContentOwnership,
  ResourceType,
} from "./content-types";

import type {
  AssetStatus,
  StorageChecksum,
  StorageObjectKey,
  StorageObjectMetadata,
} from "@/lib/storage/storage-types";

/**
 * Managed files support these resource types.
 *
 * Native text and external resources do not
 * require managed binary storage.
 */
export const MANAGED_ASSET_RESOURCE_TYPES = [
  "DOCUMENT",
  "IMAGE",
  "AUDIO",
  "PRESENTATION",
  "INTERACTIVE_HTML",
] as const;

export type ManagedAssetResourceType =
  (typeof MANAGED_ASSET_RESOURCE_TYPES)[number];

export type ManagedAsset = {
  id: string;

  ownership: ContentOwnership;

  storageProvider: string;

  storageKey: StorageObjectKey;

  originalFilename: string;

  resourceType: ManagedAssetResourceType;

  contentType: string;

  sizeBytes: number;

  checksum: StorageChecksum;

  status: AssetStatus;

  revision: number;

  createdAt: Date;

  updatedAt: Date;
};

const assetTransitions: Record<
  AssetStatus,
  readonly AssetStatus[]
> = {
  PENDING: ["READY", "FAILED"],
  READY: ["DELETING"],
  FAILED: ["DELETING"],
  DELETING: ["DELETED"],
  DELETED: [],
};

/**
 * Storage keys are generated from canonical
 * server-generated UUID v4 asset identifiers.
 *
 * Original filenames, teacher names and other
 * personal information must not become keys.
 */
const assetIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const storageKeyPrefix = "content/assets/";

export function isManagedAssetResourceType(
  type: ResourceType,
): type is ManagedAssetResourceType {
  return MANAGED_ASSET_RESOURCE_TYPES.some(
    (allowedType) => allowedType === type,
  );
}

export function canTransitionAssetStatus(
  current: AssetStatus,
  next: AssetStatus,
): boolean {
  return assetTransitions[current].includes(
    next,
  );
}

export function isValidAssetSize(
  sizeBytes: number,
): boolean {
  return (
    Number.isSafeInteger(sizeBytes) &&
    sizeBytes > 0
  );
}

/**
 * Checks a normalized SHA-256 hexadecimal digest.
 *
 * This validates the representation only.
 * Actual file integrity requires hashing the
 * binary contents.
 */
export function isValidAssetChecksum(
  checksum: StorageChecksum,
): boolean {
  return (
    checksum.algorithm === "SHA256" &&
    /^[0-9a-f]{64}$/.test(checksum.value)
  );
}

export function createAssetStorageKey(
  assetId: string,
): StorageObjectKey {
  if (!assetIdPattern.test(assetId)) {
    throw new Error(
      "Invalid managed asset identifier.",
    );
  }

  return `${storageKeyPrefix}${assetId}`;
}

export function isValidAssetStorageKey(
  key: string,
): boolean {
  if (!key.startsWith(storageKeyPrefix)) {
    return false;
  }

  const assetId = key.slice(
    storageKeyPrefix.length,
  );

  return assetIdPattern.test(assetId);
}

/**
 * Only verified, available assets may receive
 * new Learning Resource references.
 *
 * Ownership and access permission must be
 * enforced independently by the service layer.
 */
export function canReferenceManagedAsset(
  asset: Pick<
    ManagedAsset,
    "status" | "resourceType"
  >,
  resourceType: ResourceType,
): boolean {
  return (
    asset.status === "READY" &&
    isManagedAssetResourceType(resourceType) &&
    asset.resourceType === resourceType
  );
}

/**
 * An asset may enter deletion only when there
 * are no retained resource references.
 *
 * Reference checks and the transition to
 * DELETING must happen atomically.
 */
export function canBeginAssetDeletion(
  status: AssetStatus,
  referenceCount: number,
): boolean {
  if (
    !Number.isSafeInteger(referenceCount) ||
    referenceCount !== 0
  ) {
    return false;
  }

  return (
    status === "READY" ||
    status === "FAILED"
  );
}

/**
 * Checks whether provider-reported metadata
 * matches the expected asset record.
 *
 * Provider metadata must itself be based on
 * verified binary contents.
 */
export function matchesStoredAssetMetadata(
  asset: Pick<
    ManagedAsset,
    | "storageKey"
    | "contentType"
    | "sizeBytes"
    | "checksum"
  >,
  storedObject: StorageObjectMetadata,
): boolean {
  return (
    isValidAssetStorageKey(
      asset.storageKey,
    ) &&
    isValidAssetSize(asset.sizeBytes) &&
    isValidAssetChecksum(asset.checksum) &&
    isValidAssetChecksum(
      storedObject.checksum,
    ) &&
    asset.contentType.trim().length > 0 &&
    asset.storageKey === storedObject.key &&
    asset.contentType ===
      storedObject.contentType &&
    asset.sizeBytes ===
      storedObject.sizeBytes &&
    asset.checksum.algorithm ===
      storedObject.checksum.algorithm &&
    asset.checksum.value ===
      storedObject.checksum.value
  );
}

/**
 * Finalization requires a pending asset and
 * a matching verified storage object.
 */
export function canFinalizeManagedAsset(
  asset: Pick<
    ManagedAsset,
    | "status"
    | "storageKey"
    | "contentType"
    | "sizeBytes"
    | "checksum"
  >,
  storedObject: StorageObjectMetadata,
): boolean {
  return (
    asset.status === "PENDING" &&
    matchesStoredAssetMetadata(
      asset,
      storedObject,
    )
  );
}
