
import { createHash } from "node:crypto";

import {
  createReadStream,
} from "node:fs";

import {
  lstat,
  mkdir,
  mkdtemp,
  open,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";

import path from "node:path";

import {
  isValidAssetChecksum,
  isValidAssetSize,
  isValidAssetStorageKey,
} from "@/lib/content/asset-domain";

import type {
  StorageProvider,
} from "./storage-provider";

import {
  StorageError,
} from "./storage-types";

import type {
  OpenStorageObjectResult,
  PutStorageObjectInput,
  StorageBody,
  StorageErrorCode,
  StorageObjectKey,
  StorageObjectMetadata,
  StoredObject,
} from "./storage-types";

const OBJECT_FILENAME = "object.bin";

const METADATA_FILENAME = "metadata.json";

function getErrorCode(
  error: unknown,
): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

function normalizeStorageError(
  error: unknown,
): StorageError {
  if (error instanceof StorageError) {
    return error;
  }

  const code = getErrorCode(error);

  const mappings: Record<
    string,
    StorageErrorCode
  > = {
    ENOENT: "NOT_FOUND",
    EEXIST: "ALREADY_EXISTS",
    ENOTEMPTY: "ALREADY_EXISTS",
    EACCES: "ACCESS_DENIED",
    EPERM: "ACCESS_DENIED",
    ENOSPC: "PROVIDER_UNAVAILABLE",
    EIO: "PROVIDER_UNAVAILABLE",
    EBUSY: "PROVIDER_UNAVAILABLE",
    EMFILE: "PROVIDER_UNAVAILABLE",
    ENFILE: "PROVIDER_UNAVAILABLE",
    EROFS: "PROVIDER_UNAVAILABLE",
  };

  return new StorageError(
    mappings[code ?? ""] ?? "UNKNOWN",
    "The local storage operation failed.",
  );
}

function isValidContentType(
  value: string,
): boolean {
  return (
    value.length <= 200 &&
    /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/u
      .test(value)
  );
}

function isPathInside(
  root: string,
  candidate: string,
): boolean {
  const relative = path.relative(
    root,
    candidate,
  );

  return (
    relative !== ".." &&
    !relative.startsWith(
      `..${path.sep}`,
    ) &&
    !path.isAbsolute(relative)
  );
}

/**
 * Local storage for development and testing.
 *
 * The root directory must be private and writable
 * only by trusted application/OS identities.
 *
 * Do not use this provider as production object
 * storage or expose its root through a web server.
 */
export class LocalStorageProvider
  implements StorageProvider
{
  readonly name = "local";

  private readonly rootDirectory: string;

  constructor(rootDirectory: string) {
    if (rootDirectory.trim().length === 0) {
      throw new Error(
        "A local storage directory is required.",
      );
    }

    this.rootDirectory =
      path.resolve(rootDirectory);

    if (
      this.rootDirectory ===
      path.parse(this.rootDirectory).root
    ) {
      throw new Error(
        "The filesystem root cannot be used as storage.",
      );
    }

    const publicDirectory = path.resolve(
      process.cwd(),
      "public",
    );

    if (
      isPathInside(
        publicDirectory,
        this.rootDirectory,
      )
    ) {
      throw new Error(
        "Local storage must not be inside the public directory.",
      );
    }
  }

  private resolveObjectDirectory(
    key: StorageObjectKey,
  ): string {
    if (!isValidAssetStorageKey(key)) {
      throw new StorageError(
        "INVALID_KEY",
        "The storage object key is invalid.",
      );
    }

    const directory = path.resolve(
      this.rootDirectory,
      ...key.split("/"),
    );

    if (
      !isPathInside(
        this.rootDirectory,
        directory,
      )
    ) {
      throw new StorageError(
        "INVALID_KEY",
        "The storage object key is invalid.",
      );
    }

    return directory;
  }

  private async objectExists(
    directory: string,
  ): Promise<boolean> {
    try {
      await lstat(directory);

      return true;
    } catch (error) {
      if (getErrorCode(error) === "ENOENT") {
        return false;
      }

      throw normalizeStorageError(error);
    }
  }

  private validatePutInput(
    input: PutStorageObjectInput,
  ): void {
    if (
      !isValidAssetSize(
        input.expectedSizeBytes,
      )
    ) {
      throw new StorageError(
        "INVALID_SIZE",
        "The expected object size is invalid.",
      );
    }

    if (
      !isValidAssetChecksum(
        input.expectedChecksum,
      )
    ) {
      throw new StorageError(
        "CHECKSUM_MISMATCH",
        "The expected checksum is invalid.",
      );
    }

    if (
      !isValidContentType(input.contentType)
    ) {
      throw new StorageError(
        "UNKNOWN",
        "The object content type is invalid.",
      );
    }
  }

  async putObject(
    input: PutStorageObjectInput,
  ): Promise<StoredObject> {
    const objectDirectory =
      this.resolveObjectDirectory(
        input.key,
      );

    this.validatePutInput(input);

    const parentDirectory = path.dirname(
      objectDirectory,
    );

    let temporaryDirectory:
      string | null = null;

    try {
      await mkdir(parentDirectory, {
        recursive: true,
        mode: 0o700,
      });

      if (
        await this.objectExists(
          objectDirectory,
        )
      ) {
        throw new StorageError(
          "ALREADY_EXISTS",
          "The storage object already exists.",
        );
      }

      temporaryDirectory = await mkdtemp(
        path.join(
          parentDirectory,
          ".upload-",
        ),
      );

      const objectPath = path.join(
        temporaryDirectory,
        OBJECT_FILENAME,
      );

      const file = await open(
        objectPath,
        "wx",
        0o600,
      );

      const hash = createHash("sha256");

      let sizeBytes = 0;

      try {
        for await (
          const chunk of input.body
        ) {
          if (!(chunk instanceof Uint8Array)) {
            throw new StorageError(
              "UNKNOWN",
              "The storage body must contain binary data.",
            );
          }

          if (
            chunk.byteLength >
            input.expectedSizeBytes - sizeBytes
          ) {
            throw new StorageError(
              "INVALID_SIZE",
              "The uploaded object exceeds its expected size.",
            );
          }

          // Ensure all bytes are written even if
          // the filesystem performs a partial write.
          let offset = 0;

          while (offset < chunk.byteLength) {
            const result = await file.write(
              chunk,
              offset,
              chunk.byteLength - offset,
              null,
            );

            if (result.bytesWritten <= 0) {
              throw new StorageError(
                "PROVIDER_UNAVAILABLE",
                "The object could not be written.",
              );
            }

            offset += result.bytesWritten;
          }

          hash.update(chunk);

          sizeBytes += chunk.byteLength;
        }

        if (
          sizeBytes !== input.expectedSizeBytes
        ) {
          throw new StorageError(
            "INVALID_SIZE",
            "The uploaded object size does not match its expected size.",
          );
        }

        await file.sync();
      } finally {
        await file.close();
      }

      const checksumValue =
        hash.digest("hex");

      if (
        checksumValue !==
        input.expectedChecksum.value
      ) {
        throw new StorageError(
          "CHECKSUM_MISMATCH",
          "The uploaded object failed integrity verification.",
        );
      }

      const metadata:
        StorageObjectMetadata = {
          key: input.key,

          contentType: input.contentType,

          sizeBytes,

          checksum: {
            algorithm: "SHA256",
            value: checksumValue,
          },
        };

      await writeFile(
        path.join(
          temporaryDirectory,
          METADATA_FILENAME,
        ),
        JSON.stringify(
          metadata,
          null,
          2,
        ),
        {
          encoding: "utf8",
          flag: "wx",
          mode: 0o600,
        },
      );

      /**
       * Publish the complete, non-empty directory.
       *
       * The temporary and final directories share
       * the same parent/filesystem.
       *
       * Concurrent valid publications for the same
       * key cannot replace a non-empty destination
       * directory on supported local filesystems.
       */
      try {
        await rename(
          temporaryDirectory,
          objectDirectory,
        );
      } catch (error) {
        if (
          await this.objectExists(
            objectDirectory,
          )
        ) {
          throw new StorageError(
            "ALREADY_EXISTS",
            "The storage object already exists.",
          );
        }

        throw error;
      }

      temporaryDirectory = null;

      return { metadata };
    } catch (error) {
      throw normalizeStorageError(error);
    } finally {
      if (temporaryDirectory !== null) {
        // Best-effort cleanup must not replace
        // the original upload error.
        await rm(temporaryDirectory, {
          recursive: true,
          force: true,
        }).catch(() => undefined);
      }
    }
  }

  async getObjectMetadata(
    key: StorageObjectKey,
  ): Promise<StorageObjectMetadata | null> {
    const directory =
      this.resolveObjectDirectory(key);

    try {
      let directoryInfo;

      try {
        directoryInfo = await lstat(directory);
      } catch (error) {
        if (getErrorCode(error) === "ENOENT") {
          return null;
        }

        throw error;
      }

      if (!directoryInfo.isDirectory()) {
        throw new StorageError(
          "UNKNOWN",
          "The stored object directory is invalid.",
        );
      }

      const metadataPath = path.join(
        directory,
        METADATA_FILENAME,
      );

      const objectPath = path.join(
        directory,
        OBJECT_FILENAME,
      );

      const metadataInfo = await lstat(
        metadataPath,
      );

      const objectInfo = await lstat(
        objectPath,
      );

      if (
        !metadataInfo.isFile() ||
        !objectInfo.isFile() ||
        metadataInfo.size > 8192
      ) {
        throw new StorageError(
          "UNKNOWN",
          "The stored object is invalid.",
        );
      }

      const raw = await readFile(
        metadataPath,
        "utf8",
      );

      const metadata =
        JSON.parse(raw) as StorageObjectMetadata;

      if (
        !metadata ||
        metadata.key !== key ||
        typeof metadata.contentType !== "string" ||
        !isValidContentType(metadata.contentType) ||
        !isValidAssetSize(metadata.sizeBytes) ||
        !metadata.checksum ||
        typeof metadata.checksum.value !== "string" ||
        !isValidAssetChecksum(metadata.checksum) ||
        objectInfo.size !== metadata.sizeBytes
      ) {
        throw new StorageError(
          "UNKNOWN",
          "Stored object metadata is invalid.",
        );
      }

      return metadata;
    } catch (error) {
      if (getErrorCode(error) === "ENOENT") {
        throw new StorageError(
          "UNKNOWN",
          "The stored object is incomplete.",
        );
      }

      throw normalizeStorageError(error);
    }
  }

  async openObject(
    key: StorageObjectKey,
  ): Promise<OpenStorageObjectResult> {
    const directory =
      this.resolveObjectDirectory(key);

    const metadata =
      await this.getObjectMetadata(key);

    if (metadata === null) {
      throw new StorageError(
        "NOT_FOUND",
        "The storage object was not found.",
      );
    }

    const objectPath = path.join(
      directory,
      OBJECT_FILENAME,
    );

    const body: StorageBody = (
      async function* () {
        const stream = createReadStream(
          objectPath,
        );

        try {
          for await (const chunk of stream) {
            if (!(chunk instanceof Uint8Array)) {
              throw new StorageError(
                "UNKNOWN",
                "The stored object is not binary data.",
              );
            }

            yield chunk;
          }
        } catch (error) {
          throw normalizeStorageError(error);
        } finally {
          stream.destroy();
        }
      }
    )();

    return {
      metadata,
      body,
    };
  }

  async deleteObject(
    key: StorageObjectKey,
  ): Promise<void> {
    const directory =
      this.resolveObjectDirectory(key);

    try {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    } catch (error) {
      throw normalizeStorageError(error);
    }
  }
}
