import type {
  AssignmentProgressDto,
  StudentAssignmentListItemDto,
} from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentListSnapshot } from "@/modules/assignments/application/ports/student-assignment-query-repository";
import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "@/modules/assignments/domain/assignment-domain";

function buildProgress(
  assignment: StudentAssignmentListSnapshot,
): AssignmentProgressDto {
  const requiredIds = assignment.capsuleVersion.resources.map((resource) => resource.id);
  const completedIds = [...new Set(assignment.completions.map((completion) => completion.resourceId))];
  const state = deriveLearningProgress(assignment.startedAt, requiredIds, completedIds);

  return {
    state,
    requiredResourceCount: requiredIds.length,
    completedResourceCount: completedIds.length,
    completionPercentage: getResourceCompletionPercentage(requiredIds, completedIds),
    startedAt: assignment.startedAt,
    completedAt: deriveAssignmentCompletedAt(
      state,
      assignment.completions.map((completion) => completion.completedAt),
    ),
    completedResourceIds: completedIds,
  };
}


export function projectStudentAssignmentDetail(
  assignment: import("@/modules/assignments/application/ports/student-assignment-query-repository").StudentAssignmentDetailSnapshot,
): import("@/modules/assignments/application/dto/assignment-dto").StudentAssignmentDetailDto {
  const requiredIds = assignment.resources.map((resource) => resource.id);
  const completedIds = [...new Set(assignment.completions.map((completion) => completion.resourceId))];
  const state = deriveLearningProgress(assignment.startedAt, requiredIds, completedIds);

  return {
    id: assignment.id,
    status: assignment.status,
    instructions: assignment.status === "ACTIVE" ? assignment.instructions : null,
    dueDate: assignment.dueDate,
    assignedAt: assignment.assignedAt,
    revokedAt: assignment.status === "REVOKED" ? assignment.revokedAt : null,
    startedAt: assignment.startedAt,
    revision: assignment.revision,
    progress: {
      state,
      requiredResourceCount: requiredIds.length,
      completedResourceCount: completedIds.length,
      completionPercentage: getResourceCompletionPercentage(requiredIds, completedIds),
      startedAt: assignment.startedAt,
      completedAt: deriveAssignmentCompletedAt(
        state,
        assignment.completions.map((completion) => completion.completedAt),
      ),
      completedResourceIds: completedIds,
    },
  };
}

export function projectStudentAssignmentListItem(
  assignment: StudentAssignmentListSnapshot,
): StudentAssignmentListItemDto {
  const active = assignment.status === "ACTIVE";

  return {
    id: assignment.id,
    capsuleVersionId: assignment.capsuleVersionId,
    capsuleTitle: active ? assignment.capsuleVersion.title : "Revoked assignment",
    capsuleDescription: active ? assignment.capsuleVersion.description : null,
    learningCycleStages: active ? assignment.capsuleVersion.learningCycleStages : [],
    resourceCount: active ? assignment.capsuleVersion.resources.length : 0,
    status: assignment.status,
    instructions: active ? assignment.instructions : null,
    dueDate: assignment.dueDate,
    assignedAt: assignment.assignedAt,
    revokedAt: assignment.status === "REVOKED" ? assignment.revokedAt : null,
    startedAt: assignment.startedAt,
    revision: assignment.revision,
    progress: buildProgress(assignment),
  };
}
