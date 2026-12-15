import {
  assignmentFailure,
  assignmentSuccess,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { TeacherAssignmentQueryRepository } from "@/modules/assignments/application/ports/teacher-assignment-query-repository";
import { projectTeacherAssignment } from "@/modules/assignments/application/teacher-assignment-projection";

export class GetTeacherAssignment {
  constructor(private readonly repository: TeacherAssignmentQueryRepository) {}

  async execute(
    teacherId: string,
    assignmentId: string,
  ): Promise<AssignmentResult<TeacherAssignmentDto>> {
    const assignment = await this.repository.findById(teacherId, assignmentId);

    if (!assignment) {
      return assignmentFailure("NOT_FOUND", "The requested assignment was not found.");
    }

    return assignmentSuccess(projectTeacherAssignment(assignment));
  }
}
