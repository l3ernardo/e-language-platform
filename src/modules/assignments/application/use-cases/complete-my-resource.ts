import type { AssignmentProgressDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentProgressRepository } from "@/modules/assignments/application/ports/student-assignment-progress-repository";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import { projectAssignmentProgress } from "@/modules/assignments/application/assignment-progress-projection";

function isSupportedResource(resource: {
  type: string;
  source: string;
  text: string | null;
  url: string | null;
}): boolean {
  if (resource.source === "NATIVE" && resource.type === "TEXT") {
    return resource.text !== null && resource.text.trim().length > 0;
  }

  if (
    resource.source === "EXTERNAL" &&
    (resource.type === "EXTERNAL_VIDEO" || resource.type === "EXTERNAL_ACTIVITY" || resource.type === "PRESENTATION") &&
    resource.url
  ) {
    try {
      const url = new URL(resource.url);
      return url.protocol === "https:" && url.username === "" && url.password === "" && url.port === "";
    } catch {
      return false;
    }
  }

  return false;
}

export class CompleteMyResource {
  constructor(private readonly repository: StudentAssignmentProgressRepository) {}

  execute(
    authenticatedUserId: string,
    assignmentId: string,
    resourceId: string,
  ): Promise<AssignmentProgressDto> {
    return this.repository.withStudentTransaction(authenticatedUserId, async (transaction) => {
      const assignment = await transaction.findProgressContext(assignmentId);

      if (assignment.startedAt === null) {
        throw new AssignmentServiceError(
          "INVALID_STATUS",
          "The assignment must be started before resource completion.",
        );
      }

      const resource = assignment.capsuleVersion.resources.find((item) => item.id === resourceId);
      if (!resource) {
        throw new AssignmentServiceError("NOT_FOUND", "The requested resource was not found.");
      }
      if (!isSupportedResource(resource)) {
        throw new AssignmentServiceError("UNSUPPORTED_RESOURCE", "The requested resource is unavailable.");
      }

      let completions = assignment.completions;
      const existing = await transaction.findCompletion(assignment.id, resource.id);

      if (!existing) {
        const created = await transaction.createCompletion(
          assignment.id,
          resource.id,
          assignment.capsuleVersionId,
        );
        completions = [...completions, created].sort(
          (left, right) => left.completedAt.getTime() - right.completedAt.getTime(),
        );
      }

      return projectAssignmentProgress(
        assignment.startedAt,
        assignment.capsuleVersion.resources,
        completions,
      );
    });
  }
}
