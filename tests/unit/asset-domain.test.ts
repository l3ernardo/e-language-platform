
import { describe, expect, it } from "vitest";

import {
  canBeginAssetDeletion,
  canFinalizeManagedAsset,
  canReferenceManagedAsset,
  canTransitionAssetStatus,
  createAssetStorageKey,
  isManagedAssetResourceType,
  isValidAssetChecksum,
  isValidAssetSize,
  isValidAssetStorageKey,
  matchesStoredAssetMetadata,
} from "@/lib/content/asset-domain";

import {
  RESOURCE_TYPES,
} from "@/lib/content/content-types";

import {
  ASSET_STATUSES,
  StorageError,
} from "@/lib/storage/storage-types";

import type {
  StorageChecksum,
  StorageObjectMetadata,
} from "@/lib/storage/storage-types";

const assetId =
  "550e8400-e29b-41d4-a716-446655440001";

const storageKey =
  `content/assets/${assetId}`;

const checksum: StorageChecksum = {
  algorithm: "SHA256",
  value: "a".repeat(64),
};

const validAsset = {
  status: "PENDING" as const,
  storageKey,
  contentType: "application/pdf",
  sizeBytes: 1024,
  checksum,
};

const validStoredObject:
  StorageObjectMetadata = {
    key: storageKey,
    contentType: "application/pdf",
    sizeBytes: 1024,
    checksum,
  };

describe("managed asset lifecycle", () => {
  const allowedTransitions = new Set([
    "PENDING:READY",
    "PENDING:FAILED",
    "READY:DELETING",
    "FAILED:DELETING",
    "DELETING:DELETED",
  ]);

  const cases = ASSET_STATUSES.flatMap(
    (current) =>
      ASSET_STATUSES.map((next) => ({
        current,
        next,
        expected: allowedTransitions.has(
          `${current}:${next}`,
        ),
      })),
  );

  it.each(cases)(
    "$current -> $next returns $expected",
    ({ current, next, expected }) => {
      expect(
        canTransitionAssetStatus(
          current,
          next,
        ),
      ).toBe(expected);
    },
  );
});

describe("managed asset resource types", () => {
  const supportedTypes = new Set([
  "DOCUMENT",
  "IMAGE",
  "AUDIO",
  "PRESENTATION",
  "INTERACTIVE_HTML",
  ]);

  it.each(RESOURCE_TYPES)(
    "checks managed storage support for %s",
    (type) => {
      expect(
        isManagedAssetResourceType(type),
      ).toBe(
        supportedTypes.has(type),
      );
    },
  );
});

describe("managed asset size", () => {
  it.each([
    1,
    1024,
    10_000_000,
    Number.MAX_SAFE_INTEGER,
  ])("accepts size %s", (sizeBytes) => {
    expect(
      isValidAssetSize(sizeBytes),
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])("rejects size %s", (sizeBytes) => {
    expect(
      isValidAssetSize(sizeBytes),
    ).toBe(false);
  });
});

describe("managed asset checksum", () => {
  it("accepts a normalized SHA-256 digest", () => {
    expect(
      isValidAssetChecksum(checksum),
    ).toBe(true);
  });

  it.each([
    "",
    "a".repeat(63),
    "a".repeat(65),
    "g".repeat(64),
    "A".repeat(64),
    "a".repeat(64) + " ",
  ])("rejects malformed digest", (value) => {
    expect(
      isValidAssetChecksum({
        algorithm: "SHA256",
        value,
      }),
    ).toBe(false);
  });
});

describe("private asset storage keys", () => {
  it("creates a deterministic private key", () => {
    expect(
      createAssetStorageKey(assetId),
    ).toBe(storageKey);
  });

  it("accepts a generated storage key", () => {
    expect(
      isValidAssetStorageKey(storageKey),
    ).toBe(true);
  });

  it.each([
    "",
    "invalid-id",
    "../document.pdf",
    "/tmp/document.pdf",
    "document.pdf",
    "teacher@example.com",
    assetId.toUpperCase(),
  ])(
    "rejects invalid asset identifier %s",
    (value) => {
      expect(() =>
        createAssetStorageKey(value),
      ).toThrow(
        "Invalid managed asset identifier.",
      );
    },
  );

  it.each([
    "",
    assetId,
    "content/assets/",
    "content/assets/../document.pdf",
    "content/assets/%2e%2e/document.pdf",
    "content/assets/../../secret",
    "content/assets/document.pdf",
    `${storageKey}/extra`,
    `/${storageKey}`,
    `content\\assets\\${assetId}`,
  ])("rejects invalid storage key %s", (key) => {
    expect(
      isValidAssetStorageKey(key),
    ).toBe(false);
  });
});

describe("managed asset reference eligibility", () => {
  it.each(ASSET_STATUSES)(
    "checks reference eligibility for %s",
    (status) => {
      expect(
        canReferenceManagedAsset(
          {
            status,
            resourceType: "DOCUMENT",
          },
          "DOCUMENT",
        ),
      ).toBe(status === "READY");
    },
  );

  it("rejects a mismatched resource type", () => {
    expect(
      canReferenceManagedAsset(
        {
          status: "READY",
          resourceType: "DOCUMENT",
        },
        "IMAGE",
      ),
    ).toBe(false);
  });

  it("rejects native text references", () => {
    expect(
      canReferenceManagedAsset(
        {
          status: "READY",
          resourceType: "DOCUMENT",
        },
        "TEXT",
      ),
    ).toBe(false);
  });

  it("rejects external video references", () => {
    expect(
      canReferenceManagedAsset(
        {
          status: "READY",
          resourceType: "DOCUMENT",
        },
        "EXTERNAL_VIDEO",
      ),
    ).toBe(false);
  });

  it("allows a matching image reference", () => {
    expect(
      canReferenceManagedAsset(
        {
          status: "READY",
          resourceType: "IMAGE",
        },
        "IMAGE",
      ),
    ).toBe(true);
  });
});

describe("managed asset deletion", () => {
  it.each(ASSET_STATUSES)(
    "checks deletion eligibility for %s",
    (status) => {
      expect(
        canBeginAssetDeletion(status, 0),
      ).toBe(
        status === "READY" ||
        status === "FAILED",
      );
    },
  );

  it.each([
    1,
    2,
    100,
  ])(
    "rejects deletion with %s references",
    (referenceCount) => {
      expect(
        canBeginAssetDeletion(
          "READY",
          referenceCount,
        ),
      ).toBe(false);
    },
  );

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
  ])(
    "rejects invalid reference count %s",
    (referenceCount) => {
      expect(
        canBeginAssetDeletion(
          "READY",
          referenceCount,
        ),
      ).toBe(false);
    },
  );

  it("protects references from historical capsule versions", () => {
    const historicalReferences = 1;

    expect(
      canBeginAssetDeletion(
        "READY",
        historicalReferences,
      ),
    ).toBe(false);
  });
});

describe("stored asset metadata verification", () => {
  it("accepts matching storage metadata", () => {
    expect(
      matchesStoredAssetMetadata(
        validAsset,
        validStoredObject,
      ),
    ).toBe(true);
  });

  it("rejects a mismatched object key", () => {
    expect(
      matchesStoredAssetMetadata(
        validAsset,
        {
          ...validStoredObject,
          key: "content/assets/another-file",
        },
      ),
    ).toBe(false);
  });

  it("rejects a mismatched content type", () => {
    expect(
      matchesStoredAssetMetadata(
        validAsset,
        {
          ...validStoredObject,
          contentType: "image/png",
        },
      ),
    ).toBe(false);
  });

  it("rejects a mismatched file size", () => {
    expect(
      matchesStoredAssetMetadata(
        validAsset,
        {
          ...validStoredObject,
          sizeBytes: 2048,
        },
      ),
    ).toBe(false);
  });

  it("rejects a mismatched checksum", () => {
    expect(
      matchesStoredAssetMetadata(
        validAsset,
        {
          ...validStoredObject,
          checksum: {
            algorithm: "SHA256",
            value: "b".repeat(64),
          },
        },
      ),
    ).toBe(false);
  });

  it("rejects a malformed expected checksum", () => {
    expect(
      matchesStoredAssetMetadata(
        {
          ...validAsset,
          checksum: {
            algorithm: "SHA256",
            value: "invalid",
          },
        },
        validStoredObject,
      ),
    ).toBe(false);
  });

  it("rejects matching but invalid storage keys", () => {
    expect(
      matchesStoredAssetMetadata(
        {
          ...validAsset,
          storageKey: "../secret",
        },
        {
          ...validStoredObject,
          key: "../secret",
        },
      ),
    ).toBe(false);
  });

  it("rejects matching but empty files", () => {
    expect(
      matchesStoredAssetMetadata(
        {
          ...validAsset,
          sizeBytes: 0,
        },
        {
          ...validStoredObject,
          sizeBytes: 0,
        },
      ),
    ).toBe(false);
  });

  it("rejects matching but empty content types", () => {
    expect(
      matchesStoredAssetMetadata(
        {
          ...validAsset,
          contentType: "",
        },
        {
          ...validStoredObject,
          contentType: "",
        },
      ),
    ).toBe(false);
  });
});

describe("managed asset finalization", () => {
  it.each(ASSET_STATUSES)(
    "checks finalization eligibility for %s",
    (status) => {
      expect(
        canFinalizeManagedAsset(
          {
            ...validAsset,
            status,
          },
          validStoredObject,
        ),
      ).toBe(status === "PENDING");
    },
  );

  it("rejects finalization with incorrect metadata", () => {
    expect(
      canFinalizeManagedAsset(
        validAsset,
        {
          ...validStoredObject,
          sizeBytes: 2048,
        },
      ),
    ).toBe(false);
  });
});

describe("normalized storage errors", () => {
  it("preserves the storage error code", () => {
    const error = new StorageError(
      "NOT_FOUND",
      "Object not found.",
    );

    expect(error.code).toBe("NOT_FOUND");
  });

  it("preserves the error name and message", () => {
    const error = new StorageError(
      "ACCESS_DENIED",
      "Access denied.",
    );

    expect(error.name).toBe("StorageError");
    expect(error.message).toBe("Access denied.");
  });

  it("extends the standard Error class", () => {
    expect(
      new StorageError(
        "PROVIDER_UNAVAILABLE",
        "Storage unavailable.",
      ),
    ).toBeInstanceOf(Error);
  });
});
