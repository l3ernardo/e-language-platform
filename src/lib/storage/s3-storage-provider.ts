
import { createHash } from "node:crypto";
import { Readable } from "node:stream";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import type {
  GetObjectCommandOutput,
  HeadObjectCommandOutput,
} from "@aws-sdk/client-s3";

import {
  isValidAssetChecksum,
  isValidAssetSize,
  isValidAssetStorageKey,
} from "@/lib/content/asset-domain";

import type {
  S3StorageConfig,
} from "./storage-config";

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

/**
 * Narrow SDK dependency for isolated testing.
 */
export type S3StorageClient = Pick<
  S3Client,
  "send"
>;

function getAwsErrorDetails(
  error: unknown,
): {
  name: string;
  status: number | undefined;
} {
  if (
    typeof error !== "object" ||
    error === null
  ) {
    return {
      name: "",
      status: undefined,
    };
  }

  const details = error as {
    name?: unknown;
    $metadata?: {
      httpStatusCode?: number;
    };
  };

  return {
    name:
      typeof details.name === "string"
        ? details.name
        : "",

    status:
      details.$metadata?.httpStatusCode,
  };
}

function normalizeS3Error(
  error: unknown,
): StorageError {
  if (error instanceof StorageError) {
    return error;
  }

  const { name, status } =
    getAwsErrorDetails(error);

  let code: StorageErrorCode = "UNKNOWN";

  if (
    name === "NoSuchKey" ||
    name === "NotFound" ||
    status === 404
  ) {
    code = "NOT_FOUND";
  } else if (
    name === "PreconditionFailed" ||
    status === 412
  ) {
    code = "ALREADY_EXISTS";
  } else if (
    name === "AccessDenied" ||
    status === 401 ||
    status === 403
  ) {
    code = "ACCESS_DENIED";
  } else if (
    name === "BadDigest" ||
    name === "InvalidDigest" ||
    name === "ChecksumMismatch"
  ) {
    code = "CHECKSUM_MISMATCH";
  } else if (
    name === "EntityTooLarge" ||
    name === "EntityTooSmall" ||
    name === "IncompleteBody"
  ) {
    code = "INVALID_SIZE";
  } else if (
    status === 409 ||
    status === 429 ||
    (status !== undefined && status >= 500) ||
    name === "ConditionalRequestConflict" ||
    name === "SlowDown" ||
    name === "ServiceUnavailable" ||
    name === "TimeoutError" ||
    name === "RequestTimeout"
  ) {
    code = "PROVIDER_UNAVAILABLE";
  }

  /**
   * Do not expose AWS response details,
   * credentials or signed request information.
   */
  return new StorageError(
    code,
    "The S3 storage operation failed.",
  );
}

function validateStorageKey(
  key: StorageObjectKey,
): void {
  if (!isValidAssetStorageKey(key)) {
    throw new StorageError(
      "INVALID_KEY",
      "The storage object key is invalid.",
    );
  }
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

function checksumHexToBase64(
  value: string,
): string {
  return Buffer
    .from(value, "hex")
    .toString("base64");
}

function checksumBase64ToHex(
  value: string,
): string {
  const decoded = Buffer.from(
    value,
    "base64",
  );

  if (
    decoded.byteLength !== 32 ||
    decoded.toString("base64") !== value
  ) {
    throw new StorageError(
      "CHECKSUM_MISMATCH",
      "The stored SHA-256 checksum is invalid.",
    );
  }

  return decoded.toString("hex");
}

function validatePutInput(
  input: PutStorageObjectInput,
): void {
  validateStorageKey(input.key);

  if (
    !isValidAssetSize(
      input.expectedSizeBytes,
    ) ||
    input.expectedSizeBytes >
      5 * 1024 * 1024 * 1024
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
    !isValidContentType(
      input.contentType,
    )
  ) {
    throw new StorageError(
      "UNKNOWN",
      "The object content type is invalid.",
    );
  }
}

/**
 * Validates streamed length independently of
 * the client-provided ContentLength value.
 *
 * S3 verifies the supplied SHA-256 checksum
 * against the bytes received by the service.
 */
async function* validateUploadBody(
  body: StorageBody,
  expectedSizeBytes: number,
): StorageBody {
  let receivedBytes = 0;

  for await (const chunk of body) {
    if (!(chunk instanceof Uint8Array)) {
      throw new StorageError(
        "UNKNOWN",
        "The upload body must contain binary data.",
      );
    }

    if (
      chunk.byteLength >
      expectedSizeBytes - receivedBytes
    ) {
      throw new StorageError(
        "INVALID_SIZE",
        "The uploaded object exceeds its expected size.",
      );
    }

    receivedBytes += chunk.byteLength;

    if (chunk.byteLength > 0) {
      yield chunk;
    }
  }

  if (
    receivedBytes !== expectedSizeBytes
  ) {
    throw new StorageError(
      "INVALID_SIZE",
      "The uploaded object size does not match its expected size.",
    );
  }
}

type S3ObjectMetadataOutput = Pick<
  HeadObjectCommandOutput,
  | "ContentLength"
  | "ContentType"
  | "ChecksumSHA256"
  | "ChecksumType"
>;

function parseObjectMetadata(
  key: StorageObjectKey,
  output: S3ObjectMetadataOutput,
): StorageObjectMetadata {
  if (
    output.ContentLength === undefined ||
    !isValidAssetSize(
      output.ContentLength,
    ) ||
    !output.ContentType ||
    !isValidContentType(
      output.ContentType,
    )
  ) {
    throw new StorageError(
      "UNKNOWN",
      "Stored object metadata is invalid.",
    );
  }

  if (
    !output.ChecksumSHA256 ||
    output.ChecksumType === "COMPOSITE"
  ) {
    throw new StorageError(
      "CHECKSUM_MISMATCH",
      "A full-object SHA-256 checksum is required.",
    );
  }

  return {
    key,

    contentType:
      output.ContentType,

    sizeBytes:
      output.ContentLength,

    checksum: {
      algorithm: "SHA256",

      value: checksumBase64ToHex(
        output.ChecksumSHA256,
      ),
    },
  };
}

/**
 * This provider requires the Node.js SDK runtime.
 */
function getNodeResponseStream(
  body: GetObjectCommandOutput["Body"],
): Readable {
  if (!(body instanceof Readable)) {
    throw new StorageError(
      "UNKNOWN",
      "The storage response did not contain a Node.js binary stream.",
    );
  }

  return body;
}

/**
 * Verifies the downloaded stream's size and
 * SHA-256 checksum when fully consumed.
 *
 * Integrity is established at stream completion,
 * not before the first chunk is returned.
 */
async function* verifyDownloadBody(
  stream: Readable,
  metadata: StorageObjectMetadata,
): StorageBody {
  const hash = createHash("sha256");

  let receivedBytes = 0;

  try {
    for await (const chunk of stream) {
      if (!(chunk instanceof Uint8Array)) {
        throw new StorageError(
          "UNKNOWN",
          "The storage response contains invalid binary data.",
        );
      }

      if (
        chunk.byteLength >
        metadata.sizeBytes - receivedBytes
      ) {
        throw new StorageError(
          "INVALID_SIZE",
          "The downloaded object exceeds its expected size.",
        );
      }

      receivedBytes += chunk.byteLength;

      hash.update(chunk);

      yield chunk;
    }

    if (
      receivedBytes !== metadata.sizeBytes
    ) {
      throw new StorageError(
        "INVALID_SIZE",
        "The downloaded object size is incorrect.",
      );
    }

    const actualChecksum =
      hash.digest("hex");

    if (
      actualChecksum !==
      metadata.checksum.value
    ) {
      throw new StorageError(
        "CHECKSUM_MISMATCH",
        "The downloaded object failed integrity verification.",
      );
    }
  } catch (error) {
    throw normalizeS3Error(error);
  } finally {
    stream.destroy();
  }
}

/**
 * Private Amazon S3 storage provider.
 *
 * Application authorization must happen before
 * invoking any operation on this provider.
 */
export class S3StorageProvider
  implements StorageProvider
{
  readonly name = "s3";

  private readonly bucket: string;

  private readonly client: S3StorageClient;

  constructor(
    config: S3StorageConfig,
    client?: S3StorageClient,
  ) {
    this.bucket = config.bucket;

    this.client =
      client ??
      new S3Client({
        region: config.region,

        endpoint: config.endpoint,

        forcePathStyle:
          config.forcePathStyle,

        /**
         * A consumed streaming request body
         * cannot safely be retried automatically.
         */
        maxAttempts: 1,
      });
  }

  async putObject(
    input: PutStorageObjectInput,
  ): Promise<StoredObject> {
    validatePutInput(input);

    const expectedChecksum =
      checksumHexToBase64(
        input.expectedChecksum.value,
      );

    const body = Readable.from(
      validateUploadBody(
        input.body,
        input.expectedSizeBytes,
      ),
      {
        objectMode: false,
      },
    );

    try {
      const result = await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,

          Key: input.key,

          Body: body,

          ContentType: input.contentType,

          ContentLength:
            input.expectedSizeBytes,

          ChecksumAlgorithm: "SHA256",

          ChecksumSHA256:
            expectedChecksum,

          /**
           * Atomic create-only operation.
           */
          IfNoneMatch: "*",

          /**
           * Use S3-managed server-side encryption.
           */
          ServerSideEncryption: "AES256",
        }),
      );

      if (
        result.ChecksumSHA256 !==
        expectedChecksum
      ) {
        throw new StorageError(
          "CHECKSUM_MISMATCH",
          "S3 did not confirm the expected object checksum.",
        );
      }

      return {
        metadata: {
          key: input.key,

          contentType:
            input.contentType,

          sizeBytes:
            input.expectedSizeBytes,

          checksum: {
            algorithm: "SHA256",

            value:
              input.expectedChecksum.value,
          },
        },
      };
    } catch (error) {
      throw normalizeS3Error(error);
    } finally {
      body.destroy();
    }
  }

  async getObjectMetadata(
    key: StorageObjectKey,
  ): Promise<StorageObjectMetadata | null> {
    validateStorageKey(key);

    try {
      const result = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,

          Key: key,

          ChecksumMode: "ENABLED",
        }),
      );

      return parseObjectMetadata(
        key,
        result,
      );
    } catch (error) {
      const storageError =
        normalizeS3Error(error);

      if (
        storageError.code === "NOT_FOUND"
      ) {
        return null;
      }

      throw storageError;
    }
  }

  async openObject(
    key: StorageObjectKey,
  ): Promise<OpenStorageObjectResult> {
    validateStorageKey(key);

    let stream: Readable | undefined;

    try {
      const result = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,

          Key: key,

          ChecksumMode: "ENABLED",
        }),
      );

      stream =
        getNodeResponseStream(
          result.Body,
        );

      const metadata =
        parseObjectMetadata(
          key,
          result,
        );

      return {
        metadata,

        body: verifyDownloadBody(
          stream,
          metadata,
        ),
      };
    } catch (error) {
      stream?.destroy();

      throw normalizeS3Error(error);
    }
  }

  async deleteObject(
    key: StorageObjectKey,
  ): Promise<void> {
    validateStorageKey(key);

    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,

          Key: key,
        }),
      );
    } catch (error) {
      const storageError =
        normalizeS3Error(error);

      if (
        storageError.code === "NOT_FOUND"
      ) {
        return;
      }

      throw storageError;
    }
  }
}
