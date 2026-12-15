
/**
 * Task 010 — Storage Foundation
 *
 * Provider-independent contracts for private
 * binary object storage.
 */

export const ASSET_STATUSES = [
  "PENDING",
  "READY",
  "FAILED",
  "DELETING",
  "DELETED",
] as const;

export type AssetStatus =
  (typeof ASSET_STATUSES)[number];

export type StorageObjectKey = string;

export type StorageChecksum = {
  algorithm: "SHA256";
  value: string;
};

/**
 * Streaming binary contract.
 *
 * Providers must not require the complete file
 * to be loaded into application memory.
 */
export type StorageBody =
  AsyncIterable<Uint8Array>;

export type StorageObjectMetadata = {
  key: StorageObjectKey;
  contentType: string;
  sizeBytes: number;
  checksum: StorageChecksum;
};

export type PutStorageObjectInput = {
  key: StorageObjectKey;

  body: StorageBody;

  contentType: string;

  expectedSizeBytes: number;

  expectedChecksum: StorageChecksum;
};

export type StoredObject = {
  metadata: StorageObjectMetadata;
};

export type OpenStorageObjectResult = {
  metadata: StorageObjectMetadata;

  body: StorageBody;
};

export const STORAGE_ERROR_CODES = [
  "NOT_FOUND",
  "ALREADY_EXISTS",
  "INVALID_KEY",
  "INVALID_SIZE",
  "CHECKSUM_MISMATCH",
  "ACCESS_DENIED",
  "PROVIDER_UNAVAILABLE",
  "UNKNOWN",
] as const;

export type StorageErrorCode =
  (typeof STORAGE_ERROR_CODES)[number];

export class StorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(
    code: StorageErrorCode,
    message: string,
  ) {
    super(message);

    this.name = "StorageError";
    this.code = code;
  }
}
