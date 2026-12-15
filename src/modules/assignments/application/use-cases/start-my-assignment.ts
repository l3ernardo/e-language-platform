import type { AssignmentProgressDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentProgressRepository } from "@/modules/assignments/application/ports/student-assignment-progress-repository";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import { projectAssignmentProgress } from "@/modules/assignments/application/assignment-progress-projection";

export class StartMyAssignment {
  constructor(private readonly repository: StudentAssignmentProgressRepository) {}

  execute(authenticatedUserId: string, assignmentId: string): Promise<AssignmentProgressDto> {
    return this.repository.withStudentTransaction(authenticatedUserId, async (transaction) => {
      const assignment = await transaction.findProgressContext(assignmentId);
      let startedAt = assignment.startedAt;

      if (startedAt === null) {
        if (assignment.status !== "ACTIVE") {
          throw new AssignmentServiceError("INVALID_STATUS", "The assignment is not active.");
        }
        if (assignment.capsuleVersion.status !== "PUBLISHED") {
          throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "The assigned capsule is unavailable.");
        }
        startedAt = await transaction.setStartedAt(assignment.id, new Date());
      }

      return projectAssignmentProgress(
        startedAt,
        assignment.capsuleVersion.resources,
        assignment.completions,
      );
    });
  }
}
