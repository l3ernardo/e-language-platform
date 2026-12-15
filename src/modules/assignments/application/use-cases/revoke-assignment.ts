import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type { RevokeAssignmentRepository } from "@/modules/assignments/application/ports/revoke-assignment-repository";

export type RevokeAssignmentInput = {
  assignmentId: string;
  revision: number;
};

export class RevokeAssignment {
  constructor(private readonly repository: RevokeAssignmentRepository) {}

  async execute(
    teacherId: string,
    input: RevokeAssignmentInput,
  ): Promise<{ assignmentId: string; revokedAt: Date }> {
    return this.repository.withTeacherTransaction(teacherId, async (transaction) => {
      await transaction.lockAssignment(input.assignmentId);

      const assignment = await transaction.findAssignment(input.assignmentId);

      if (
        !assignment ||
        assignment.assignedByTeacherId !== teacherId ||
        assignment.studentTeacherId !== teacherId
      ) {
        throw new AssignmentServiceError(
          "NOT_FOUND",
          "The requested assignment was not found.",
        );
      }

      // Revocation is intentionally idempotent: do not re-check the revision
      // or increment it when the assignment is already revoked.
      if (assignment.status === "REVOKED") {
        if (!assignment.revokedAt) {
          throw new AssignmentServiceError(
            "INVALID_STATUS",
            "The revoked assignment has inconsistent timestamps.",
          );
        }

        return {
          assignmentId: assignment.id,
          revokedAt: assignment.revokedAt,
        };
      }

      if (assignment.revision !== input.revision) {
        throw new AssignmentServiceError(
          "CONFLICT",
          "The assignment changed. Refresh and try again.",
        );
      }

      const revokedAt = new Date();
      const updated = await transaction.revokeAssignment(assignment.id, {
        status: "REVOKED",
        revokedAt,
        revision: assignment.revision + 1,
      });

      if (!updated.revokedAt) {
        throw new AssignmentServiceError(
          "INTERNAL_ERROR",
          "The assignment revocation timestamp could not be persisted.",
        );
      }

      return {
        assignmentId: updated.id,
        revokedAt: updated.revokedAt,
      };
    });
  }
}
