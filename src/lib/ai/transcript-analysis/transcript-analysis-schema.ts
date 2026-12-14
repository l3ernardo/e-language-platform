
export type TranscriptFindingKind =
  | "strength"
  | "development_area"
  | "observation";

export type TranscriptAnalysisArea =
  | "language_use"
  | "grammar"
  | "vocabulary"
  | "communication_strategy"
  | "other";

export interface TranscriptFinding {
  kind: TranscriptFindingKind;
  area: TranscriptAnalysisArea;
  observation: string;
  evidenceQuote: string | null;
  evidenceStatus: "supported" | "insufficient";
}

export interface TranscriptNextStep {
  suggestion: string;
  basedOnFindingIndexes: number[];
}

export interface TranscriptAnalysis {
  observations: TranscriptFinding[];
  suggestedNextSteps: TranscriptNextStep[];
  limitations: string[];
}

const findingKinds: TranscriptFindingKind[] = [
  "strength",
  "development_area",
  "observation",
];

const analysisAreas: TranscriptAnalysisArea[] = [
  "language_use",
  "grammar",
  "vocabulary",
  "communication_strategy",
  "other",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function parseTranscriptAnalysis(
  value: unknown,
): TranscriptAnalysis {
  if (!isRecord(value)) {
    throw new Error("AI analysis must be a JSON object.");
  }

  if (
    !Array.isArray(value.observations) ||
    !Array.isArray(value.suggestedNextSteps) ||
    !Array.isArray(value.limitations)
  ) {
    throw new Error("AI analysis has an invalid structure.");
  }

  if (
    value.observations.length > 30 ||
    value.suggestedNextSteps.length > 15 ||
    value.limitations.length > 15
  ) {
    throw new Error("AI analysis contains too many items.");
  }

  const observations: TranscriptFinding[] = value.observations.map(
    (item: unknown, index: number) => {
      if (!isRecord(item)) {
        throw new Error(`Observation ${index} must be an object.`);
      }

      const { kind, area, observation } = item;

      // A model may omit evidenceQuote. Treat an omitted quote
      // the same as an explicit null: there is no supporting evidence.
      const evidenceQuote =
        item.evidenceQuote === undefined ? null : item.evidenceQuote;

      if (!findingKinds.includes(kind as TranscriptFindingKind)) {
        throw new Error(`Observation ${index} has an invalid kind.`);
      }

      if (!analysisAreas.includes(area as TranscriptAnalysisArea)) {
        throw new Error(
          `Observation ${index} has an invalid area: "${String(area)}".`,
        );
      }

      if (!isNonEmptyString(observation) || observation.length > 2000) {
        throw new Error(`Observation ${index} has invalid text.`);
      }

      if (
        evidenceQuote !== null &&
        (!isNonEmptyString(evidenceQuote) || evidenceQuote.length > 1000)
      ) {
        throw new Error(`Observation ${index} has an invalid evidence quote.`);
      }

      return {
        kind: kind as TranscriptFindingKind,
        area: area as TranscriptAnalysisArea,
        observation: observation.trim(),
        evidenceQuote:
          typeof evidenceQuote === "string" ? evidenceQuote.trim() : null,
        evidenceStatus:
          evidenceQuote === null ? "insufficient" : "supported",
      };
    },
  );

  const suggestedNextSteps: TranscriptNextStep[] =
    value.suggestedNextSteps.map((item: unknown, index: number) => {
      if (!isRecord(item)) {
        throw new Error(`Next step ${index} must be an object.`);
      }

      if (
        !isNonEmptyString(item.suggestion) ||
        item.suggestion.length > 2000
      ) {
        throw new Error(`Next step ${index} has invalid text.`);
      }

      if (
        !Array.isArray(item.basedOnFindingIndexes) ||
        !item.basedOnFindingIndexes.every(
          (entry: unknown) =>
            typeof entry === "number" &&
            Number.isInteger(entry) &&
            entry >= 0 &&
            entry < observations.length,
        )
      ) {
        throw new Error(`Next step ${index} has invalid finding references.`);
      }

      return {
        suggestion: item.suggestion.trim(),
        basedOnFindingIndexes: item.basedOnFindingIndexes as number[],
      };
    });


  const limitations: string[] = value.limitations.map(
    (item: unknown, index: number) => {
      if (typeof item !== "string") {
        throw new Error(
          `Limitation ${index} must be a string. Received: ${item === null ? "null" : typeof item}.`,
        );
      }

      if (!item.trim()) {
        throw new Error(`Limitation ${index} is empty or whitespace.`);
      }

      if (item.length > 1000) {
        throw new Error(
          `Limitation ${index} exceeds 1000 characters. Received: ${item.length}.`,
        );
      }

      return item.trim();
    },
  );


  return {
    observations,
    suggestedNextSteps,
    limitations,
  };
}
