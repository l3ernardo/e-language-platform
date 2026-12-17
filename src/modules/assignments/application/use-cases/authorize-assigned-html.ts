import type { StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";

export async function authorizeAssignedHtml(
  repository: StudentAssignmentQueryRepository,
  authenticatedUserId: string,
  assignmentId: string,
  resourceId: string,
): Promise<{ assetId: string; teacherId: string }> {
  const assignment = await repository.findContentForCurrentStudent(authenticatedUserId, assignmentId);
  if (assignment.status !== "ACTIVE" || !assignment.startedAt || assignment.capsuleVersion.status !== "PUBLISHED") {
    throw new AssignmentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  }
  const teacherId = assignment.assignedByTeacherId;
  if (!teacherId || assignment.capsuleOwner?.ownerType !== "TEACHER" || assignment.capsuleOwner.ownerId !== teacherId) {
    throw new AssignmentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  }
  const resource = assignment.capsuleVersion.resources.find(item => item.id === resourceId);
  if (!resource || resource.type !== "INTERACTIVE_HTML" || resource.source !== "FILE" || !resource.assetId || resource.text !== null || resource.url !== null) {
    throw new AssignmentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  }
  return { assetId: resource.assetId, teacherId };
}
