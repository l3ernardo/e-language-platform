
export const CONTENT_CATEGORIES = [
  "LEARNING_CAPSULE",
  "CONTENT_PACK",
] as const;

export type DiscoveryContentCategory =
  (typeof CONTENT_CATEGORIES)[number];

export const LEGACY_CONTENT_CATEGORY =
  "TEACHER_MADE_MATERIAL" as const;

export type ContentCategory =
  | DiscoveryContentCategory
  | typeof LEGACY_CONTENT_CATEGORY;

export const CONTENT_CATEGORY_LABELS: Record<
  ContentCategory,
  string
> = {
  LEARNING_CAPSULE: "Building Block",
  CONTENT_PACK: "Learning Sequence",
  TEACHER_MADE_MATERIAL: "Teacher-made Material",
};

export const PEDAGOGICAL_SOURCES = [
  "NATIVE_RESOURCE",
  "TEACHER_MADE_RESOURCE",
  "EXTERNAL_CONTENT",
  "AUTHENTIC_MATERIAL",
] as const;

export type PedagogicalSource =
  (typeof PEDAGOGICAL_SOURCES)[number];

export const LEGACY_PEDAGOGICAL_SOURCE =
  "AUTHENTIC_MATERIAL" as const;

export const CURRENT_PEDAGOGICAL_SOURCES = [
  "NATIVE_RESOURCE",
  "TEACHER_MADE_RESOURCE",
  "EXTERNAL_CONTENT",
] as const;

export type CurrentPedagogicalSource =
  (typeof CURRENT_PEDAGOGICAL_SOURCES)[number];

export const PEDAGOGICAL_SOURCE_LABELS: Record<
  PedagogicalSource,
  string
> = {
  NATIVE_RESOURCE: "Platform Content",
  TEACHER_MADE_RESOURCE: "Teacher-made",
  EXTERNAL_CONTENT: "External Content",
  AUTHENTIC_MATERIAL: "Authentic Material (legacy)",
};

export function getPedagogicalSourceOptions(
  currentSource?: PedagogicalSource | null,
): PedagogicalSource[] {
  if (currentSource === LEGACY_PEDAGOGICAL_SOURCE) {
    return [
      ...CURRENT_PEDAGOGICAL_SOURCES,
      LEGACY_PEDAGOGICAL_SOURCE,
    ];
  }

  return [...CURRENT_PEDAGOGICAL_SOURCES];
}

export const CONTENT_SKILLS = [
  "Reading",
  "Writing",
  "Speaking",
  "Listening",
  "Grammar",
  "Vocabulary",
  "Pronunciation",
] as const;

export type ContentSkill =
  (typeof CONTENT_SKILLS)[number];

export const CONTENT_LEVELS = [
  "Beginner",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
] as const;

export type ContentLevel =
  (typeof CONTENT_LEVELS)[number];

/**
 * Current classifications offered for discovery
 * and new material authoring.
 *
 * Existing identifiers are preserved when only
 * the display label has changed.
 */
export const CURRENT_PEDAGOGICAL_RESOURCE_TYPES = [
  "PRINTABLE_WORKSHEET",
  "INTERACTIVE_TASK",
  "VIDEO_LESSON",
  "AUDIO_FILE",
  "READING_MATERIAL",
  "GRAMMAR_REVIEW",
  "VOCABULARY_SHEET",
  "SPEAKING_ACTIVITY",
  "QUIZ_ASSESSMENT",
] as const;

export type CurrentPedagogicalResourceType =
  (typeof CURRENT_PEDAGOGICAL_RESOURCE_TYPES)[number];

/**
 * Historical classifications remain valid
 * for existing capsule versions.
 */
export const LEGACY_PEDAGOGICAL_RESOURCE_TYPES = [
  "PRESENTATION",
  "REFERENCE_MATERIAL",
  "GAME",
] as const;

export const PEDAGOGICAL_RESOURCE_TYPES = [
  ...CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
  ...LEGACY_PEDAGOGICAL_RESOURCE_TYPES,
] as const;

export type PedagogicalResourceType =
  (typeof PEDAGOGICAL_RESOURCE_TYPES)[number];

export const PEDAGOGICAL_RESOURCE_TYPE_LABELS: Record<
  PedagogicalResourceType,
  string
> = {
  PRINTABLE_WORKSHEET: "Printable worksheet",
  INTERACTIVE_TASK: "Interactive task",
  VIDEO_LESSON: "Video lesson",
  AUDIO_FILE: "Audio",
  READING_MATERIAL: "Reading text",
  GRAMMAR_REVIEW: "Grammar review",
  VOCABULARY_SHEET: "Vocabulary sheet",
  SPEAKING_ACTIVITY: "Speaking activity",
  QUIZ_ASSESSMENT: "Quiz / Assessment",

  PRESENTATION: "Presentation (legacy)",
  REFERENCE_MATERIAL: "Reference material (legacy)",
  GAME: "Game (legacy)",
};

/**
 * Offers current resource classifications and
 * preserves selected historical classifications
 * when editing an existing material.
 */
export function getPedagogicalResourceTypeOptions(
  selectedTypes: readonly PedagogicalResourceType[] = [],
): PedagogicalResourceType[] {
  const currentTypes: PedagogicalResourceType[] = [
    ...CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
  ];

  const selectedLegacyTypes =
    LEGACY_PEDAGOGICAL_RESOURCE_TYPES.filter(
      (type) => selectedTypes.includes(type),
    );

  return [
    ...currentTypes,
    ...selectedLegacyTypes,
  ];
}

export const CONTENT_DURATION_OPTIONS = [
  5,
  10,
  15,
  20,
  30,
  60,
] as const;

export type ContentDuration =
  (typeof CONTENT_DURATION_OPTIONS)[number];

export function resolveDiscoveryCategory(
  category?: ContentCategory | null,
): DiscoveryContentCategory {
  if (category === "CONTENT_PACK") {
    return "CONTENT_PACK";
  }

  return "LEARNING_CAPSULE";
}

export function normalizeTaxonomyTerm(
  value: string,
): string {
  return value.trim().toLowerCase();
}

export function getTaxonomySkillOptions(
  existingSkills: readonly string[],
): string[] {
  const options = new Map<string, string>();

  for (const skill of CONTENT_SKILLS) {
    options.set(
      normalizeTaxonomyTerm(skill),
      skill,
    );
  }

  for (const skill of existingSkills) {
    const trimmed = skill.trim();

    if (!trimmed) {
      continue;
    }

    const key =
      normalizeTaxonomyTerm(trimmed);

    if (!options.has(key)) {
      options.set(key, trimmed);
    }
  }

  return [...options.values()];
}
