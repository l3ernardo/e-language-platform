import type { StudentAssignmentListItemDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { projectStudentAssignmentListItem } from "@/modules/assignments/application/student-assignment-projection";

export class ListMyAssignments {
  constructor(private readonly repository: StudentAssignmentQueryRepository) {}

  async execute(authenticatedUserId: string): Promise<StudentAssignmentListItemDto[]> {
    const assignments = await this.repository.findForCurrentStudent(authenticatedUserId);
    return assignments.map(projectStudentAssignmentListItem);
  }
}
