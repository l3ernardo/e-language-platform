import { CreateStudentAssignment } from "@/modules/assignments/application/use-cases/create-student-assignment";
import { PrismaCreateStudentAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-create-student-assignment-repository";

export function createAssignmentModule() {
  return {
    createStudentAssignment: new CreateStudentAssignment(
      new PrismaCreateStudentAssignmentRepository(),
    ),
  };
}
