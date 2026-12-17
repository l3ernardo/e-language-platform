export const STUDENT_CAPSULE_ASSIGNMENT_STATUSES = [
  "ACTIVE",
  "REVOKED",
] as const;

export type StudentCapsuleAssignmentStatus =
  (typeof STUDENT_CAPSULE_ASSIGNMENT_STATUSES)[number];

export const LEARNING_PROGRESS_STATES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "COMPLETED",
] as const;

export type LearningProgressState =
  (typeof LEARNING_PROGRESS_STATES)[number];

export type AssignmentResource = {
  id: string;
  capsuleVersionId: string;
  type:
    | "TEXT"
    | "DOCUMENT"
    | "IMAGE"
    | "AUDIO"
    | "EXTERNAL_VIDEO"
    | "EXTERNAL_ACTIVITY"
    | "PRESENTATION"
    | "INTERACTIVE_HTML";
  source: "NATIVE" | "FILE" | "EXTERNAL";
  text: string | null;
  url: string | null;
  assetId?: string | null;
  asset?: { id: string; ownerType: "TEACHER" | "SCHOOL"; ownerId: string; status: string; resourceType: string; contentType: string; storageProvider: string } | null;
};

export type AssignmentEligibilityInput = {
  capsuleId: string;
  capsuleOwnerType: "TEACHER" | "SCHOOL";
  capsuleOwnerId: string;
  capsuleStatus: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  teacherId: string;
  confirmedVersionId: string;
  expectedCapsuleRevision: number;
  capsuleRevision: number;
  latestPublishedVersionId: string | null;
  latestPublishedVersionStatus:
    | "DRAFT"
    | "PUBLISHED"
    | "ARCHIVED"
    | null;
  resources: readonly AssignmentResource[];
};
