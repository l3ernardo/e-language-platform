import type { StudentAssignmentContentSnapshot, StudentAssignmentContentResourceSnapshot } from "@/modules/assignments/application/ports/student-assignment-query-repository";

export function isAssignedHtmlResource(assignment: StudentAssignmentContentSnapshot, resource: StudentAssignmentContentResourceSnapshot): boolean {
  return Boolean(assignment.assignedByTeacherId &&
    assignment.capsuleOwner?.ownerType === "TEACHER" &&
    assignment.capsuleOwner.ownerId === assignment.assignedByTeacherId &&
    resource.source === "FILE" && resource.type === "INTERACTIVE_HTML" &&
    resource.assetId && resource.text === null && resource.url === null);
}
