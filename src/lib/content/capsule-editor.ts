
import {
  createEmptyPedagogicalMetadata,
} from "./content-metadata";

import type {
  PedagogicalMetadata,
} from "./content-metadata";

import type {
  CapsuleCatalogItem,
} from "./content-catalog";

import {
  createLearningCapsuleSchema,
  learningResourceSchema,
} from "@/lib/validations/content.schema";

import type {
  LearningResourceInput,
} from "@/lib/validations/content.schema";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

export type EditorResource = {
  id: string;
  resource: LearningResourceInput;
};

export type CapsuleEditorState = {
  title: string;
  description: string;
  contentPackIds: string[];
  metadata: PedagogicalMetadata;
  resources: EditorResource[];
};

export type EditorSection =
  | "overview"
  | "resources"
  | "metadata"
  | "organization"
  | "preview";

export type EditorValidationResult = {
  valid: boolean;
  errors: string[];
};

export function createEmptyCapsuleEditor():
  CapsuleEditorState {
  return {
    title: "",
    description: "",
    contentPackIds: [],
    metadata: createEmptyPedagogicalMetadata(),
    resources: [],
  };
}

export function createCapsuleEditorFromCatalog(
  capsule: CapsuleCatalogItem,
): CapsuleEditorState {
  return {
    title: capsule.title,
    description: capsule.description ?? "",
    contentPackIds: [...capsule.contentPackIds],
    metadata: structuredClone(capsule.metadata),
    resources: [],
  };
}

export function hasEditorChanges(
  initial: CapsuleEditorState,
  current: CapsuleEditorState,
): boolean {
  return (
    JSON.stringify(initial) !==
    JSON.stringify(current)
  );
}

export function normalizeEditorResources(
  resources: readonly EditorResource[],
): EditorResource[] {
  return resources.map(
    (entry, position) => ({
      id: entry.id,

      resource: {
        ...entry.resource,
        position,
      },
    }),
  );
}

export function appendEditorResource(
  resources: readonly EditorResource[],
  entry: EditorResource,
): EditorResource[] {
  if (
    resources.some(
      (resource) => resource.id === entry.id,
    )
  ) {
    throw new Error(
      "A resource with this identifier already exists.",
    );
  }

  return normalizeEditorResources([
    ...resources,
    entry,
  ]);
}

export function removeEditorResource(
  resources: readonly EditorResource[],
  resourceId: string,
): EditorResource[] {
  return normalizeEditorResources(
    resources.filter(
      (entry) => entry.id !== resourceId,
    ),
  );
}

export function replaceEditorResource(
  resources: readonly EditorResource[],
  resourceId: string,
  resource: LearningResourceInput,
): EditorResource[] {
  return normalizeEditorResources(
    resources.map((entry) =>
      entry.id === resourceId
        ? {
            id: entry.id,
            resource,
          }
        : entry,
    ),
  );
}

export function moveEditorResource(
  resources: readonly EditorResource[],
  resourceId: string,
  direction: -1 | 1,
): EditorResource[] {
  const index = resources.findIndex(
    (entry) => entry.id === resourceId,
  );

  const target = index + direction;

  if (
    index < 0 ||
    target < 0 ||
    target >= resources.length
  ) {
    return [...resources];
  }

  const reordered = [...resources];

  [
    reordered[index],
    reordered[target],
  ] = [
    reordered[target],
    reordered[index],
  ];

  return normalizeEditorResources(reordered);
}

export function toggleEditorPack(
  contentPackIds: readonly string[],
  contentPackId: string,
): string[] {
  return contentPackIds.includes(contentPackId)
    ? contentPackIds.filter(
        (id) => id !== contentPackId,
      )
    : [
        ...contentPackIds,
        contentPackId,
      ];
}

export function validateCapsuleEditor(
  state: CapsuleEditorState,
): EditorValidationResult {
  const errors: string[] = [];

  const overviewResult =
    createLearningCapsuleSchema.safeParse({
      title: state.title,
      description: state.description || null,
    });

  if (!overviewResult.success) {
    errors.push(
      ...overviewResult.error.issues.map(
        (issue) =>
          `${issue.path.join(".")}: ${issue.message}`,
      ),
    );
  }

  const metadataResult =
    pedagogicalMetadataSchema.safeParse(
      state.metadata,
    );

  if (!metadataResult.success) {
    errors.push(
      ...metadataResult.error.issues.map(
        (issue) =>
          `Metadata — ${issue.path.join(".")}: ${issue.message}`,
      ),
    );
  }

  const identifiers = new Set<string>();

  state.resources.forEach(
    (entry, index) => {
      if (identifiers.has(entry.id)) {
        errors.push(
          `Resource ${index + 1}: duplicate identifier.`,
        );
      }

      identifiers.add(entry.id);

      const result =
        learningResourceSchema.safeParse(
          entry.resource,
        );

      if (!result.success) {
        errors.push(
          ...result.error.issues.map(
            (issue) =>
              `Resource ${index + 1} — ${issue.path.join(".")}: ${issue.message}`,
          ),
        );
      }

      if (
        entry.resource.position !== index
      ) {
        errors.push(
          `Resource ${index + 1}: invalid position.`,
        );
      }
    },
  );

  if (
    new Set(state.contentPackIds).size !==
    state.contentPackIds.length
  ) {
    errors.push(
      "Content Pack memberships must be unique.",
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getDraftPublicationReadiness(
  state: CapsuleEditorState,
): EditorValidationResult {
  const result =
    validateCapsuleEditor(state);

  const errors = [...result.errors];

  if (state.resources.length === 0) {
    errors.push(
      "Add at least one learning resource.",
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
