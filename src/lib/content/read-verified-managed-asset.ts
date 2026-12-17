import { createHash } from "node:crypto";
import { createConfiguredStorageProvider } from "@/lib/storage/storage-factory";
import { createAssetStorageKey, matchesStoredAssetMetadata } from "./asset-domain";
import { assertDevelopmentAssetAccess, getDevelopmentAssetSizeLimit } from "./asset-upload-policy";
import { ContentServiceError } from "./content-service-errors";

/** Internal storage operation. Callers must authorize the asset before calling. */
export async function readVerifiedManagedAsset(asset: {
  id: string; storageProvider: string; storageKey: string; resourceType: string;
  sizeBytes: number; contentType: string; checksumSha256: string; originalFilename: string;
}) {
  assertDevelopmentAssetAccess();
  const provider = createConfiguredStorageProvider();
  if (provider.name !== "local") throw new ContentServiceError("FORBIDDEN", "Only development filesystem storage is enabled.");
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
