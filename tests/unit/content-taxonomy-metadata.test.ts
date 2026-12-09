import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  pedagogicalMetadataSchema,
  pedagogicalMetadataFilterSchema,
} from "@/lib/validations/content-metadata.schema";

describe("pedagogical taxonomy metadata", () => {
  it("preserves legacy empty metadata", () => {
    expect(
      pedagogicalMetadataSchema.parse({}),
    ).toEqual(
      createEmptyPedagogicalMetadata(),
    );
  });

  it("accepts existing Learning Cycle metadata", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        learningCycleStages: [
          "EXPLORE",
          "CONNECT",
        ],
      });

    expect(
      result.learningCycleStages,
    ).toEqual([
      "EXPLORE",
      "CONNECT",
    ]);
  });

  it("accepts a classified learning capsule", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        category: "LEARNING_CAPSULE",
        pedagogicalSource: "NATIVE_RESOURCE",
        pedagogicalResourceTypes: [
          "INTERACTIVE_TASK",
          "GRAMMAR_REVIEW",
        ],
        skills: ["Grammar"],
      });

    expect(result.category).toBe(
      "LEARNING_CAPSULE",
    );

    expect(
      result.pedagogicalSource,
    ).toBe("NATIVE_RESOURCE");

    expect(
      result.pedagogicalResourceTypes,
    ).toEqual([
      "INTERACTIVE_TASK",
      "GRAMMAR_REVIEW",
    ]);
  });

  it("accepts teacher-made material", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        category: "TEACHER_MADE_MATERIAL",
        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",
      });

    expect(result.success).toBe(true);
  });

  it("does not classify a capsule as a content pack", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        category: "CONTENT_PACK",
      });

    expect(result.success).toBe(false);
  });

  it("rejects unknown source classifications", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        pedagogicalSource: "UNKNOWN",
      });

    expect(result.success).toBe(false);
  });

  it("rejects duplicate resource classifications", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        pedagogicalResourceTypes: [
          "AUDIO_FILE",
          "AUDIO_FILE",
        ],
      });

    expect(result.success).toBe(false);
  });

  it("rejects unknown pedagogical resource types", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        pedagogicalResourceTypes: [
          "UNKNOWN",
        ],
      });

    expect(result.success).toBe(false);
  });

  it("preserves legacy custom skills and frameworks", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        skills: [
          "Pronunciation",
          "Critical Thinking",
        ],
        proficiency: [
          {
            framework: "Custom Framework",
            level: "Intermediate",
          },
        ],
      });

    expect(result.skills).toEqual([
      "Pronunciation",
      "Critical Thinking",
    ]);

    expect(result.proficiency).toEqual([
      {
        framework: "Custom Framework",
        level: "Intermediate",
      },
    ]);
  });

  it("accepts the new discovery criteria", () => {
    const result =
      pedagogicalMetadataFilterSchema.safeParse({
        category: "LEARNING_CAPSULE",
        pedagogicalSource: "AUTHENTIC_MATERIAL",
        pedagogicalResourceType: "VIDEO_LESSON",
        learningOutcome:
          "Identify key information in a video.",
      });

    expect(result.success).toBe(true);
  });

  it("accepts unclassified historical metadata", () => {
    const result =
      pedagogicalMetadataSchema.safeParse({
        category: null,
        pedagogicalSource: null,
        pedagogicalResourceTypes: [],
      });

    expect(result.success).toBe(true);
  });
});