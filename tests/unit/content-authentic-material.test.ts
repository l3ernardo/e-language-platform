
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
  resolveAuthenticMaterial,
} from "@/lib/content/content-metadata";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

describe("independent authentic material classification", () => {
  it("preserves unclassified historical metadata", () => {
    const metadata =
      createEmptyPedagogicalMetadata();

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBeNull();
  });

  it("accepts explicit authentic material", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        isAuthenticMaterial: true,
      });

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBe(true);
  });

  it("accepts explicit non-authentic material", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        isAuthenticMaterial: false,
      });

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBe(false);
  });

  it("accepts an unclassified null value", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        isAuthenticMaterial: null,
      });

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBeNull();
  });

  it("recognizes historical authentic source values", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "AUTHENTIC_MATERIAL",
      });

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBe(true);

    expect(
      metadata.isAuthenticMaterial,
    ).toBeUndefined();
  });

  it("prioritizes explicit authenticity over legacy source", () => {
    expect(
      resolveAuthenticMaterial({
        pedagogicalSource: "AUTHENTIC_MATERIAL",
        isAuthenticMaterial: false,
      }),
    ).toBe(false);
  });

  it("does not assume external content is authentic", () => {
    expect(
      resolveAuthenticMaterial({
        pedagogicalSource: "EXTERNAL_CONTENT",
      }),
    ).toBeNull();
  });

  it("allows authenticity independently of every current source", () => {
    for (const source of [
      "NATIVE_RESOURCE",
      "TEACHER_MADE_RESOURCE",
      "EXTERNAL_CONTENT",
    ] as const) {
      const metadata =
        pedagogicalMetadataSchema.parse({
          pedagogicalSource: source,
          isAuthenticMaterial: true,
        });

      expect(
        metadata.pedagogicalSource,
      ).toBe(source);

      expect(
        resolveAuthenticMaterial(metadata),
      ).toBe(true);
    }
  });

  it("preserves explicit false through JSON serialization", () => {
    const original =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "EXTERNAL_CONTENT",
        isAuthenticMaterial: false,
      });

    const restored =
      pedagogicalMetadataSchema.parse(
        JSON.parse(
          JSON.stringify(original),
        ),
      );

    expect(
      restored.isAuthenticMaterial,
    ).toBe(false);
  });

  it("rejects invalid authenticity values", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        isAuthenticMaterial: "true",
      }).success,
    ).toBe(false);
  });

  it("does not modify historical metadata during resolution", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource: "AUTHENTIC_MATERIAL",
      });

    const before =
      JSON.stringify(metadata);

    resolveAuthenticMaterial(metadata);

    expect(
      JSON.stringify(metadata),
    ).toBe(before);
  });
});
