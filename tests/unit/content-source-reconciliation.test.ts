
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  CURRENT_PEDAGOGICAL_SOURCES,
  PEDAGOGICAL_SOURCE_LABELS,
  getPedagogicalSourceOptions,
} from "@/lib/content/content-taxonomy";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

describe("content source reconciliation", () => {
  it("exposes the three approved sources", () => {
    expect(
      CURRENT_PEDAGOGICAL_SOURCES.map(
        (source) =>
          PEDAGOGICAL_SOURCE_LABELS[source],
      ),
    ).toEqual([
      "Platform Content",
      "Teacher-made",
      "External Content",
    ]);
  });

  it("accepts External Content metadata", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "EXTERNAL_CONTENT",
      });

    expect(metadata.pedagogicalSource).toBe(
      "EXTERNAL_CONTENT",
    );
  });

  it("preserves historical native source values", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "NATIVE_RESOURCE",
      });

    expect(metadata.pedagogicalSource).toBe(
      "NATIVE_RESOURCE",
    );
  });

  it("preserves historical authentic material values", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "AUTHENTIC_MATERIAL",
      });

    expect(metadata.pedagogicalSource).toBe(
      "AUTHENTIC_MATERIAL",
    );
  });

  it("does not offer legacy sources for new materials", () => {
    expect(
      getPedagogicalSourceOptions(),
    ).toEqual([
      ...CURRENT_PEDAGOGICAL_SOURCES,
    ]);
  });

  it("retains legacy options for historical materials", () => {
    expect(
      getPedagogicalSourceOptions(
        "AUTHENTIC_MATERIAL",
      ),
    ).toEqual([
      ...CURRENT_PEDAGOGICAL_SOURCES,
      "AUTHENTIC_MATERIAL",
    ]);
  });

  it("does not expose legacy options for current materials", () => {
    expect(
      getPedagogicalSourceOptions(
        "TEACHER_MADE_RESOURCE",
      ),
    ).not.toContain("AUTHENTIC_MATERIAL");
  });

  it("rejects unsupported source values", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        pedagogicalSource: "INVALID_SOURCE",
      }).success,
    ).toBe(false);
  });
});
