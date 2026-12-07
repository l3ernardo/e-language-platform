
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  canUseAssetReference,
  validateAssetReferences,
  filterSelectableAssets,
  getAssetDownloadUrl,
} from "@/lib/content/asset-reference-policy";

import type {
  AssetReferenceCandidate,
  RequestedAssetReference,
  AssetSelectionOption,
} from "@/lib/content/asset-reference-policy";

import type {
  AssetStatus,
} from "@/lib/storage/storage-types";

const teacherId = "teacher-001";

const assetId =
  "550e8400-e29b-41d4-a716-446655440001";

const secondAssetId =
  "550e8400-e29b-41d4-a716-446655440002";

const candidate: AssetReferenceCandidate = {
  id: assetId,

  ownerType: "TEACHER",

  ownerId: teacherId,

  resourceType: "DOCUMENT",

  status: "READY",

  storageProvider: "local",
};

const reference: RequestedAssetReference = {
  assetId,

  resourceType: "DOCUMENT",
};

describe("managed asset reference policy", () => {
  it("accepts an owned ready development asset", () => {
    expect(
      canUseAssetReference(
        candidate,
        teacherId,
        reference,
        true,
      ),
    ).toBe(true);
  });

  it("rejects assets when development access is disabled", () => {
    expect(
      canUseAssetReference(
        candidate,
        teacherId,
        reference,
        false,
      ),
    ).toBe(false);
  });

  it("rejects another teacher's asset", () => {
    expect(
      canUseAssetReference(
        candidate,
        "teacher-002",
        reference,
        true,
      ),
    ).toBe(false);
  });

  it("rejects mismatched asset identifiers", () => {
    expect(
      canUseAssetReference(
        candidate,
        teacherId,
        {
          ...reference,
          assetId: secondAssetId,
        },
        true,
      ),
    ).toBe(false);
  });

  it("rejects school-owned assets", () => {
    expect(
      canUseAssetReference(
        {
          ...candidate,
          ownerType: "SCHOOL",
        },
        teacherId,
        reference,
        true,
      ),
    ).toBe(false);
  });

  it("rejects unsupported storage providers", () => {
    expect(
      canUseAssetReference(
        {
          ...candidate,
          storageProvider: "s3",
        },
        teacherId,
        reference,
        true,
      ),
    ).toBe(false);
  });

  it.each<AssetStatus>([
    "PENDING",
    "FAILED",
    "DELETING",
    "DELETED",
  ])(
    "rejects assets with status %s",
    (status) => {
      expect(
        canUseAssetReference(
          {
            ...candidate,
            status,
          },
          teacherId,
          reference,
          true,
        ),
      ).toBe(false);
    },
  );

  it("rejects mismatched resource types", () => {
    expect(
      canUseAssetReference(
        candidate,
        teacherId,
        {
          ...reference,
          resourceType: "AUDIO",
        },
        true,
      ),
    ).toBe(false);
  });

  it("rejects native text as a managed asset", () => {
    expect(
      canUseAssetReference(
        {
          ...candidate,
          resourceType: "TEXT",
        },
        teacherId,
        {
          ...reference,
          resourceType: "TEXT",
        },
        true,
      ),
    ).toBe(false);
  });

  it("rejects external videos as managed assets", () => {
    expect(
      canUseAssetReference(
        {
          ...candidate,
          resourceType: "EXTERNAL_VIDEO",
        },
        teacherId,
        {
          ...reference,
          resourceType: "EXTERNAL_VIDEO",
        },
        true,
      ),
    ).toBe(false);
  });
});

describe("asset reference collection validation", () => {
  it("accepts content without managed files", () => {
    expect(
      validateAssetReferences(
        [],
        [],
        teacherId,
        false,
      ),
    ).toBe(true);
  });

  it("accepts all valid references", () => {
    expect(
      validateAssetReferences(
        [reference],
        [candidate],
        teacherId,
        true,
      ),
    ).toBe(true);
  });

  it("rejects references to missing assets", () => {
    expect(
      validateAssetReferences(
        [reference],
        [],
        teacherId,
        true,
      ),
    ).toBe(false);
  });

  it("allows reuse of the same valid asset", () => {
    expect(
      validateAssetReferences(
        [reference, reference],
        [candidate],
        teacherId,
        true,
      ),
    ).toBe(true);
  });

  it("rejects an unauthorized asset in a mixed collection", () => {
    expect(
      validateAssetReferences(
        [
          reference,

          {
            assetId: secondAssetId,
            resourceType: "DOCUMENT",
          },
        ],
        [
          candidate,

          {
            ...candidate,

            id: secondAssetId,

            ownerId: "teacher-002",
          },
        ],
        teacherId,
        true,
      ),
    ).toBe(false);
  });

  it("rejects conflicting types for one asset", () => {
    expect(
      validateAssetReferences(
        [
          reference,

          {
            assetId,

            resourceType: "IMAGE",
          },
        ],
        [candidate],
        teacherId,
        true,
      ),
    ).toBe(false);
  });

  it("rejects a deleted asset in a mixed collection", () => {
    expect(
      validateAssetReferences(
        [
          reference,

          {
            assetId: secondAssetId,

            resourceType: "DOCUMENT",
          },
        ],
        [
          candidate,

          {
            ...candidate,

            id: secondAssetId,

            status: "DELETED",
          },
        ],
        teacherId,
        true,
      ),
    ).toBe(false);
  });
});

describe("asset selection options", () => {
  const assets: AssetSelectionOption[] = [
    {
      id: assetId,
      originalFilename: "worksheet.pdf",
      resourceType: "DOCUMENT",
      contentType: "application/pdf",
      sizeBytes: 1024,
    },
    {
      id: secondAssetId,
      originalFilename: "illustration.png",
      resourceType: "IMAGE",
      contentType: "image/png",
      sizeBytes: 2048,
    },
  ];

  it("returns only matching documents", () => {
    expect(
      filterSelectableAssets(
        assets,
        "DOCUMENT",
      ),
    ).toEqual([assets[0]]);
  });

  it("returns only matching images", () => {
    expect(
      filterSelectableAssets(
        assets,
        "IMAGE",
      ),
    ).toEqual([assets[1]]);
  });

  it("returns no assets for native text", () => {
    expect(
      filterSelectableAssets(
        assets,
        "TEXT",
      ),
    ).toEqual([]);
  });

  it("returns no assets for external activities", () => {
    expect(
      filterSelectableAssets(
        assets,
        "EXTERNAL_ACTIVITY",
      ),
    ).toEqual([]);
  });

  it("supports an empty collection", () => {
    expect(
      filterSelectableAssets(
        [],
        "AUDIO",
      ),
    ).toEqual([]);
  });

  it("does not mutate the supplied assets", () => {
    const snapshot =
      structuredClone(assets);

    filterSelectableAssets(
      assets,
      "IMAGE",
    );

    expect(assets).toEqual(snapshot);
  });
});

describe("private asset URLs", () => {
  it("constructs an authenticated teacher API URL", () => {
    expect(
      getAssetDownloadUrl(assetId),
    ).toBe(
      `/api/teacher/content/assets/${assetId}`,
    );
  });

  it("encodes path separators", () => {
    expect(
      getAssetDownloadUrl("../private"),
    ).toBe(
      "/api/teacher/content/assets/..%2Fprivate",
    );
  });

  it("encodes query separators", () => {
    expect(
      getAssetDownloadUrl("asset?owner=other"),
    ).toBe(
      "/api/teacher/content/assets/asset%3Fowner%3Dother",
    );
  });
});
