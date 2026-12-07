
import { describe, expect, it } from "vitest";

import {
  addLearningResourceSchema,
  archiveLearningCapsuleSchema,
  contentLibraryFilterSchema,
  createCapsuleVersionSchema,
  createContentPackSchema,
  createLearningCapsuleSchema,
  externalResourceUrlSchema,
  learningResourceSchema,
  publishCapsuleVersionSchema,
  removeLearningResourceSchema,
  updateCapsuleVersionSchema,
  updateContentPackSchema,
  updateLearningResourceSchema,
} from "@/lib/validations/content.schema";

import {
  RESOURCE_SOURCES,
  RESOURCE_TYPES,
} from "@/lib/content/content-types";

import {
  isResourceSourceAllowed,
} from "@/lib/content/content-domain";

const contentPackId =
  "550e8400-e29b-41d4-a716-446655440001";

const capsuleId =
  "550e8400-e29b-41d4-a716-446655440002";

const capsuleVersionId =
  "550e8400-e29b-41d4-a716-446655440003";

const resourceId =
  "550e8400-e29b-41d4-a716-446655440004";

const assetId =
  "550e8400-e29b-41d4-a716-446655440005";

const validTextResource = {
  title: "Reading material",
  type: "TEXT",
  source: "NATIVE",
  position: 0,
  text: "Hello and welcome.",
};

const validFileResource = {
  title: "Learning document",
  type: "DOCUMENT",
  source: "FILE",
  position: 0,
  assetId,
};

const validExternalResource = {
  title: "Interactive activity",
  type: "EXTERNAL_ACTIVITY",
  source: "EXTERNAL",
  position: 0,
  url: "https://example.com/activity",
};

describe("content pack validation", () => {
  it("accepts a valid content pack", () => {
    expect(
      createContentPackSchema.safeParse({
        title: "English Content Pack",
      }).success,
    ).toBe(true);
  });

  it("normalizes surrounding whitespace", () => {
    expect(
      createContentPackSchema.parse({
        title: "  English Content Pack  ",
      }).title,
    ).toBe("English Content Pack");
  });

  it.each(["", " ", "   "])(
    "rejects an empty title",
    (title) => {
      expect(
        createContentPackSchema.safeParse({
          title,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects an excessively long title", () => {
    expect(
      createContentPackSchema.safeParse({
        title: "a".repeat(201),
      }).success,
    ).toBe(false);
  });

  it("rejects an excessively long description", () => {
    expect(
      createContentPackSchema.safeParse({
        title: "Content Pack",
        description: "a".repeat(5001),
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled ownership", () => {
    expect(
      createContentPackSchema.safeParse({
        title: "Content Pack",
        ownerId: "another-teacher",
      }).success,
    ).toBe(false);
  });

  it("accepts a valid content pack update", () => {
    expect(
      updateContentPackSchema.safeParse({
        contentPackId,
        revision: 0,
        title: "Updated Content Pack",
      }).success,
    ).toBe(true);
  });

  it("rejects a content pack update without a revision", () => {
    expect(
      updateContentPackSchema.safeParse({
        contentPackId,
        title: "Updated Content Pack",
      }).success,
    ).toBe(false);
  });
});

describe("learning capsule validation", () => {
  it("accepts a capsule without a content pack", () => {
    expect(
      createLearningCapsuleSchema.safeParse({
        title: "Introducing yourself",
      }).success,
    ).toBe(true);
  });

  it("accepts a capsule with a content pack", () => {
    expect(
      createLearningCapsuleSchema.safeParse({
        title: "Introducing yourself",
        contentPackId,
      }).success,
    ).toBe(true);
  });

  it("rejects an invalid content pack identifier", () => {
    expect(
      createLearningCapsuleSchema.safeParse({
        title: "Introducing yourself",
        contentPackId: "invalid-id",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled publication status", () => {
    expect(
      createLearningCapsuleSchema.safeParse({
        title: "Introducing yourself",
        status: "PUBLISHED",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled authorship", () => {
    expect(
      createLearningCapsuleSchema.safeParse({
        title: "Introducing yourself",
        authorId: "another-user",
      }).success,
    ).toBe(false);
  });

  it("accepts a valid capsule version update", () => {
    expect(
      updateCapsuleVersionSchema.safeParse({
        capsuleId,
        capsuleVersionId,
        revision: 1,
        title: "Updated capsule",
      }).success,
    ).toBe(true);
  });
});

describe("external resource URL validation", () => {
  it.each([
    "https://example.com/video",
    "https://example.com/activity?id=123",
    "https://example.com/presentation#slide-1",
  ])("accepts %s", (url) => {
    expect(
      externalResourceUrlSchema.safeParse(url)
        .success,
    ).toBe(true);
  });

  it.each([
    "",
    "not-a-url",
    "http://example.com/video",
    "javascript:alert(1)",
    "data:text/html,example",
    "file:///example.pdf",
    "ftp://example.com/file",
    "https://user:password@example.com",
    "https://example.com:8443/file",
    "//example.com/video",
  ])("rejects %s", (url) => {
    expect(
      externalResourceUrlSchema.safeParse(url)
        .success,
    ).toBe(false);
  });

  it("normalizes URL whitespace", () => {
    expect(
      externalResourceUrlSchema.parse(
        "  https://example.com/video  ",
      ),
    ).toBe("https://example.com/video");
  });
});

describe("native text resource validation", () => {
  it("accepts valid native text", () => {
    expect(
      learningResourceSchema.safeParse(
        validTextResource,
      ).success,
    ).toBe(true);
  });

  it("defaults download permission to false", () => {
    expect(
      learningResourceSchema.parse(
        validTextResource,
      ).allowDownload,
    ).toBe(false);
  });

  it.each(["", " ", "   "])(
    "rejects empty text content",
    (text) => {
      expect(
        learningResourceSchema.safeParse({
          ...validTextResource,
          text,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects excessive text length", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validTextResource,
        text: "a".repeat(100_001),
      }).success,
    ).toBe(false);
  });

  it("rejects managed file download permission", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validTextResource,
        allowDownload: true,
      }).success,
    ).toBe(false);
  });

  it("rejects unexpected asset identifiers", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validTextResource,
        assetId,
      }).success,
    ).toBe(false);
  });
});

describe("file resource validation", () => {
  it.each([
    "DOCUMENT",
    "IMAGE",
    "AUDIO",
    "PRESENTATION",
  ])("accepts file resource type %s", (type) => {
    expect(
      learningResourceSchema.safeParse({
        ...validFileResource,
        type,
      }).success,
    ).toBe(true);
  });

  it("defaults download permission to false", () => {
    expect(
      learningResourceSchema.parse(
        validFileResource,
      ).allowDownload,
    ).toBe(false);
  });

  it("accepts explicit download permission", () => {
    expect(
      learningResourceSchema.parse({
        ...validFileResource,
        allowDownload: true,
      }).allowDownload,
    ).toBe(true);
  });

  it("rejects invalid asset identifiers", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validFileResource,
        assetId: "invalid-id",
      }).success,
    ).toBe(false);
  });

  it("rejects client-provided storage keys", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validFileResource,
        storageKey: "private/document.pdf",
      }).success,
    ).toBe(false);
  });

  it("rejects arbitrary file URLs", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validFileResource,
        url: "https://example.com/file.pdf",
      }).success,
    ).toBe(false);
  });
});

describe("external resource validation", () => {
  it.each([
    "EXTERNAL_VIDEO",
    "EXTERNAL_ACTIVITY",
    "PRESENTATION",
  ])(
    "accepts external resource type %s",
    (type) => {
      expect(
        learningResourceSchema.safeParse({
          ...validExternalResource,
          type,
        }).success,
      ).toBe(true);
    },
  );

  it("rejects managed download permission", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validExternalResource,
        allowDownload: true,
      }).success,
    ).toBe(false);
  });

  it("rejects insecure URLs", () => {
    expect(
      learningResourceSchema.safeParse({
        ...validExternalResource,
        url: "http://example.com/activity",
      }).success,
    ).toBe(false);
  });
});

describe("domain and schema consistency", () => {
  const resourceCases = RESOURCE_TYPES.flatMap(
    (type) =>
      RESOURCE_SOURCES.map((source) => ({
        type,
        source,
      })),
  );

  it.each(resourceCases)(
    "$type with $source matches domain rules",
    ({ type, source }) => {
      const base =
        source === "NATIVE"
          ? validTextResource
          : source === "FILE"
            ? validFileResource
            : validExternalResource;

      const result =
        learningResourceSchema.safeParse({
          ...base,
          type,
          source,
        });

      expect(result.success).toBe(
        isResourceSourceAllowed(type, source),
      );
    },
  );
});

describe("resource mutation validation", () => {
  const baseInput = {
    capsuleId,
    capsuleVersionId,
    revision: 0,
  };

  it("accepts adding a valid resource", () => {
    expect(
      addLearningResourceSchema.safeParse({
        ...baseInput,
        resource: validTextResource,
      }).success,
    ).toBe(true);
  });

  it("accepts updating a valid resource", () => {
    expect(
      updateLearningResourceSchema.safeParse({
        ...baseInput,
        resourceId,
        resource: validFileResource,
      }).success,
    ).toBe(true);
  });

  it("accepts removing a resource", () => {
    expect(
      removeLearningResourceSchema.safeParse({
        ...baseInput,
        resourceId,
      }).success,
    ).toBe(true);
  });

  it("rejects an invalid resource identifier", () => {
    expect(
      removeLearningResourceSchema.safeParse({
        ...baseInput,
        resourceId: "invalid-id",
      }).success,
    ).toBe(false);
  });

  it.each([-1, 1.5, NaN, Infinity, 2_147_483_648])(
    "rejects resource position %s",
    (position) => {
      expect(
        learningResourceSchema.safeParse({
          ...validTextResource,
          position,
        }).success,
      ).toBe(false);
    },
  );
});

describe("publication and version validation", () => {
  it("accepts a valid publication request", () => {
    expect(
      publishCapsuleVersionSchema.safeParse({
        capsuleId,
        capsuleVersionId,
        revision: 0,
      }).success,
    ).toBe(true);
  });

  it("accepts a valid new-version request", () => {
    expect(
      createCapsuleVersionSchema.safeParse({
        capsuleId,
        sourceVersionId: capsuleVersionId,
        revision: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts a valid archive request", () => {
    expect(
      archiveLearningCapsuleSchema.safeParse({
        capsuleId,
        revision: 1,
      }).success,
    ).toBe(true);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    2_147_483_648,
  ])("rejects revision %s", (revision) => {
    expect(
      publishCapsuleVersionSchema.safeParse({
        capsuleId,
        capsuleVersionId,
        revision,
      }).success,
    ).toBe(false);
  });

  it("rejects a publication request without a version identifier", () => {
    expect(
      publishCapsuleVersionSchema.safeParse({
        capsuleId,
        revision: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled publication timestamps", () => {
    expect(
      publishCapsuleVersionSchema.safeParse({
        capsuleId,
        capsuleVersionId,
        revision: 0,
        publishedAt: new Date(),
      }).success,
    ).toBe(false);
  });
});

describe("content library search validation", () => {
  it("provides default pagination", () => {
    expect(
      contentLibraryFilterSchema.parse({}),
    ).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("accepts combined content filters", () => {
    expect(
      contentLibraryFilterSchema.safeParse({
        search: "introductions",
        status: "PUBLISHED",
        contentPackId,
        resourceType: "AUDIO",
        page: 2,
        pageSize: 50,
      }).success,
    ).toBe(true);
  });

  it("trims search terms", () => {
    expect(
      contentLibraryFilterSchema.parse({
        search: "  introductions  ",
      }).search,
    ).toBe("introductions");
  });

  it.each([0, -1, 1.5, 10_001])(
    "rejects page %s",
    (page) => {
      expect(
        contentLibraryFilterSchema.safeParse({
          page,
        }).success,
      ).toBe(false);
    },
  );

  it.each([0, -1, 1.5, 101])(
    "rejects page size %s",
    (pageSize) => {
      expect(
        contentLibraryFilterSchema.safeParse({
          pageSize,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects unsupported content status", () => {
    expect(
      contentLibraryFilterSchema.safeParse({
        status: "DELETED",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported resource types", () => {
    expect(
      contentLibraryFilterSchema.safeParse({
        resourceType: "QUIZ",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled teacher scope", () => {
    expect(
      contentLibraryFilterSchema.safeParse({
        teacherId: "another-teacher",
      }).success,
    ).toBe(false);
  });

  it("rejects excessively long search terms", () => {
    expect(
      contentLibraryFilterSchema.safeParse({
        search: "a".repeat(201),
      }).success,
    ).toBe(false);
  });
});
