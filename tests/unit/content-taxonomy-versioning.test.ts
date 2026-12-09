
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
  resolveAuthenticMaterial,
} from "@/lib/content/content-metadata";

import {
  resolveDiscoveryCategory,
} from "@/lib/content/content-taxonomy";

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

    expect(
      result.isAuthenticMaterial,
    ).toBeUndefined();
  });

  it("preserves historical taxonomy through JSON serialization", () => {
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

  it("preserves legacy Learning Cycle metadata alongside current classifications", () => {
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
        isAuthenticMaterial: false,
      });

    expect(
      legacy.pedagogicalSource,
    ).toBeUndefined();

    expect(
      classified.pedagogicalSource,
    ).toBe("NATIVE_RESOURCE");

    expect(
      resolveAuthenticMaterial(legacy),
    ).toBeNull();

    expect(
      resolveAuthenticMaterial(classified),
    ).toBe(false);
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

  it("serializes the complete current taxonomy", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        category: "LEARNING_CAPSULE",

        pedagogicalSource:
          "EXTERNAL_CONTENT",

        isAuthenticMaterial: true,

        pedagogicalResourceTypes: [
          "SPEAKING_ACTIVITY",
          "QUIZ_ASSESSMENT",
          "AUDIO_FILE",
        ],

        skills: [
          "Speaking",
          "Pronunciation",
        ],

        proficiency: [
          {
            framework: "CEFR",
            level: "B1",
          },
        ],

        learningObjectives: [
          "Participate in everyday conversations.",
        ],

        topics: ["Travel"],

        audiences: ["Adults"],

        keywords: [
          "conversation",
          "pronunciation",
        ],

        languageCode: "en",

        estimatedDurationMinutes: 20,
      });

    const restored =
      pedagogicalMetadataSchema.parse(
        JSON.parse(
          JSON.stringify(metadata),
        ),
      );

    expect(restored).toEqual(metadata);

    expect(
      restored.isAuthenticMaterial,
    ).toBe(true);
  });

  it("preserves every historical resource classification", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          "PRESENTATION",
          "REFERENCE_MATERIAL",
          "GAME",
          "READING_MATERIAL",
          "AUDIO_FILE",
        ],
      });

    expect(
      metadata.pedagogicalResourceTypes,
    ).toEqual([
      "PRESENTATION",
      "REFERENCE_MATERIAL",
      "GAME",
      "READING_MATERIAL",
      "AUDIO_FILE",
    ]);
  });

  it("resolves historical categories without rewriting metadata", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        category: "TEACHER_MADE_MATERIAL",
      });

    expect(
      resolveDiscoveryCategory(
        metadata.category,
      ),
    ).toBe("LEARNING_CAPSULE");

    expect(metadata.category).toBe(
      "TEACHER_MADE_MATERIAL",
    );
  });

  it("resolves historical authenticity without inferring provenance", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource:
          "AUTHENTIC_MATERIAL",
      });

    expect(
      resolveAuthenticMaterial(metadata),
    ).toBe(true);

    expect(
      metadata.pedagogicalSource,
    ).toBe("AUTHENTIC_MATERIAL");

    expect(
      metadata.isAuthenticMaterial,
    ).toBeUndefined();
  });

  it("preserves original metadata when constructing a reclassified draft", () => {
    const original =
      pedagogicalMetadataSchema.parse({
        category: "TEACHER_MADE_MATERIAL",

        pedagogicalSource:
          "AUTHENTIC_MATERIAL",

        pedagogicalResourceTypes: [
          "GAME",
          "READING_MATERIAL",
        ],

        learningCycleStages: [
          "EXPLORE",
          "CONNECT",
        ],

        skills: ["Reading"],

        topics: ["Travel"],
      });

    const originalSnapshot =
      JSON.stringify(original);

    const draft =
      pedagogicalMetadataSchema.parse({
        ...original,

        category: "LEARNING_CAPSULE",

        pedagogicalSource:
          "EXTERNAL_CONTENT",

        isAuthenticMaterial: true,

        pedagogicalResourceTypes: [
          "READING_MATERIAL",
          "SPEAKING_ACTIVITY",
        ],

        skills: [
          ...original.skills,
          "Pronunciation",
        ],
      });

    expect(
      JSON.stringify(original),
    ).toBe(originalSnapshot);

    expect(draft.category).toBe(
      "LEARNING_CAPSULE",
    );

    expect(draft.pedagogicalSource).toBe(
      "EXTERNAL_CONTENT",
    );

    expect(
      resolveAuthenticMaterial(draft),
    ).toBe(true);

    expect(
      draft.learningCycleStages,
    ).toEqual([
      "EXPLORE",
      "CONNECT",
    ]);

    expect(draft.topics).toEqual([
      "Travel",
    ]);
  });

  it("keeps explicit non-authentic classification after serialization", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalSource:
          "EXTERNAL_CONTENT",

        isAuthenticMaterial: false,
      });

    const restored =
      pedagogicalMetadataSchema.parse(
        JSON.parse(
          JSON.stringify(metadata),
        ),
      );

    expect(
      restored.isAuthenticMaterial,
    ).toBe(false);

    expect(
      resolveAuthenticMaterial(restored),
    ).toBe(false);
  });

  it("supports historical and current resource classifications together", () => {
    const metadata =
      pedagogicalMetadataSchema.parse({
        pedagogicalResourceTypes: [
          "PRESENTATION",
          "GAME",
          "SPEAKING_ACTIVITY",
          "QUIZ_ASSESSMENT",
        ],
      });

    expect(
      metadata.pedagogicalResourceTypes,
    ).toEqual([
      "PRESENTATION",
      "GAME",
      "SPEAKING_ACTIVITY",
      "QUIZ_ASSESSMENT",
    ]);
  });

  it("rejects unsupported taxonomy values", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        pedagogicalSource: "UNKNOWN_SOURCE",
      }).success,
    ).toBe(false);

    expect(
      pedagogicalMetadataSchema.safeParse({
        category: "UNKNOWN_CATEGORY",
      }).success,
    ).toBe(false);

    expect(
      pedagogicalMetadataSchema.safeParse({
        pedagogicalResourceTypes: [
          "UNKNOWN_RESOURCE",
        ],
      }).success,
    ).toBe(false);

    expect(
      pedagogicalMetadataSchema.safeParse({
        isAuthenticMaterial: "yes",
      }).success,
    ).toBe(false);
  });

  it("preserves independent metadata fields during reclassification", () => {
    const original =
      pedagogicalMetadataSchema.parse({
        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "A2",
          },
        ],

        learningObjectives: [
          "Describe daily routines.",
        ],

        topics: ["Daily life"],

        audiences: ["Adults"],

        keywords: ["routines"],

        estimatedDurationMinutes: 10,

        learningCycleStages: ["REFLECT"],

        pedagogicalSource:
          "NATIVE_RESOURCE",
      });

    const updated =
      pedagogicalMetadataSchema.parse({
        ...original,

        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",

        isAuthenticMaterial: false,
      });

    expect(updated).toEqual({
      ...original,

      pedagogicalSource:
        "TEACHER_MADE_RESOURCE",

      isAuthenticMaterial: false,
    });
  });
});
