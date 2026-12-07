
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createHash } from "node:crypto";
import { Readable } from "node:stream";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import {
  S3StorageProvider,
} from "@/lib/storage/s3-storage-provider";

import type {
  S3StorageClient,
} from "@/lib/storage/s3-storage-provider";

import type {
  S3StorageConfig,
} from "@/lib/storage/storage-config";

import type {
  PutStorageObjectInput,
  StorageBody,
} from "@/lib/storage/storage-types";

const key =
  "content/assets/550e8400-e29b-41d4-a716-446655440001";

const content = Buffer.from(
  "%PDF-1.7\nExample learning material.",
);

const checksumHex = createHash("sha256")
  .update(content)
  .digest("hex");

const checksumBase64 = Buffer
  .from(checksumHex, "hex")
  .toString("base64");

const config: S3StorageConfig = {
  provider: "s3",

  bucket: "tekombo-content-test",

  region: "sa-east-1",

  endpoint: undefined,

  forcePathStyle: false,
};

function createBody(
  bytes: Uint8Array = content,
): StorageBody {
  return (
    async function* () {
      yield bytes;
    }
  )();
}

function createInput(
  overrides:
    Partial<PutStorageObjectInput> = {},
): PutStorageObjectInput {
  return {
    key,

    body: createBody(),

    contentType: "application/pdf",

    expectedSizeBytes:
      content.byteLength,

    expectedChecksum: {
      algorithm: "SHA256",

      value: checksumHex,
    },

    ...overrides,
  };
}

function createProvider() {
  const send = vi.fn();

  const client = {
    send,
  } as unknown as S3StorageClient;

  const provider =
    new S3StorageProvider(
      config,
      client,
    );

  return {
    provider,
    send,
  };
}

function createAwsError(
  name: string,
  httpStatusCode: number,
): Error {
  return Object.assign(
    new Error("Simulated AWS error."),
    {
      name,

      $metadata: {
        httpStatusCode,
      },
    },
  );
}

async function collectBody(
  body: AsyncIterable<Uint8Array>,
): Promise<Buffer> {
  const chunks: Buffer[] = [];

  for await (const chunk of body) {
    chunks.push(
      Buffer.from(chunk),
    );
  }

  return Buffer.concat(chunks);
}

function validS3Metadata() {
  return {
    ContentLength:
      content.byteLength,

    ContentType:
      "application/pdf",

    ChecksumSHA256:
      checksumBase64,

    ChecksumType:
      "FULL_OBJECT",
  };
}

describe("S3StorageProvider configuration", () => {
  it("exposes the production provider name", () => {
    const { provider } =
      createProvider();

    expect(provider.name).toBe("s3");
  });
});

describe("S3 object creation", () => {
  it("uploads a verified object using conditional creation", async () => {
    const { provider, send } =
      createProvider();

    send.mockImplementation(
      async (command: PutObjectCommand) => {
        expect(command).toBeInstanceOf(
          PutObjectCommand,
        );

        expect(command.input).toMatchObject({
          Bucket: config.bucket,

          Key: key,

          ContentType: "application/pdf",

          ContentLength:
            content.byteLength,

          IfNoneMatch: "*",

          ChecksumAlgorithm: "SHA256",

          ChecksumSHA256:
            checksumBase64,

          ServerSideEncryption:
            "AES256",
        });

        expect(command.input)
          .not.toHaveProperty("ACL");

        const uploaded =
          await collectBody(
            command.input.Body as Readable,
          );

        expect(uploaded).toEqual(content);

        return {
          ChecksumSHA256:
            checksumBase64,
        };
      },
    );

    const result =
      await provider.putObject(
        createInput(),
      );

    expect(result.metadata).toEqual({
      key,

      contentType: "application/pdf",

      sizeBytes:
        content.byteLength,

      checksum: {
        algorithm: "SHA256",

        value: checksumHex,
      },
    });

    expect(send)
      .toHaveBeenCalledTimes(1);
  });

  it("supports streamed chunks", async () => {
    const { provider, send } =
      createProvider();

    send.mockImplementation(
      async (command: PutObjectCommand) => {
        const uploaded =
          await collectBody(
            command.input.Body as Readable,
          );

        expect(uploaded).toEqual(content);

        return {
          ChecksumSHA256:
            checksumBase64,
        };
      },
    );

    const body = (
      async function* () {
        yield content.subarray(0, 5);

        yield content.subarray(5, 10);

        yield content.subarray(10);
      }
    )();

    await expect(
      provider.putObject(
        createInput({ body }),
      ),
    ).resolves.toBeDefined();
  });

  it("rejects an incorrect returned checksum", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ChecksumSHA256: "incorrect",
    });

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects a missing returned checksum", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({});

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects existing object keys", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError(
        "PreconditionFailed",
        412,
      ),
    );

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      code: "ALREADY_EXISTS",
    });
  });

  it("does not retry conditional request conflicts", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError(
        "ConditionalRequestConflict",
        409,
      ),
    );

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
    });

    expect(send)
      .toHaveBeenCalledTimes(1);
  });

  it("maps S3 checksum rejection", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError(
        "BadDigest",
        400,
      ),
    );

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects an oversized upload stream", async () => {
    const { provider, send } =
      createProvider();

    send.mockImplementation(
      async (command: PutObjectCommand) => {
        await collectBody(
          command.input.Body as Readable,
        );

        return {
          ChecksumSHA256:
            checksumBase64,
        };
      },
    );

    await expect(
      provider.putObject(
        createInput({
          expectedSizeBytes:
            content.byteLength - 1,
        }),
      ),
    ).rejects.toMatchObject({
      code: "INVALID_SIZE",
    });
  });

  it("rejects an incomplete upload stream", async () => {
    const { provider, send } =
      createProvider();

    send.mockImplementation(
      async (command: PutObjectCommand) => {
        await collectBody(
          command.input.Body as Readable,
        );

        return {
          ChecksumSHA256:
            checksumBase64,
        };
      },
    );

    await expect(
      provider.putObject(
        createInput({
          expectedSizeBytes:
            content.byteLength + 1,
        }),
      ),
    ).rejects.toMatchObject({
      code: "INVALID_SIZE",
    });
  });
});

describe("S3 upload validation", () => {
  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    5 * 1024 * 1024 * 1024 + 1,
  ])(
    "rejects invalid expected size %s",
    async (expectedSizeBytes) => {
      const { provider, send } =
        createProvider();

      await expect(
        provider.putObject(
          createInput({
            expectedSizeBytes,
          }),
        ),
      ).rejects.toMatchObject({
        code: "INVALID_SIZE",
      });

      expect(send)
        .not.toHaveBeenCalled();
    },
  );

  it("rejects malformed checksums before contacting AWS", async () => {
    const { provider, send } =
      createProvider();

    await expect(
      provider.putObject(
        createInput({
          expectedChecksum: {
            algorithm: "SHA256",

            value: "invalid",
          },
        }),
      ),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });

    expect(send)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid content types", async () => {
    const { provider, send } =
      createProvider();

    await expect(
      provider.putObject(
        createInput({
          contentType: "invalid",
        }),
      ),
    ).rejects.toMatchObject({
      code: "UNKNOWN",
    });

    expect(send)
      .not.toHaveBeenCalled();
  });
});

describe("S3 storage key security", () => {
  it.each([
    "",
    "../secret",
    "/private/file",
    "content/assets/invalid",
    "content/assets/../secret",
    `${key}/extra`,
  ])(
    "rejects invalid keys %s for every operation",
    async (invalidKey) => {
      const { provider, send } =
        createProvider();

      await expect(
        provider.putObject(
          createInput({
            key: invalidKey,
          }),
        ),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });

      await expect(
        provider.getObjectMetadata(
          invalidKey,
        ),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });

      await expect(
        provider.openObject(invalidKey),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });

      await expect(
        provider.deleteObject(invalidKey),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });

      expect(send)
        .not.toHaveBeenCalled();
    },
  );
});

describe("S3 metadata retrieval", () => {
  it("requests checksum-enabled metadata", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue(
      validS3Metadata(),
    );

    const result =
      await provider.getObjectMetadata(key);

    const command =
      send.mock.calls[0][0];

    expect(command).toBeInstanceOf(
      HeadObjectCommand,
    );

    expect(command.input).toEqual({
      Bucket: config.bucket,

      Key: key,

      ChecksumMode: "ENABLED",
    });

    expect(result).toEqual({
      key,

      contentType: "application/pdf",

      sizeBytes:
        content.byteLength,

      checksum: {
        algorithm: "SHA256",

        value: checksumHex,
      },
    });
  });

  it("returns null for a missing object", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError("NotFound", 404),
    );

    await expect(
      provider.getObjectMetadata(key),
    ).resolves.toBeNull();
  });

  it("does not interpret access denial as a missing object", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError("AccessDenied", 403),
    );

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "ACCESS_DENIED",
    });
  });

  it("rejects missing checksum metadata", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      ChecksumSHA256: undefined,
    });

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects composite checksums", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      ChecksumType: "COMPOSITE",
    });

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects malformed Base64 checksums", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      ChecksumSHA256: "invalid",
    });

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("rejects missing content length", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      ContentLength: undefined,
    });

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });

  it("rejects invalid content types", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      ContentType: "invalid",
    });

    await expect(
      provider.getObjectMetadata(key),
    ).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });
});

describe("S3 object retrieval", () => {
  it("opens and verifies a private object stream", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: Readable.from([
        content.subarray(0, 5),
        content.subarray(5),
      ]),
    });

    const result =
      await provider.openObject(key);

    const command =
      send.mock.calls[0][0];

    expect(command).toBeInstanceOf(
      GetObjectCommand,
    );

    expect(command.input).toEqual({
      Bucket: config.bucket,

      Key: key,

      ChecksumMode: "ENABLED",
    });

    expect(
      await collectBody(result.body),
    ).toEqual(content);

    expect(result.metadata.checksum.value)
      .toBe(checksumHex);
  });

  it("rejects a missing object", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError("NoSuchKey", 404),
    );

    await expect(
      provider.openObject(key),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects a missing response body", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: undefined,
    });

    await expect(
      provider.openObject(key),
    ).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });

  it("detects a checksum mismatch in the downloaded stream", async () => {
    const { provider, send } =
      createProvider();

    const corrupted =
      Buffer.alloc(content.byteLength, 0);

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: Readable.from([corrupted]),
    });

    const result =
      await provider.openObject(key);

    await expect(
      collectBody(result.body),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });
  });

  it("detects an incomplete download", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: Readable.from([
        content.subarray(0, 5),
      ]),
    });

    const result =
      await provider.openObject(key);

    await expect(
      collectBody(result.body),
    ).rejects.toMatchObject({
      code: "INVALID_SIZE",
    });
  });

  it("detects an oversized download", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: Readable.from([
        content,
        Buffer.from("extra"),
      ]),
    });

    const result =
      await provider.openObject(key);

    await expect(
      collectBody(result.body),
    ).rejects.toMatchObject({
      code: "INVALID_SIZE",
    });
  });

  it("propagates failures during stream consumption", async () => {
    const { provider, send } =
      createProvider();

    const body = Readable.from(
      (
        async function* () {
          yield content.subarray(0, 5);

          throw new Error(
            "Simulated stream failure",
          );
        }
      )(),
    );

    send.mockResolvedValue({
      ...validS3Metadata(),

      Body: body,
    });

    const result =
      await provider.openObject(key);

    await expect(
      collectBody(result.body),
    ).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });

  it("closes the stream when metadata is invalid", async () => {
    const { provider, send } =
      createProvider();

    const stream =
      Readable.from([content]);

    send.mockResolvedValue({
      ...validS3Metadata(),

      ChecksumSHA256: undefined,

      Body: stream,
    });

    await expect(
      provider.openObject(key),
    ).rejects.toMatchObject({
      code: "CHECKSUM_MISMATCH",
    });

    expect(stream.destroyed).toBe(true);
  });
});

describe("S3 object deletion", () => {
  it("deletes the requested object", async () => {
    const { provider, send } =
      createProvider();

    send.mockResolvedValue({});

    await provider.deleteObject(key);

    const command =
      send.mock.calls[0][0];

    expect(command).toBeInstanceOf(
      DeleteObjectCommand,
    );

    expect(command.input).toEqual({
      Bucket: config.bucket,

      Key: key,
    });
  });

  it("treats missing object deletion as success", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError("NoSuchKey", 404),
    );

    await expect(
      provider.deleteObject(key),
    ).resolves.toBeUndefined();
  });

  it("does not suppress access denial", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      createAwsError("AccessDenied", 403),
    );

    await expect(
      provider.deleteObject(key),
    ).rejects.toMatchObject({
      code: "ACCESS_DENIED",
    });
  });
});

describe("S3 error normalization", () => {
  it.each([
    ["AccessDenied", 403, "ACCESS_DENIED"],
    ["SlowDown", 503, "PROVIDER_UNAVAILABLE"],
    ["ServiceUnavailable", 503, "PROVIDER_UNAVAILABLE"],
    ["InternalError", 500, "PROVIDER_UNAVAILABLE"],
    ["EntityTooLarge", 400, "INVALID_SIZE"],
    ["IncompleteBody", 400, "INVALID_SIZE"],
    ["UnexpectedError", 400, "UNKNOWN"],
  ])(
    "maps %s with HTTP %s to %s",
    async (name, status, expectedCode) => {
      const { provider, send } =
        createProvider();

      send.mockRejectedValue(
        createAwsError(
          String(name),
          Number(status),
        ),
      );

      await expect(
        provider.putObject(
          createInput(),
        ),
      ).rejects.toMatchObject({
        code: expectedCode,
      });
    },
  );

  it("does not expose provider error details", async () => {
    const { provider, send } =
      createProvider();

    send.mockRejectedValue(
      new Error(
        "Sensitive provider diagnostic information",
      ),
    );

    await expect(
      provider.putObject(
        createInput(),
      ),
    ).rejects.toMatchObject({
      message:
        "The S3 storage operation failed.",
    });
  });
});
