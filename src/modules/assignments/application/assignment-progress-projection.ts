import type { AssignmentProgressDto } from "@/modules/assignments/application/dto/assignment-dto";
import type {
  StudentProgressCompletionSnapshot,
  StudentProgressResourceSnapshot,
} from "@/modules/assignments/application/ports/student-assignment-progress-repository";
import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "@/modules/assignments/domain/assignment-domain";

export function projectAssignmentProgress(
  startedAt: Date | null,
  resources: readonly StudentProgressResourceSnapshot[],
  completions: readonly StudentProgressCompletionSnapshot[],
): AssignmentProgressDto {
  const requiredIds = resources.map((resource) => resource.id);
  const completedIds = [...new Set(completions.map((completion) => completion.resourceId))];
  const state = deriveLearningProgress(startedAt, requiredIds, completedIds);

  return {
    state,
    requiredResourceCount: requiredIds.length,
    completedResourceCount: completedIds.length,
    completionPercentage: getResourceCompletionPercentage(requiredIds, completedIds),
    startedAt,
    completedAt: deriveAssignmentCompletedAt(
      state,
      completions.map((completion) => completion.completedAt),
    ),
    completedResourceIds: completedIds,
  };
}
