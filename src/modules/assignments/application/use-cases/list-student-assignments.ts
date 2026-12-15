import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { TeacherAssignmentQueryRepository } from "@/modules/assignments/application/ports/teacher-assignment-query-repository";
import { projectTeacherAssignment } from "@/modules/assignments/application/teacher-assignment-projection";

export class ListStudentAssignments {
  constructor(private readonly repository: TeacherAssignmentQueryRepository) {}

  async execute(teacherId: string, studentId: string): Promise<TeacherAssignmentDto[]> {
    const assignments = await this.repository.findForStudent(teacherId, studentId);
    const projected = assignments.map(projectTeacherAssignment);

    projected.sort((left, right) =>
      left.status === right.status
        ? right.assignedAt.getTime() - left.assignedAt.getTime()
        : left.status === "ACTIVE"
          ? -1
          : 1,
    );

    return projected;
  }
}
