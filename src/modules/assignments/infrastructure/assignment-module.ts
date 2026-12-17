import { isStudentHtmlDevelopmentEnabled } from "@/lib/assignments/student-html-development";
import { CreateStudentAssignment } from "@/modules/assignments/application/use-cases/create-student-assignment";
import { UpdateAssignmentMetadata } from "@/modules/assignments/application/use-cases/update-assignment-metadata";
import { RevokeAssignment } from "@/modules/assignments/application/use-cases/revoke-assignment";
import { ListAssignableCapsules } from "@/modules/assignments/application/use-cases/list-assignable-capsules";
import { ListStudentAssignments } from "@/modules/assignments/application/use-cases/list-student-assignments";
import { GetTeacherAssignment } from "@/modules/assignments/application/use-cases/get-teacher-assignment";
import { ListMyAssignments } from "@/modules/assignments/application/use-cases/list-my-assignments";
import { GetMyAssignment } from "@/modules/assignments/application/use-cases/get-my-assignment";
import { GetMyAssignedCapsule } from "@/modules/assignments/application/use-cases/get-my-assigned-capsule";
import { GetMyAuthorizedResource } from "@/modules/assignments/application/use-cases/get-my-authorized-resource";
import { StartMyAssignment } from "@/modules/assignments/application/use-cases/start-my-assignment";
import { CompleteMyResource } from "@/modules/assignments/application/use-cases/complete-my-resource";

import { PrismaCreateStudentAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-create-student-assignment-repository";
import { PrismaUpdateAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-update-assignment-repository";
import { PrismaRevokeAssignmentRepository } from "@/modules/assignments/infrastructure/persistence/prisma-revoke-assignment-repository";
import { PrismaListAssignableCapsulesRepository } from "@/modules/assignments/infrastructure/persistence/prisma-list-assignable-capsules-repository";
import { PrismaTeacherAssignmentQueryRepository } from "@/modules/assignments/infrastructure/persistence/prisma-teacher-assignment-query-repository";
import { PrismaStudentAssignmentQueryRepository } from "@/modules/assignments/infrastructure/persistence/prisma-student-assignment-query-repository";
import { PrismaStudentAssignmentProgressRepository } from "@/modules/assignments/infrastructure/persistence/prisma-student-assignment-progress-repository";

export function createAssignmentModule() {
  const allowInteractiveHtml = isStudentHtmlDevelopmentEnabled();
  const teacherAssignmentQueryRepository = new PrismaTeacherAssignmentQueryRepository();
  const studentAssignmentQueryRepository = new PrismaStudentAssignmentQueryRepository();
  const studentAssignmentProgressRepository = new PrismaStudentAssignmentProgressRepository();

  return {
    createStudentAssignment: new CreateStudentAssignment(
      new PrismaCreateStudentAssignmentRepository(),
      allowInteractiveHtml,
    ),
    updateAssignmentMetadata: new UpdateAssignmentMetadata(
      new PrismaUpdateAssignmentRepository(),
    ),
    revokeAssignment: new RevokeAssignment(
      new PrismaRevokeAssignmentRepository(),
    ),
    listAssignableCapsules: new ListAssignableCapsules(
      new PrismaListAssignableCapsulesRepository(),
      allowInteractiveHtml,
    ),
    listStudentAssignments: new ListStudentAssignments(
      teacherAssignmentQueryRepository,
    ),
    getTeacherAssignment: new GetTeacherAssignment(
      teacherAssignmentQueryRepository,
    ),
    listMyAssignments: new ListMyAssignments(
      studentAssignmentQueryRepository,
    ),
    getMyAssignment: new GetMyAssignment(studentAssignmentQueryRepository),
    getMyAssignedCapsule: new GetMyAssignedCapsule(studentAssignmentQueryRepository, allowInteractiveHtml),
    getMyAuthorizedResource: new GetMyAuthorizedResource(studentAssignmentQueryRepository, allowInteractiveHtml),
    startMyAssignment: new StartMyAssignment(studentAssignmentProgressRepository),
    completeMyResource: new CompleteMyResource(studentAssignmentProgressRepository),
  };
}
