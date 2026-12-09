import {
  describe,
  expect,
  it,
} from "vitest";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

describe("versioned content taxonomy", () => {
  it("reads legacy published metadata without new fields", () => {
    const historicalMetadata = {
      ...createEmptyPedagogicalMetadata(),

      skills: ["Speaking"],

      learningCycleStages: [
        "EXPLORE",
        "CONNECT",
      ],
    };

    const result =
      pedagogicalMetadataSchema.parse(
        historicalMetadata,
      );

    expect(result.skills).toEqual([
      "Speaking",
    ]);

    expect(result.learningCycleStages).toEqual([
      "EXPLORE",
      "CONNECT",
    ]);

    expect(result.category).toBeUndefined();
  });

  it("preserves the new taxonomy through JSON serialization", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        category: "TEACHER_MADE_MATERIAL",

        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",

        pedagogicalResourceTypes: [
          "PRINTABLE_WORKSHEET",
          "GRAMMAR_REVIEW",
        ],

        skills: ["Grammar"],

        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
        ],

        learningObjectives: [
          "Form simple present statements.",
        ],

        estimatedDurationMinutes: 15,
      });

    const persisted =
      JSON.parse(JSON.stringify(metadata));

    expect(
      pedagogicalMetadataSchema.parse(
        persisted,
      ),
    ).toEqual(metadata);
  });

  it("preserves legacy Learning Cycle metadata alongside new classifications", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        learningCycleStages: [
          "PRACTISE",
        ],

        category: "LEARNING_CAPSULE",

        pedagogicalSource:
          "NATIVE_RESOURCE",

        pedagogicalResourceTypes: [
          "INTERACTIVE_TASK",
        ],
      });

    expect(
      metadata.learningCycleStages,
    ).toEqual(["PRACTISE"]);

    expect(metadata.category).toBe(
      "LEARNING_CAPSULE",
    );

    expect(
      metadata.pedagogicalResourceTypes,
    ).toEqual(["INTERACTIVE_TASK"]);
  });

  it("keeps absent classifications distinct from explicit classifications", () => {
    const legacy =
      pedagogicalMetadataSchema.parse({});

    const classified =
      pedagogicalMetadataSchema.parse({
        category: "LEARNING_CAPSULE",
        pedagogicalSource: "NATIVE_RESOURCE",
      });

    expect(
      legacy.pedagogicalSource,
    ).toBeUndefined();

    expect(
      classified.pedagogicalSource,
    ).toBe("NATIVE_RESOURCE");
  });

  it("can parse a new draft without changing the source metadata object", () => {
    const original =
      pedagogicalMetadataSchema.parse({
        skills: ["Reading"],

        learningCycleStages: [
          "EXPLORE",
        ],

        pedagogicalResourceTypes: [
          "READING_MATERIAL",
        ],
      });

    const updated =
      pedagogicalMetadataSchema.parse({
        ...original,

        skills: [
          ...original.skills,
          "Vocabulary",
        ],

        pedagogicalResourceTypes: [
          ...(original.pedagogicalResourceTypes ??
            []),

          "VOCABULARY_SHEET",
        ],
      });

    expect(original.skills).toEqual([
      "Reading",
    ]);

    expect(
      original.pedagogicalResourceTypes,
    ).toEqual(["READING_MATERIAL"]);

    expect(updated.skills).toEqual([
      "Reading",
      "Vocabulary",
    ]);

    expect(
      updated.learningCycleStages,
    ).toEqual(["EXPLORE"]);
  });
});