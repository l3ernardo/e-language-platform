
/**
 * Task 010 — Pedagogical Metadata Contracts
 *
 * Language-independent metadata for Learning Capsules.
 *
 * Pedagogical vocabularies are not hardcoded here.
 * Controlled taxonomy management will be introduced
 * after the pedagogical specification is approved.
 */

export const LEARNING_CYCLE_STAGES = [
  "EXPLORE",
  "CONNECT",
  "REFLECT",
  "PRACTISE",
] as const;

export type LearningCycleStage =
  (typeof LEARNING_CYCLE_STAGES)[number];

export const MAX_ESTIMATED_DURATION_MINUTES = 1440;

export type ProficiencyReference = {
  framework: string;
  level: string;
};

export type PedagogicalMetadata = {
  languageCode: string | null;

  proficiency: ProficiencyReference[];

  learningObjectives: string[];

  skills: string[];

  topics: string[];

  audiences: string[];

  estimatedDurationMinutes: number | null;

  learningCycleStages: LearningCycleStage[];

  keywords: string[];
};

/**
 * Empty metadata supports incremental draft authoring.
 *
 * Publication requirements are established separately.
 */
export function createEmptyPedagogicalMetadata():
  PedagogicalMetadata {
  return {
    languageCode: null,
    proficiency: [],
    learningObjectives: [],
    skills: [],
    topics: [],
    audiences: [],
    estimatedDurationMinutes: null,
    learningCycleStages: [],
    keywords: [],
  };
}

/**
 * Normalizes a language identifier using the
 * JavaScript internationalization API.
 *
 * Returns null for unsupported or malformed
 * language identifiers.
 */
export function canonicalizeLanguageCode(
  value: string,
): string | null {
  const normalized = value.trim();

  if (normalized.length === 0) {
    return null;
  }

  try {
    const locales =
      Intl.getCanonicalLocales(normalized);

    return locales.length === 1
      ? locales[0]
      : null;
  } catch {
    return null;
  }
}

export function isValidEstimatedDuration(
  value: number,
): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_ESTIMATED_DURATION_MINUTES
  );
}

/**
 * Normalizes classification terms while preserving
 * their original display capitalization.
 */
export function normalizeMetadataTerm(
  value: string,
): string {
  return value
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ");
}

export function getMetadataTermKey(
  value: string,
): string {
  return normalizeMetadataTerm(value)
    .toLowerCase();
}

/**
 * Removes empty and duplicate classification terms.
 *
 * The first occurrence determines the display value.
 */
export function normalizeMetadataTerms(
  values: readonly string[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized =
      normalizeMetadataTerm(value);

    const key =
      getMetadataTermKey(normalized);

    if (
      normalized.length === 0 ||
      seen.has(key)
    ) {
      continue;
    }

    seen.add(key);
    result.push(normalized);
  }

  return result;
}

export function hasDuplicateMetadataTerms(
  values: readonly string[],
): boolean {
  const keys = values.map(
    getMetadataTermKey,
  );

  return new Set(keys).size !== keys.length;
}

/**
 * Multiple proficiency frameworks may classify
 * the same Learning Capsule.
 *
 * A framework-level pair must be unique.
 */
export function hasDuplicateProficiencyReferences(
  references: readonly ProficiencyReference[],
): boolean {
  const keys = references.map(
    ({ framework, level }) =>
      JSON.stringify([
        getMetadataTermKey(framework),
        getMetadataTermKey(level),
      ]),
  );

  return new Set(keys).size !== keys.length;
}

/**
 * Learning Cycle suitability is descriptive.
 *
 * A capsule can support multiple stages and is
 * not restricted to a single Learning Cycle.
 */
export function supportsLearningCycleStage(
  metadata: Pick<
    PedagogicalMetadata,
    "learningCycleStages"
  >,
  stage: LearningCycleStage,
): boolean {
  return metadata.learningCycleStages
    .includes(stage);
}
