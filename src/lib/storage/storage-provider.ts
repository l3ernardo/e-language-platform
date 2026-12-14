
import type {
  OpenStorageObjectResult,
  PutStorageObjectInput,
  StorageObjectKey,
  StorageObjectMetadata,
  StoredObject,
} from "./storage-types";

/**
 * Private storage provider contract.
 *
 * This interface is intentionally independent
 * of application users, students, content
 * ownership and Prisma persistence.
 *
 * Authorization must be enforced by the
 * application before calling a provider.
 */
export interface StorageProvider {
  /**
   * Stable internal identifier for the provider.
   */
  readonly name: string;

  /**
   * Creates a new private storage object.
   *
   * Requirements:
   *
   * - Never overwrite an existing object.
   * - Validate the expected content length.
   * - Validate the expected SHA-256 checksum.
   * - Do not expose partially written objects.
   * - Return normalized storage metadata.
   * - Throw StorageError on failure.
   *
   * Creation must be atomic with respect to
   * other attempts to create the same key.
   */
  putObject(
    input: PutStorageObjectInput,
  ): Promise<StoredObject>;

  /**
   * Retrieves metadata without returning
   * the binary content.
   *
   * Returns null when the object does not exist.
   * Provider failures must throw StorageError.
   */
  getObjectMetadata(
    key: StorageObjectKey,
  ): Promise<StorageObjectMetadata | null>;

  /**
   * Opens an existing private object for reading.
   *
   * Must not return a public storage URL.
   *
   * Missing objects must produce a
   * NOT_FOUND StorageError.
   *
   * Provider failures during streaming must
   * also be surfaced to the caller.
   */
  openObject(
    key: StorageObjectKey,
  ): Promise<OpenStorageObjectResult>;

  /**
   * Permanently removes an object.
   *
   * Deleting an already missing object
   * must be treated as success.
   *
   * Authorization, reference checks and
   * deletion coordination are responsibilities
   * of the application service layer.
   */
  deleteObject(
    key: StorageObjectKey,
  ): Promise<void>;
}
