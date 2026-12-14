
import type {
  ContentCategory,
  PedagogicalSource,
  PedagogicalResourceType,
} from "./content-taxonomy";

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

  category?: Exclude<
    ContentCategory,
    "CONTENT_PACK"
  > | null;

  pedagogicalSource?: PedagogicalSource | null;

  pedagogicalResourceTypes?: PedagogicalResourceType[];

  isAuthenticMaterial?: boolean | null;
};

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
 * Resolves authenticity without changing stored
 * metadata or inferring content provenance.
 *
 * Explicit classifications take precedence over
 * historical source values.
 */
export function resolveAuthenticMaterial(
  metadata: Pick<
    PedagogicalMetadata,
    "isAuthenticMaterial" | "pedagogicalSource"
  >,
): boolean | null {
  if (
    typeof metadata.isAuthenticMaterial === "boolean"
  ) {
    return metadata.isAuthenticMaterial;
  }

  if (
    metadata.pedagogicalSource === "AUTHENTIC_MATERIAL"
  ) {
    return true;
  }

  return null;
}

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
