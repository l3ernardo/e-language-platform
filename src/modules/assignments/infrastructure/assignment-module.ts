import { CreateStudentAssignment } from "@/modules/assignments/application/use-cases/create-student-assignment";
import { UpdateAssignmentMetadata } from "@/modules/assignments/application/use-cases/update-assignment-metadata";
import { RevokeAssignment } from "@/modules/assignments/application/use-cases/revoke-assignment";
import { PrismaCreateStudentAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-create-student-assignment-repository";
import { PrismaUpdateAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-update-assignment-repository";
import { PrismaRevokeAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-revoke-assignment-repository";

export function createAssignmentModule() {
  return {
    createStudentAssignment: new CreateStudentAssignment(
      new PrismaCreateStudentAssignmentRepository(),
    ),
    updateAssignmentMetadata: new UpdateAssignmentMetadata(
      new PrismaUpdateAssignmentRepository(),
    ),
    revokeAssignment: new RevokeAssignment(
      new PrismaRevokeAssignmentRepository(),
    ),
  };
}
