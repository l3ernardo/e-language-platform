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
  normalizeTaxonomyTerm,
  getTaxonomySkillOptions,
} from "@/lib/content/content-taxonomy";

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
});