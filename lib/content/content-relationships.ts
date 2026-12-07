
import {
  canCreateNewCapsuleVersion,
  isContentAssignable,
  isValidResourcePosition,
  isValidVersionNumber,
} from "./content-domain";

import type {
  AssignableCapsuleReference,
  CapsuleVersion,
  ContentPack,
  LearningCapsule,
  LearningResource,
} from "./content-types";

/**
 * Content Pack membership is independent of
 * capsule ownership and version identity.
 */
export type ContentPackMembership = {
  contentPackId: string;
  capsuleId: string;
};

/**
 * A managed asset may be referenced by multiple
 * resources and capsule versions.
 *
 * Physical asset replacement and deletion must
 * preserve existing published references.
 */
export type ManagedAssetReference = {
  assetId: string;
};

export function hasContentPackMembership(
  memberships: readonly ContentPackMembership[],
  contentPackId: string,
  capsuleId: string,
): boolean {
  return memberships.some(
    (membership) =>
      membership.contentPackId === contentPackId &&
      membership.capsuleId === capsuleId,
  );
}

/**
 * Structural eligibility only.
 *
 * The service layer must independently enforce
 * ownership and authorization for both entities.
 */
export function canAddContentPackMembership(
  contentPack: Pick<ContentPack, "id" | "status">,
  capsule: Pick<LearningCapsule, "id" | "status">,
  memberships: readonly ContentPackMembership[],
): boolean {
  return (
    contentPack.status !== "ARCHIVED" &&
    capsule.status !== "ARCHIVED" &&
    !hasContentPackMembership(
      memberships,
      contentPack.id,
      capsule.id,
    )
  );
}

/**
 * Returns null when the version sequence is invalid,
 * contains duplicates or exceeds its supported range.
 */
export function getNextCapsuleVersionNumber(
  versions: readonly Pick<
    CapsuleVersion,
    "versionNumber"
  >[],
): number | null {
  const seen = new Set<number>();

  let highestVersion = 0;

  for (const version of versions) {
    if (
      !isValidVersionNumber(version.versionNumber) ||
      seen.has(version.versionNumber)
    ) {
      return null;
    }

    seen.add(version.versionNumber);

    highestVersion = Math.max(
      highestVersion,
      version.versionNumber,
    );
  }

  const nextVersion = highestVersion + 1;

  return isValidVersionNumber(nextVersion)
    ? nextVersion
    : null;
}

/**
 * The MVP permits only one active draft per capsule.
 *
 * Throws when the supplied domain state contains
 * more than one draft for the same capsule.
 */
export function getCurrentDraftVersion(
  capsuleId: string,
  versions: readonly CapsuleVersion[],
): CapsuleVersion | null {
  const drafts = versions.filter(
    (version) =>
      version.capsuleId === capsuleId &&
      version.status === "DRAFT",
  );

  if (drafts.length > 1) {
    throw new Error(
      "A capsule cannot contain multiple active drafts.",
    );
  }

  return drafts[0] ?? null;
}

/**
 * Returns the highest published version belonging
 * to the requested capsule.
 *
 * Array order does not determine publication order.
 * Archived and draft versions are excluded.
 */
export function getCurrentPublishedVersion(
  capsuleId: string,
  versions: readonly CapsuleVersion[],
): CapsuleVersion | null {
  let current: CapsuleVersion | null = null;

  for (const version of versions) {
    if (
      version.capsuleId !== capsuleId ||
      version.status !== "PUBLISHED"
    ) {
      continue;
    }

    if (
      current === null ||
      version.versionNumber > current.versionNumber
    ) {
      current = version;
    }
  }

  return current;
}

/**
 * A published capsule can open a new draft only
 * when it already has a published version and
 * does not have another active draft.
 */
export function canOpenCapsuleDraft(
  capsule: Pick<LearningCapsule, "id" | "status">,
  versions: readonly CapsuleVersion[],
): boolean {
  if (!canCreateNewCapsuleVersion(capsule.status)) {
    return false;
  }

  const capsuleVersions = versions.filter(
    (version) => version.capsuleId === capsule.id,
  );

  if (
    getNextCapsuleVersionNumber(capsuleVersions) === null
  ) {
    return false;
  }

  const hasDraft = capsuleVersions.some(
    (version) => version.status === "DRAFT",
  );

  return (
    !hasDraft &&
    getCurrentPublishedVersion(
      capsule.id,
      capsuleVersions,
    ) !== null
  );
}

/**
 * New assignments must resolve to the current
 * published version.
 *
 * Historical assignments retain their original
 * version identifier.
 *
 * This function does not grant access to content.
 */
export function getAssignableCapsuleReference(
  capsule: Pick<LearningCapsule, "id" | "status">,
  versions: readonly CapsuleVersion[],
): AssignableCapsuleReference | null {
  const version = getCurrentPublishedVersion(
    capsule.id,
    versions,
  );

  if (
    version === null ||
    !isContentAssignable(
      capsule.status,
      version.status,
    )
  ) {
    return null;
  }

  return {
    capsuleId: capsule.id,
    capsuleVersionId: version.id,
  };
}

/**
 * Resource positions must be unique within a
 * capsule version.
 *
 * Positions need not be contiguous.
 */
export function hasUniqueResourcePositions(
  resources: readonly Pick<
    LearningResource,
    "position"
  >[],
): boolean {
  const positions = new Set<number>();

  for (const resource of resources) {
    if (
      !isValidResourcePosition(resource.position) ||
      positions.has(resource.position)
    ) {
      return false;
    }

    positions.add(resource.position);
  }

  return true;
}

/**
 * Structural publication eligibility.
 *
 * The capsule must not be archived. The selected
 * version must be a draft belonging to the capsule,
 * have a non-empty title and contain at least one
 * correctly associated resource.
 *
 * Pedagogical completeness, asset readiness,
 * resource payload validation and authorization
 * are enforced by subsequent service operations.
 */
export function canPublishCapsuleVersion(
  capsule: Pick<LearningCapsule, "id" | "status">,
  version: CapsuleVersion,
  resources: readonly Pick<
    LearningResource,
    "id" | "capsuleVersionId" | "position"
  >[],
): boolean {
  if (
    capsule.status === "ARCHIVED" ||
    version.capsuleId !== capsule.id ||
    version.status !== "DRAFT" ||
    version.publishedAt !== null ||
    !isValidVersionNumber(version.versionNumber) ||
    version.title.trim().length === 0 ||
    resources.length === 0
  ) {
    return false;
  }

  const resourceIds = new Set<string>();

  for (const resource of resources) {
    if (
      resource.capsuleVersionId !== version.id ||
      resourceIds.has(resource.id)
    ) {
      return false;
    }

    resourceIds.add(resource.id);
  }

  return hasUniqueResourcePositions(resources);
}
