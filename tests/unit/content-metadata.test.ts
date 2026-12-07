
import { describe, expect, it } from "vitest";

import {
  LEARNING_CYCLE_STAGES,
  canonicalizeLanguageCode,
  createEmptyPedagogicalMetadata,
  getMetadataTermKey,
  hasDuplicateMetadataTerms,
  hasDuplicateProficiencyReferences,
  isValidEstimatedDuration,
  normalizeMetadataTerm,
  normalizeMetadataTerms,
  supportsLearningCycleStage,
} from "@/lib/content/content-metadata";

import {
  estimatedDurationSchema,
  languageCodeSchema,
  learningCycleStageSchema,
  metadataTermSchema,
  parsePedagogicalMetadata,
  pedagogicalMetadataFilterSchema,
  pedagogicalMetadataSchema,
  proficiencyReferenceSchema,
  updateCapsuleMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

const capsuleId =
  "550e8400-e29b-41d4-a716-446655440001";

const capsuleVersionId =
  "550e8400-e29b-41d4-a716-446655440002";

const validMetadata = {
  languageCode: "en",

  proficiency: [
    {
      framework: "CEFR",
      level: "A1",
    },
  ],

  learningObjectives: [
    "Introduce oneself using simple expressions.",
  ],

  skills: [
    "Speaking",
    "Listening",
  ],

  topics: [
    "Personal information",
  ],

  audiences: [
    "Adults",
  ],

  estimatedDurationMinutes: 10,

  learningCycleStages: [
    "EXPLORE",
    "PRACTISE",
  ],

  keywords: [
    "Greetings",
    "Introductions",
  ],
};

describe("empty pedagogical metadata", () => {
  it("creates an empty metadata structure", () => {
    expect(
      createEmptyPedagogicalMetadata(),
    ).toEqual({
      languageCode: null,
      proficiency: [],
      learningObjectives: [],
      skills: [],
      topics: [],
      audiences: [],
      estimatedDurationMinutes: null,
      learningCycleStages: [],
      keywords: [],
    });
  });

  it("returns independent metadata instances", () => {
    const first =
      createEmptyPedagogicalMetadata();

    const second =
      createEmptyPedagogicalMetadata();

    first.skills.push("Speaking");

    expect(second.skills).toEqual([]);
  });

  it("aligns schema defaults with the domain", () => {
    expect(
      pedagogicalMetadataSchema.parse({}),
    ).toEqual(
      createEmptyPedagogicalMetadata(),
    );
  });
});

describe("language identifiers", () => {
  it.each([
    ["en", "en"],
    ["EN", "en"],
    ["en-us", "en-US"],
    ["pt-br", "pt-BR"],
    ["es", "es"],
    ["zh-hant", "zh-Hant"],
    ["  fr  ", "fr"],
  ])(
    "canonicalizes %s to %s",
    (input, expected) => {
      expect(
        canonicalizeLanguageCode(input),
      ).toBe(expected);

      expect(
        languageCodeSchema.parse(input),
      ).toBe(expected);
    },
  );

  it.each([
    "",
    " ",
    "en_US",
    "english language",
    "123",
    "en--US",
    "en,pt",
  ])("rejects malformed identifier %s", (input) => {
    expect(
      canonicalizeLanguageCode(input),
    ).toBeNull();

    expect(
      languageCodeSchema.safeParse(input)
        .success,
    ).toBe(false);
  });

  it("allows a language-independent capsule", () => {
    expect(
      pedagogicalMetadataSchema.parse({
        languageCode: null,
      }).languageCode,
    ).toBeNull();
  });
});

describe("metadata term normalization", () => {
  it("trims surrounding whitespace", () => {
    expect(
      normalizeMetadataTerm("  Speaking  "),
    ).toBe("Speaking");
  });

  it("collapses repeated whitespace", () => {
    expect(
      normalizeMetadataTerm(
        "Spoken   interaction",
      ),
    ).toBe("Spoken interaction");
  });

  it("normalizes Unicode composition", () => {
    expect(
      normalizeMetadataTerm("Cafe\u0301"),
    ).toBe("Café");
  });

  it("generates case-insensitive comparison keys", () => {
    expect(
      getMetadataTermKey("  SPEAKING "),
    ).toBe("speaking");
  });

  it("preserves display capitalization", () => {
    expect(
      metadataTermSchema.parse("Speaking"),
    ).toBe("Speaking");
  });

  it("removes duplicate terms and preserves order", () => {
    expect(
      normalizeMetadataTerms([
        "Speaking",
        "Listening",
        "speaking",
        " Reading ",
        "LISTENING",
      ]),
    ).toEqual([
      "Speaking",
      "Listening",
      "Reading",
    ]);
  });

  it("removes empty normalized terms", () => {
    expect(
      normalizeMetadataTerms([
        "",
        " ",
        "Speaking",
      ]),
    ).toEqual(["Speaking"]);
  });

  it("detects case-insensitive duplicates", () => {
    expect(
      hasDuplicateMetadataTerms([
        "Speaking",
        "speaking",
      ]),
    ).toBe(true);
  });

  it("detects whitespace-normalized duplicates", () => {
    expect(
      hasDuplicateMetadataTerms([
        "Spoken interaction",
        "Spoken   interaction",
      ]),
    ).toBe(true);
  });

  it("detects Unicode-equivalent duplicates", () => {
    expect(
      hasDuplicateMetadataTerms([
        "Café",
        "Cafe\u0301",
      ]),
    ).toBe(true);
  });

  it("accepts distinct terms", () => {
    expect(
      hasDuplicateMetadataTerms([
        "Speaking",
        "Listening",
      ]),
    ).toBe(false);
  });

  it.each(["", " ", "   "])(
    "rejects an empty metadata term",
    (value) => {
      expect(
        metadataTermSchema.safeParse(value)
          .success,
      ).toBe(false);
    },
  );

  it("rejects excessively long terms", () => {
    expect(
      metadataTermSchema.safeParse(
        "a".repeat(101),
      ).success,
    ).toBe(false);
  });
});

describe("proficiency references", () => {
  it("accepts a CEFR reference", () => {
    expect(
      proficiencyReferenceSchema.safeParse({
        framework: "CEFR",
        level: "A1",
      }).success,
    ).toBe(true);
  });

  it("accepts a different proficiency framework", () => {
    expect(
      proficiencyReferenceSchema.safeParse({
        framework: "Custom curriculum",
        level: "Foundation",
      }).success,
    ).toBe(true);
  });

  it("rejects a missing framework", () => {
    expect(
      proficiencyReferenceSchema.safeParse({
        level: "A1",
      }).success,
    ).toBe(false);
  });

  it("rejects a missing level", () => {
    expect(
      proficiencyReferenceSchema.safeParse({
        framework: "CEFR",
      }).success,
    ).toBe(false);
  });

  it("detects duplicate framework-level pairs", () => {
    expect(
      hasDuplicateProficiencyReferences([
        {
          framework: "CEFR",
          level: "A1",
        },
        {
          framework: "cefr",
          level: "a1",
        },
      ]),
    ).toBe(true);
  });

  it("accepts multiple levels in the same framework", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
          {
            framework: "CEFR",
            level: "A2",
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("accepts multiple proficiency frameworks", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        proficiency: [
          {
            framework: "CEFR",
            level: "B1",
          },
          {
            framework: "Custom curriculum",
            level: "Intermediate",
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects duplicate proficiency references", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
          {
            framework: "cefr",
            level: "a1",
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("estimated learning duration", () => {
  it.each([
    1,
    5,
    10,
    60,
    1440,
  ])("accepts %s minutes", (value) => {
    expect(
      isValidEstimatedDuration(value),
    ).toBe(true);

    expect(
      estimatedDurationSchema.safeParse(value)
        .success,
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    1441,
  ])("rejects duration %s", (value) => {
    expect(
      isValidEstimatedDuration(value),
    ).toBe(false);

    expect(
      estimatedDurationSchema.safeParse(value)
        .success,
    ).toBe(false);
  });

  it("allows unspecified draft duration", () => {
    expect(
      pedagogicalMetadataSchema.parse({
        estimatedDurationMinutes: null,
      }).estimatedDurationMinutes,
    ).toBeNull();
  });
});

describe("Learning Cycle suitability", () => {
  it.each(LEARNING_CYCLE_STAGES)(
    "accepts stage %s",
    (stage) => {
      expect(
        learningCycleStageSchema.safeParse(stage)
          .success,
      ).toBe(true);
    },
  );

  it("rejects an unsupported stage", () => {
    expect(
      learningCycleStageSchema.safeParse(
        "REVIEW",
      ).success,
    ).toBe(false);
  });

  it("accepts multiple stages", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        learningCycleStages: [
          "EXPLORE",
          "CONNECT",
          "PRACTISE",
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects duplicate stages", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        learningCycleStages: [
          "EXPLORE",
          "EXPLORE",
        ],
      }).success,
    ).toBe(false);
  });

  it("accepts all four stages", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        learningCycleStages: [
          ...LEARNING_CYCLE_STAGES,
        ],
      }).success,
    ).toBe(true);
  });

  it("identifies a supported stage", () => {
    expect(
      supportsLearningCycleStage(
        {
          learningCycleStages: [
            "EXPLORE",
            "PRACTISE",
          ],
        },
        "EXPLORE",
      ),
    ).toBe(true);
  });

  it("identifies an unsupported stage", () => {
    expect(
      supportsLearningCycleStage(
        {
          learningCycleStages: [
            "EXPLORE",
          ],
        },
        "CONNECT",
      ),
    ).toBe(false);
  });

  it("does not infer suitability from empty metadata", () => {
    expect(
      supportsLearningCycleStage(
        createEmptyPedagogicalMetadata(),
        "EXPLORE",
      ),
    ).toBe(false);
  });
});

describe("pedagogical metadata validation", () => {
  it("accepts complete valid metadata", () => {
    expect(
      pedagogicalMetadataSchema.safeParse(
        validMetadata,
      ).success,
    ).toBe(true);
  });

  it("returns the expected domain contract", () => {
    expect(
      parsePedagogicalMetadata(validMetadata),
    ).toEqual(validMetadata);
  });

  it("accepts incomplete draft metadata", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        skills: ["Speaking"],
      }).success,
    ).toBe(true);
  });

  it.each([
    "skills",
    "topics",
    "audiences",
    "keywords",
    "learningObjectives",
  ])(
    "rejects duplicate values in %s",
    (field) => {
      expect(
        pedagogicalMetadataSchema.safeParse({
          [field]: [
            "Example",
            "example",
          ],
        }).success,
      ).toBe(false);
    },
  );

  it("rejects empty learning objectives", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        learningObjectives: [" "],
      }).success,
    ).toBe(false);
  });

  it("rejects excessively long learning objectives", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        learningObjectives: [
          "a".repeat(1001),
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects excessive classification values", () => {
    const skills = Array.from(
      { length: 51 },
      (_, index) => `Skill ${index}`,
    );

    expect(
      pedagogicalMetadataSchema.safeParse({
        skills,
      }).success,
    ).toBe(false);
  });

  it("rejects excessive learning objectives", () => {
    const learningObjectives = Array.from(
      { length: 21 },
      (_, index) =>
        `Learning objective ${index}`,
    );

    expect(
      pedagogicalMetadataSchema.safeParse({
        learningObjectives,
      }).success,
    ).toBe(false);
  });

  it("rejects excessive proficiency references", () => {
    const proficiency = Array.from(
      { length: 21 },
      (_, index) => ({
        framework: "Custom framework",
        level: `Level ${index}`,
      }),
    );

    expect(
      pedagogicalMetadataSchema.safeParse({
        proficiency,
      }).success,
    ).toBe(false);
  });

  it("rejects unknown metadata fields", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        ...validMetadata,
        unsupportedField: "value",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled ownership", () => {
    expect(
      pedagogicalMetadataSchema.safeParse({
        ...validMetadata,
        ownerId: "another-user",
      }).success,
    ).toBe(false);
  });
});

describe("capsule metadata mutation", () => {
  const validInput = {
    capsuleId,
    capsuleVersionId,
    revision: 0,
    metadata: validMetadata,
  };

  it("accepts a valid metadata update", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse(
        validInput,
      ).success,
    ).toBe(true);
  });

  it("rejects an invalid capsule identifier", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        ...validInput,
        capsuleId: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid version identifier", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        ...validInput,
        capsuleVersionId: "invalid",
      }).success,
    ).toBe(false);
  });

  it("requires an optimistic revision", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        capsuleId,
        capsuleVersionId,
        metadata: validMetadata,
      }).success,
    ).toBe(false);
  });

  it.each([
    -1,
    1.5,
    2_147_483_648,
  ])("rejects invalid revision %s", (revision) => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        ...validInput,
        revision,
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled publication status", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        ...validInput,
        status: "PUBLISHED",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled author identity", () => {
    expect(
      updateCapsuleMetadataSchema.safeParse({
        ...validInput,
        authorId: "another-user",
      }).success,
    ).toBe(false);
  });
});

describe("pedagogical metadata filters", () => {
  it("accepts empty filter criteria", () => {
    expect(
      pedagogicalMetadataFilterSchema.parse({}),
    ).toEqual({});
  });

  it("accepts combined discovery criteria", () => {
    expect(
      pedagogicalMetadataFilterSchema.safeParse({
        languageCode: "en",
        proficiency: {
          framework: "CEFR",
          level: "A1",
        },
        skill: "Speaking",
        topic: "Personal information",
        audience: "Adults",
        keyword: "Greetings",
        learningCycleStage: "EXPLORE",
        maxEstimatedDurationMinutes: 15,
      }).success,
    ).toBe(true);
  });

  it("canonicalizes language filters", () => {
    expect(
      pedagogicalMetadataFilterSchema.parse({
        languageCode: "EN-us",
      }).languageCode,
    ).toBe("en-US");
  });

  it("normalizes classification filters", () => {
    expect(
      pedagogicalMetadataFilterSchema.parse({
        skill: "  Spoken   interaction ",
      }).skill,
    ).toBe("Spoken interaction");
  });

  it("rejects proficiency without its framework", () => {
    expect(
      pedagogicalMetadataFilterSchema.safeParse({
        proficiency: {
          level: "A1",
        },
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported Learning Cycle stage", () => {
    expect(
      pedagogicalMetadataFilterSchema.safeParse({
        learningCycleStage: "REVIEW",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid duration criteria", () => {
    expect(
      pedagogicalMetadataFilterSchema.safeParse({
        maxEstimatedDurationMinutes: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled teacher scope", () => {
    expect(
      pedagogicalMetadataFilterSchema.safeParse({
        teacherId: "another-teacher",
      }).success,
    ).toBe(false);
  });
});
