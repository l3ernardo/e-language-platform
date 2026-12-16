export type StudentLearningStatus =
  | "ON_TRACK"
  | "NEEDS_ATTENTION"
  | "NO_ACTIVE_LEARNING";

export type LearningAssignmentEvidence = {
  dueDate: Date | null;
  resources: readonly { id: string }[];
  completions: readonly { resourceId: string }[];
};

export type StudentLearningStatusResult = {
  status: StudentLearningStatus;
  detail: string;
};

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Derives an operational follow-up signal from active assignment evidence.
 * It does not measure language proficiency or overall learning quality.
 */
export function deriveStudentLearningStatus(
  assignments: readonly LearningAssignmentEvidence[],
  today: Date = new Date(),
  academicStatus: "ACTIVE" | "INACTIVE" | "ARCHIVED" = "ACTIVE",
): StudentLearningStatusResult {
  if (academicStatus !== "ACTIVE") {
    return {
      status: "NO_ACTIVE_LEARNING",
      detail: `Academic status: ${academicStatus.toLowerCase()}`,
    };
  }

  if (assignments.length === 0) {
    return {
      status: "NO_ACTIVE_LEARNING",
      detail: "No active learning assigned",
    };
  }

  const todayKey = toUtcDateKey(today);
  const overdueCount = assignments.filter((assignment) => {
    if (!assignment.dueDate) return false;

    const completedIds = new Set(
      assignment.completions.map((completion) => completion.resourceId),
    );
    const isComplete =
      assignment.resources.length > 0 &&
      assignment.resources.every((resource) => completedIds.has(resource.id));

    return !isComplete && toUtcDateKey(assignment.dueDate) < todayKey;
  }).length;

  if (overdueCount > 0) {
    return {
      status: "NEEDS_ATTENTION",
      detail: `${overdueCount} overdue assignment${overdueCount === 1 ? "" : "s"}`,
    };
  }

  return {
    status: "ON_TRACK",
    detail: assignments.length === 1
      ? "No overdue assignments"
      : `No overdue assignments · ${assignments.length} active assignments`,
  };
}
