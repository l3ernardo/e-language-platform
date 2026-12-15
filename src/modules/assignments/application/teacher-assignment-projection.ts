import { pedagogicalMetadataSchema } from "@/lib/validations/content-metadata.schema";
import type {
  AssignmentProgressDto,
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";
import type { TeacherAssignmentSnapshot } from "@/modules/assignments/application/ports/teacher-assignment-query-repository";
import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "@/modules/assignments/domain/assignment-domain";

function buildProgress(
  startedAt: Date | null,
  requiredResourceIds: readonly string[],
  completions: TeacherAssignmentSnapshot["completions"],
): AssignmentProgressDto {
  const completedIds = completions.map((completion) => completion.resourceId);
  const state = deriveLearningProgress(startedAt, requiredResourceIds, completedIds);

  return {
    state,
    requiredResourceCount: requiredResourceIds.length,
    completedResourceCount: new Set(completedIds).size,
    completionPercentage: getResourceCompletionPercentage(requiredResourceIds, completedIds),
    startedAt,
    completedAt: deriveAssignmentCompletedAt(
      state,
      completions.map((completion) => completion.completedAt),
    ),
    completedResourceIds: [...new Set(completedIds)],
  };
}

export function projectTeacherAssignment(
  assignment: TeacherAssignmentSnapshot,
): TeacherAssignmentDto {
  const resources = assignment.capsuleVersion.resources;
  const completedAtByResource = new Map(
    assignment.completions.map((completion) => [
      completion.resourceId,
      completion.completedAt,
    ]),
  );
  const metadata = pedagogicalMetadataSchema.safeParse(assignment.capsuleVersion.metadata);

  return {
    id: assignment.id,
    studentId: assignment.studentId,
    studentName: assignment.student.name,
    capsuleId: assignment.capsuleVersion.capsuleId,
    capsuleVersionId: assignment.capsuleVersionId,
    capsuleVersionNumber: assignment.capsuleVersion.versionNumber,
    capsuleTitle: assignment.capsuleVersion.title,
    status: assignment.status,
    instructions: assignment.instructions,
    dueDate: assignment.dueDate,
    assignedAt: assignment.assignedAt,
    revokedAt: assignment.revokedAt,
    startedAt: assignment.startedAt,
    revision: assignment.revision,
    learningCycleStages: metadata.success ? metadata.data.learningCycleStages : [],
    progress: buildProgress(
      assignment.startedAt,
      resources.map((resource) => resource.id),
      assignment.completions,
    ),
    resourceProgress: resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      position: resource.position,
      completedAt: completedAtByResource.get(resource.id) ?? null,
    })),
  };
}
