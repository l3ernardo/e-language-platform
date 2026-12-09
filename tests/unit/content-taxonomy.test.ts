
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  CONTENT_CATEGORIES,
  CONTENT_CATEGORY_LABELS,
  CONTENT_SKILLS,
  CONTENT_LEVELS,
  CONTENT_DURATION_OPTIONS,
  PEDAGOGICAL_SOURCES,
  PEDAGOGICAL_SOURCE_LABELS,
  PEDAGOGICAL_RESOURCE_TYPES,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
  CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
  LEGACY_PEDAGOGICAL_RESOURCE_TYPES,
  getPedagogicalResourceTypeOptions,
  normalizeTaxonomyTerm,
  getTaxonomySkillOptions,
} from "@/lib/content/content-taxonomy";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

describe("content taxonomy", () => {
  it("provides a label for every content category", () => {
    for (const category of CONTENT_CATEGORIES) {
      expect(
        CONTENT_CATEGORY_LABELS[category],
      ).toBeTruthy();
    }
  });

  it("provides a label for every pedagogical source", () => {
    for (const source of PEDAGOGICAL_SOURCES) {
      expect(
        PEDAGOGICAL_SOURCE_LABELS[source],
      ).toBeTruthy();
    }
  });

  it("provides a label for every resource type", () => {
    for (
      const type of PEDAGOGICAL_RESOURCE_TYPES
    ) {
      expect(
        PEDAGOGICAL_RESOURCE_TYPE_LABELS[type],
      ).toBeTruthy();
    }
  });

  it("provides the expected language skills", () => {
    expect(CONTENT_SKILLS).toEqual([
      "Reading",
      "Writing",
      "Speaking",
      "Listening",
      "Grammar",
      "Vocabulary",
      "Pronunciation",
    ]);
  });

  it("provides the expected proficiency levels", () => {
    expect(CONTENT_LEVELS).toEqual([
      "Beginner",
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
    ]);
  });

  it("preserves existing duration options", () => {
    expect(CONTENT_DURATION_OPTIONS).toEqual([
      5, 10, 15, 20, 30, 60,
    ]);
  });

  it("normalizes classification terms", () => {
    expect(
      normalizeTaxonomyTerm("  READING  "),
    ).toBe("reading");
  });

  it("provides standard skills for an empty library", () => {
    expect(
      getTaxonomySkillOptions([]),
    ).toEqual([...CONTENT_SKILLS]);
  });

  it("preserves historical custom skills", () => {
    const options =
      getTaxonomySkillOptions([
        "Pronunciation",
        "Critical Thinking",
      ]);

    expect(options).toContain(
      "Pronunciation",
    );

    expect(options).toContain(
      "Critical Thinking",
    );
  });

  it("deduplicates skills case-insensitively", () => {
    const options =
      getTaxonomySkillOptions([
        "reading",
        "READING",
        " Reading ",
        "Pronunciation",
        "pronunciation",
      ]);

    expect(
      options.filter(
        (value) =>
          value.toLowerCase() === "reading",
      ),
    ).toEqual(["Reading"]);

    expect(
      options.filter(
        (value) =>
          value.toLowerCase() ===
          "pronunciation",
      ),
    ).toEqual(["Pronunciation"]);
  });

  it("exposes the nine approved resource types", () => {
    expect(
      CURRENT_PEDAGOGICAL_RESOURCE_TYPES.map(
        (type) =>
          PEDAGOGICAL_RESOURCE_TYPE_LABELS[type],
      ),
    ).toEqual([
      "Printable worksheet",
      "Interactive task",
      "Video lesson",
      "Audio",
      "Reading text",
      "Grammar review",
      "Vocabulary sheet",
      "Speaking activity",
      "Quiz / Assessment",
    ]);
  });

  it("accepts the new resource classifications", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          "SPEAKING_ACTIVITY",
          "QUIZ_ASSESSMENT",
        ],
      });

    expect(
      result.pedagogicalResourceTypes,
    ).toEqual([
      "SPEAKING_ACTIVITY",
      "QUIZ_ASSESSMENT",
    ]);
  });

  it("preserves historical resource classifications", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          ...LEGACY_PEDAGOGICAL_RESOURCE_TYPES,
        ],
      });

    expect(
      result.pedagogicalResourceTypes,
    ).toEqual([
      "PRESENTATION",
      "REFERENCE_MATERIAL",
      "GAME",
    ]);
  });

  it("preserves existing audio and reading identifiers", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          "AUDIO_FILE",
          "READING_MATERIAL",
        ],
      });

    expect(
      result.pedagogicalResourceTypes,
    ).toEqual([
      "AUDIO_FILE",
      "READING_MATERIAL",
    ]);

    expect(
      PEDAGOGICAL_RESOURCE_TYPE_LABELS.AUDIO_FILE,
    ).toBe("Audio");

    expect(
      PEDAGOGICAL_RESOURCE_TYPE_LABELS.READING_MATERIAL,
    ).toBe("Reading text");
  });

  it("offers only current resource types for new materials", () => {
    expect(
      getPedagogicalResourceTypeOptions(),
    ).toEqual([
      ...CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
    ]);
  });

  it("preserves selected historical resource options", () => {
    const options =
      getPedagogicalResourceTypeOptions([
        "GAME",
        "AUDIO_FILE",
      ]);

    expect(options).toContain("GAME");

    expect(options).toContain("AUDIO_FILE");

    expect(options).not.toContain(
      "PRESENTATION",
    );

    expect(options).not.toContain(
      "REFERENCE_MATERIAL",
    );
  });

  it("does not duplicate current resource options", () => {
    const options =
      getPedagogicalResourceTypeOptions([
        "AUDIO_FILE",
        "READING_MATERIAL",
      ]);

    expect(options).toEqual([
      ...CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
    ]);
  });

  it("supports multiple current resource classifications", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          ...CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
        ],
      });

    expect(
      result.pedagogicalResourceTypes,
    ).toHaveLength(9);
  });

  it("rejects unknown resource classifications", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        pedagogicalResourceTypes: [
          "UNKNOWN_RESOURCE",
        ],
      }).success,
    ).toBe(false);
  });
});
