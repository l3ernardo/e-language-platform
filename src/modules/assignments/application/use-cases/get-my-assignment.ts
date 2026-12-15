import type { StudentAssignmentDetailDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { projectStudentAssignmentDetail } from "@/modules/assignments/application/student-assignment-projection";

export class GetMyAssignment {
  constructor(private readonly repository: StudentAssignmentQueryRepository) {}

  async execute(authenticatedUserId: string, assignmentId: string): Promise<StudentAssignmentDetailDto> {
    const assignment = await this.repository.findByIdForCurrentStudent(authenticatedUserId, assignmentId);
    return projectStudentAssignmentDetail(assignment);
  }
}
