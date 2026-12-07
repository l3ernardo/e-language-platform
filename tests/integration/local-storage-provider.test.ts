
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { createHash } from "node:crypto";

import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";

import os from "node:os";
import path from "node:path";

import {
  LocalStorageProvider,
} from "@/lib/storage/local-storage-provider";

import {
  createAssetStorageKey,
} from "@/lib/content/asset-domain";

import type {
  PutStorageObjectInput,
  StorageBody,
} from "@/lib/storage/storage-types";

const assetId =
  "550e8400-e29b-41d4-a716-446655440001";

const anotherAssetId =
  "550e8400-e29b-41d4-a716-446655440002";

const key =
  createAssetStorageKey(assetId);

const anotherKey =
  createAssetStorageKey(anotherAssetId);

const content = Buffer.from(
  "%PDF-1.7\nExample learning material.",
  "utf8",
);

function createBody(
  bytes: Uint8Array,
): StorageBody {
  return (
    async function* () {
      yield bytes;
    }
  )();
}

function createInput(
  overrides: Partial<PutStorageObjectInput> = {},
): PutStorageObjectInput {
  return {
    key,

    body: createBody(content),

    contentType: "application/pdf",

    expectedSizeBytes:
      content.byteLength,

    expectedChecksum: {
      algorithm: "SHA256",

      value: createHash("sha256")
        .update(content)
        .digest("hex"),
    },

    ...overrides,
  };
}

async function collectBody(
  body: StorageBody,
): Promise<Buffer> {
  const chunks: Buffer[] = [];

  for await (const chunk of body) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
}

describe("LocalStorageProvider", () => {
  let root: string;

  let provider: LocalStorageProvider;

  beforeEach(async () => {
    root = await mkdtemp(
      path.join(
        os.tmpdir(),
        "tekombo-storage-test-",
      ),
    );

    provider =
      new LocalStorageProvider(root);
  });

  afterEach(async () => {
    await rm(root, {
      recursive: true,
      force: true,
    });
  });

  describe("provider configuration", () => {
    it("exposes a stable provider name", () => {
      expect(provider.name).toBe("local");
    });

    it("rejects an empty root directory", () => {
      expect(() =>
        new LocalStorageProvider(" "),
      ).toThrow();
    });

    it("rejects the filesystem root", () => {
      expect(() =>
        new LocalStorageProvider(
          path.parse(root).root,
        ),
      ).toThrow();
    });

    it("rejects storage inside public", () => {
      expect(() =>
        new LocalStorageProvider(
          path.join(
            process.cwd(),
            "public",
            "uploads",
          ),
        ),
      ).toThrow();
    });
  });

  describe("object creation", () => {
    it("stores an object and returns metadata", async () => {
      const result =
        await provider.putObject(
          createInput(),
        );

      expect(result.metadata).toEqual({
        key,

        contentType: "application/pdf",

        sizeBytes: content.byteLength,

        checksum: {
          algorithm: "SHA256",

          value: createHash("sha256")
            .update(content)
            .digest("hex"),
        },
      });
    });

    it("writes the expected binary contents", async () => {
      await provider.putObject(
        createInput(),
      );

      const stored = await readFile(
        path.join(
          root,
          ...key.split("/"),
          "object.bin",
        ),
      );

      expect(stored).toEqual(content);
    });

    it("persists object metadata", async () => {
      await provider.putObject(
        createInput(),
      );

      const metadata = JSON.parse(
        await readFile(
          path.join(
            root,
            ...key.split("/"),
            "metadata.json",
          ),
          "utf8",
        ),
      );

      expect(metadata.key).toBe(key);

      expect(metadata.sizeBytes).toBe(
        content.byteLength,
      );
    });

    it("supports multiple streamed chunks", async () => {
      const body = (
        async function* () {
          yield content.subarray(0, 5);

          yield content.subarray(5, 10);

          yield content.subarray(10);
        }
      )();

      await provider.putObject(
        createInput({ body }),
      );

      const result =
        await provider.openObject(key);

      expect(
        await collectBody(result.body),
      ).toEqual(content);
    });

    it("supports empty intermediate chunks", async () => {
      const body = (
        async function* () {
          yield new Uint8Array();

          yield content;

          yield new Uint8Array();
        }
      )();

      await provider.putObject(
        createInput({ body }),
      );

      expect(
        await provider.getObjectMetadata(key),
      ).not.toBeNull();
    });

    it("stores independent object keys", async () => {
      await provider.putObject(
        createInput(),
      );

      await provider.putObject(
        createInput({
          key: anotherKey,
        }),
      );

      expect(
        await provider.getObjectMetadata(key),
      ).not.toBeNull();

      expect(
        await provider.getObjectMetadata(
          anotherKey,
        ),
      ).not.toBeNull();
    });
  });

  describe("object overwrite protection", () => {
    it("rejects an existing object key", async () => {
      await provider.putObject(
        createInput(),
      );

      await expect(
        provider.putObject(
          createInput(),
        ),
      ).rejects.toMatchObject({
        code: "ALREADY_EXISTS",
      });
    });

    it("preserves the original contents after a duplicate upload", async () => {
      await provider.putObject(
        createInput(),
      );

      const replacement =
        Buffer.from("Replacement");

      await expect(
        provider.putObject(
          createInput({
            body: createBody(replacement),

            expectedSizeBytes:
              replacement.byteLength,

            expectedChecksum: {
              algorithm: "SHA256",

              value: createHash("sha256")
                .update(replacement)
                .digest("hex"),
            },
          }),
        ),
      ).rejects.toMatchObject({
        code: "ALREADY_EXISTS",
      });

      const result =
        await provider.openObject(key);

      expect(
        await collectBody(result.body),
      ).toEqual(content);
    });

    it("allows only one concurrent creation for the same key", async () => {
      const first = Buffer.from(
        "First object",
      );

      const second = Buffer.from(
        "Second object",
      );

      function inputFor(
        bytes: Buffer,
      ) {
        return createInput({
          body: createBody(bytes),

          expectedSizeBytes:
            bytes.byteLength,

          expectedChecksum: {
            algorithm: "SHA256",

            value: createHash("sha256")
              .update(bytes)
              .digest("hex"),
          },
        });
      }

      const results =
        await Promise.allSettled([
          provider.putObject(
            inputFor(first),
          ),

          provider.putObject(
            inputFor(second),
          ),
        ]);

      expect(
        results.filter(
          (result) =>
            result.status === "fulfilled",
        ),
      ).toHaveLength(1);

      const rejected = results.filter(
        (result) =>
          result.status === "rejected",
      );

      expect(rejected).toHaveLength(1);

      expect(rejected[0]).toMatchObject({
        reason: {
          code: "ALREADY_EXISTS",
        },
      });

      const stored =
        await provider.openObject(key);

      const bytes =
        await collectBody(stored.body);

      const firstSucceeded =
        results[0].status === "fulfilled";

      expect(bytes).toEqual(
        firstSucceeded ? first : second,
      );

      expect(
        stored.metadata.checksum.value,
      ).toBe(
        createHash("sha256")
          .update(bytes)
          .digest("hex"),
      );
    });
  });

  describe("size verification", () => {
    it.each([
      0,
      -1,
      1.5,
      NaN,
      Infinity,
    ])(
      "rejects invalid expected size %s",
      async (size) => {
        await expect(
          provider.putObject(
            createInput({
              expectedSizeBytes: size,
            }),
          ),
        ).rejects.toMatchObject({
          code: "INVALID_SIZE",
        });
      },
    );

    it("rejects a stream larger than expected", async () => {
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

    it("rejects a stream smaller than expected", async () => {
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

    it("rejects an empty stream", async () => {
      await expect(
        provider.putObject(
          createInput({
            body: createBody(
              new Uint8Array(),
            ),
          }),
        ),
      ).rejects.toMatchObject({
        code: "INVALID_SIZE",
      });
    });
  });

  describe("checksum verification", () => {
    it("rejects an incorrect checksum", async () => {
      await expect(
        provider.putObject(
          createInput({
            expectedChecksum: {
              algorithm: "SHA256",

              value: "0".repeat(64),
            },
          }),
        ),
      ).rejects.toMatchObject({
        code: "CHECKSUM_MISMATCH",
      });
    });

    it("rejects a malformed checksum", async () => {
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
    });

    it("does not publish an object with a checksum mismatch", async () => {
      await expect(
        provider.putObject(
          createInput({
            expectedChecksum: {
              algorithm: "SHA256",

              value: "b".repeat(64),
            },
          }),
        ),
      ).rejects.toMatchObject({
        code: "CHECKSUM_MISMATCH",
      });

      expect(
        await provider.getObjectMetadata(key),
      ).toBeNull();
    });
  });

  describe("private object keys", () => {
    it.each([
      "",
      "../secret",
      "../../secret",
      "/tmp/secret",
      "content/assets/../secret",
      "content/assets/%2e%2e/secret",
      "content/assets/invalid",
      `/${key}`,
      `${key}/extra`,
      key.replaceAll("/", "\\"),
    ])(
      "rejects invalid storage key %s",
      async (invalidKey) => {
        await expect(
          provider.putObject(
            createInput({
              key: invalidKey,
            }),
          ),
        ).rejects.toMatchObject({
          code: "INVALID_KEY",
        });
      },
    );

    it("validates metadata lookup keys", async () => {
      await expect(
        provider.getObjectMetadata(
          "../secret",
        ),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });
    });

    it("validates object retrieval keys", async () => {
      await expect(
        provider.openObject("../secret"),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });
    });

    it("validates deletion keys", async () => {
      await expect(
        provider.deleteObject("../secret"),
      ).rejects.toMatchObject({
        code: "INVALID_KEY",
      });
    });
  });

  describe("object metadata and retrieval", () => {
    it("returns null for an unknown object", async () => {
      expect(
        await provider.getObjectMetadata(key),
      ).toBeNull();
    });

    it("returns persisted metadata", async () => {
      const stored =
        await provider.putObject(
          createInput(),
        );

      expect(
        await provider.getObjectMetadata(key),
      ).toEqual(stored.metadata);
    });

    it("retrieves an existing object as a stream", async () => {
      await provider.putObject(
        createInput(),
      );

      const result =
        await provider.openObject(key);

      expect(
        await collectBody(result.body),
      ).toEqual(content);
    });

    it("rejects retrieval of a missing object", async () => {
      await expect(
        provider.openObject(key),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it("supports retrieval after provider recreation", async () => {
      await provider.putObject(
        createInput(),
      );

      const recreated =
        new LocalStorageProvider(root);

      const result =
        await recreated.openObject(key);

      expect(
        await collectBody(result.body),
      ).toEqual(content);
    });

    it("detects malformed stored metadata", async () => {
      await provider.putObject(
        createInput(),
      );

      await writeFile(
        path.join(
          root,
          ...key.split("/"),
          "metadata.json",
        ),
        "invalid-json",
      );

      await expect(
        provider.getObjectMetadata(key),
      ).rejects.toMatchObject({
        code: "UNKNOWN",
      });
    });

    it("detects missing stored metadata", async () => {
      await provider.putObject(
        createInput(),
      );

      await rm(
        path.join(
          root,
          ...key.split("/"),
          "metadata.json",
        ),
      );

      await expect(
        provider.getObjectMetadata(key),
      ).rejects.toMatchObject({
        code: "UNKNOWN",
      });
    });

    it("detects an incorrect stored file size", async () => {
      await provider.putObject(
        createInput(),
      );

      await writeFile(
        path.join(
          root,
          ...key.split("/"),
          "object.bin",
        ),
        "short",
      );

      await expect(
        provider.getObjectMetadata(key),
      ).rejects.toMatchObject({
        code: "UNKNOWN",
      });
    });

    it("detects a missing binary object", async () => {
      await provider.putObject(
        createInput(),
      );

      await rm(
        path.join(
          root,
          ...key.split("/"),
          "object.bin",
        ),
      );

      await expect(
        provider.getObjectMetadata(key),
      ).rejects.toMatchObject({
        code: "UNKNOWN",
      });
    });
  });

  describe("atomic publication", () => {
    it("does not expose an upload before completion", async () => {
      let signalStarted!: () => void;

      let releaseUpload!: () => void;

      const started = new Promise<void>(
        (resolve) => {
          signalStarted = resolve;
        },
      );

      const release = new Promise<void>(
        (resolve) => {
          releaseUpload = resolve;
        },
      );

      const body = (
        async function* () {
          yield content.subarray(0, 5);

          signalStarted();

          await release;

          yield content.subarray(5);
        }
      )();

      const upload = provider.putObject(
        createInput({ body }),
      );

      try {
        await started;

        expect(
          await provider.getObjectMetadata(key),
        ).toBeNull();

        await expect(
          provider.openObject(key),
        ).rejects.toMatchObject({
          code: "NOT_FOUND",
        });
      } finally {
        releaseUpload();

        await upload;
      }

      expect(
        await provider.getObjectMetadata(key),
      ).not.toBeNull();
    });
  });

  describe("failed upload cleanup", () => {
    it("removes temporary files after checksum failure", async () => {
      await expect(
        provider.putObject(
          createInput({
            expectedChecksum: {
              algorithm: "SHA256",

              value: "f".repeat(64),
            },
          }),
        ),
      ).rejects.toMatchObject({
        code: "CHECKSUM_MISMATCH",
      });

      const entries = await readdir(
        path.join(
          root,
          "content",
          "assets",
        ),
      );

      expect(entries).toEqual([]);
    });

    it("removes temporary files after a stream failure", async () => {
      const body = (
        async function* () {
          yield content.subarray(0, 5);

          throw new Error(
            "Simulated stream failure",
          );
        }
      )();

      await expect(
        provider.putObject(
          createInput({ body }),
        ),
      ).rejects.toMatchObject({
        code: "UNKNOWN",
      });

      expect(
        await provider.getObjectMetadata(key),
      ).toBeNull();

      const entries = await readdir(
        path.join(
          root,
          "content",
          "assets",
        ),
      );

      expect(entries).toEqual([]);
    });

    it("allows retry after a failed upload", async () => {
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

      await provider.putObject(
        createInput(),
      );

      expect(
        await provider.getObjectMetadata(key),
      ).not.toBeNull();
    });
  });

  describe("object deletion", () => {
    it("deletes an existing object", async () => {
      await provider.putObject(
        createInput(),
      );

      await provider.deleteObject(key);

      expect(
        await provider.getObjectMetadata(key),
      ).toBeNull();
    });

    it("treats deletion of a missing object as success", async () => {
      await expect(
        provider.deleteObject(key),
      ).resolves.toBeUndefined();
    });

    it("supports repeated deletion", async () => {
      await provider.putObject(
        createInput(),
      );

      await provider.deleteObject(key);

      await expect(
        provider.deleteObject(key),
      ).resolves.toBeUndefined();
    });

    it("does not delete another object", async () => {
      await provider.putObject(
        createInput(),
      );

      await provider.putObject(
        createInput({
          key: anotherKey,
        }),
      );

      await provider.deleteObject(key);

      expect(
        await provider.getObjectMetadata(
          anotherKey,
        ),
      ).not.toBeNull();
    });

    it("rejects retrieval after deletion", async () => {
      await provider.putObject(
        createInput(),
      );

      await provider.deleteObject(key);

      await expect(
        provider.openObject(key),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
  });
});
