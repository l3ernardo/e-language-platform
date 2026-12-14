import type { UpdateAssignmentRepository } from "@/modules/assignments/application/ports/update-assignment-repository";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";

export type UpdateAssignmentMetadataInput = {
  assignmentId: string;
  revision: number;
  instructions?: string | null;
  dueDate?: Date | null;
};

export class UpdateAssignmentMetadata {
  constructor(private readonly repository: UpdateAssignmentRepository) {}

  async execute(
    teacherId: string,
    input: UpdateAssignmentMetadataInput,
  ): Promise<{ assignmentId: string; revision: number }> {
    return this.repository.withTeacherTransaction(teacherId, async (transaction) => {
      await transaction.lockAssignment(input.assignmentId);

      const assignment = await transaction.findTeacherAssignment(
        input.assignmentId,
        teacherId,
      );

      if (!assignment) {
        throw new AssignmentServiceError("NOT_FOUND", "The requested assignment was not found.");
      }

      if (assignment.studentTeacherId !== teacherId) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "The assignment is no longer in this teacher's scope.",
        );
      }

      if (assignment.status === "REVOKED") {
        throw new AssignmentServiceError("INVALID_STATUS", "Revoked assignments cannot be updated.");
      }

      if (assignment.revision !== input.revision) {
        throw new AssignmentServiceError(
          "CONFLICT",
          "The assignment changed. Refresh and try again.",
        );
      }

      const data: {
        instructions?: string | null;
        dueDate?: Date | null;
        revision: number;
      } = {
        revision: assignment.revision + 1,
      };

      if (input.instructions !== undefined) {
        data.instructions = input.instructions;
      }

      if (input.dueDate !== undefined) {
        data.dueDate = input.dueDate;
      }

      const updated = await transaction.updateAssignment(assignment.id, data);

      return {
        assignmentId: updated.id,
        revision: updated.revision,
      };
    });
  }
}
