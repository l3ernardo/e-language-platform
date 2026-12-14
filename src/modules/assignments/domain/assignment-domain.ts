import type {
  LearningProgressState,
  StudentCapsuleAssignmentStatus,
} from "@/modules/assignments/domain/assignment-types";

export type AssignmentMetadataInput = {
  instructions: string | null;
  dueDate: Date | null;
};

const transitions: Record<
  StudentCapsuleAssignmentStatus,
  readonly StudentCapsuleAssignmentStatus[]
> = {
  ACTIVE: ["REVOKED"],
  REVOKED: [],
};

export function canTransitionAssignmentStatus(
  current: StudentCapsuleAssignmentStatus,
  next: StudentCapsuleAssignmentStatus,
): boolean {
  return transitions[current].includes(next);
}

export function canStartAssignment(
  status: StudentCapsuleAssignmentStatus,
  startedAt: Date | null,
): boolean {
  return status === "ACTIVE" && startedAt === null;
}

export function validateAssignmentMetadata(
  input: AssignmentMetadataInput,
): boolean {
  if (
    input.instructions !== null &&
    (
      input.instructions.length > 5000 ||
      input.instructions !== input.instructions.trim()
    )
  ) {
    return false;
  }

  return true;
}

export function isDuplicateAssignment(
  existingStatuses: readonly StudentCapsuleAssignmentStatus[],
): boolean {
  return existingStatuses.includes("ACTIVE");
}

export function deriveLearningProgress(
  startedAt: Date | null,
  requiredResourceIds: readonly string[],
  completedResourceIds: readonly string[],
): LearningProgressState {
  if (requiredResourceIds.length === 0) {
    throw new Error(
      "Assignments must contain at least one required resource.",
    );
  }

  const completedSet =
    new Set(completedResourceIds);

  const allComplete =
    requiredResourceIds.every((id) =>
      completedSet.has(id),
    );

  if (allComplete) {
    return "COMPLETED";
  }

  if (
    startedAt !== null ||
    completedResourceIds.length > 0
  ) {
    return "IN_PROGRESS";
  }

  return "NOT_STARTED";
}

export function getResourceCompletionPercentage(
  requiredResourceIds: readonly string[],
  completedResourceIds: readonly string[],
): number {
  if (requiredResourceIds.length === 0) {
    return 0;
  }

  const completedSet =
    new Set(completedResourceIds);
  const completedCount =
    requiredResourceIds.filter((id) =>
      completedSet.has(id),
    ).length;

  return Math.round(
    (completedCount /
      requiredResourceIds.length) *
      100,
  );
}

export function deriveAssignmentCompletedAt(
  progress: LearningProgressState,
  completionDates: readonly (Date | null)[],
): Date | null {
  if (progress !== "COMPLETED") {
    return null;
  }

  const dates = completionDates
    .filter(
      (date): date is Date =>
        date !== null,
    )
    .sort(
      (left, right) =>
        right.getTime() -
        left.getTime(),
    );

  return dates[0] ?? null;
}
