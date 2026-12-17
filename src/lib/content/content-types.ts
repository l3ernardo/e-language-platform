
/**
 * Task 010 — Content Library & Learning Capsules
 *
 * Framework-independent content domain contracts.
 *
 * These types describe domain concepts and do not
 * represent Prisma persistence models.
 */

export const CONTENT_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export type ContentStatus =
  (typeof CONTENT_STATUSES)[number];

export const RESOURCE_TYPES = [
  "TEXT",
  "DOCUMENT",
  "IMAGE",
  "AUDIO",
  "EXTERNAL_VIDEO",
  "EXTERNAL_ACTIVITY",
  "PRESENTATION",
  "INTERACTIVE_HTML",
] as const;

export type ResourceType =
  (typeof RESOURCE_TYPES)[number];

export const RESOURCE_SOURCES = [
  "NATIVE",
  "FILE",
  "EXTERNAL",
] as const;

export type ResourceSource =
  (typeof RESOURCE_SOURCES)[number];

export const CONTENT_OWNER_TYPES = [
  "TEACHER",
  "SCHOOL",
] as const;

export type ContentOwnerType =
  (typeof CONTENT_OWNER_TYPES)[number];

export type ContentOwnership = {
  ownerType: ContentOwnerType;
  ownerId: string;
  authorId: string;
};

export type ContentPack = {
  id: string;
  title: string;
  description: string | null;
  ownership: ContentOwnership;
  status: ContentStatus;
};

export type LearningCapsule = {
  id: string;
  ownership: ContentOwnership;
  status: ContentStatus;
};

export type CapsuleVersion = {
  id: string;
  capsuleId: string;
  versionNumber: number;
  title: string;
  description: string | null;
  status: ContentStatus;
  publishedAt: Date | null;
};

export type LearningResource = {
  id: string;
  capsuleVersionId: string;
  title: string;
  type: ResourceType;
  source: ResourceSource;
  position: number;
  allowDownload: boolean;
};

/**
 * Future Task 011 integration contract.
 *
 * Assignments must reference a specific published
 * capsule version rather than mutable capsule content.
 *
 * This is not an implemented assignment entity.
 */
export type AssignableCapsuleReference = {
  capsuleId: string;
  capsuleVersionId: string;
};
