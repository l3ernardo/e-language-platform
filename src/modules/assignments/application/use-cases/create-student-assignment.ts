import type { CreateStudentAssignmentRepository } from "@/modules/assignments/application/ports/create-student-assignment-repository";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import {
  isPublishedCapsuleAssignable,
  isSupportedAssignmentResource,
} from "@/modules/assignments/domain/assignment-policy";

export type CreateStudentAssignmentInput = {
  studentId: string;
  capsuleId: string;
  confirmedVersionId: string;
  expectedCapsuleRevision: number;
  instructions?: string | null;
  dueDate?: Date | null;
};

export class CreateStudentAssignment {
  constructor(private readonly repository: CreateStudentAssignmentRepository, private readonly allowInteractiveHtml = false) {}

  async execute(teacherId: string, input: CreateStudentAssignmentInput): Promise<{ assignmentId: string }> {
    return this.repository.withTeacherTransaction(teacherId, async (transaction) => {
      const studentLocked = await transaction.lockStudent(input.studentId);

      if (!studentLocked) {
        throw new AssignmentServiceError("NOT_FOUND", "The requested student was not found.");
      }

      const student = await transaction.findStudent(input.studentId);

      if (!student || student.teacherId !== teacherId) {
        throw new AssignmentServiceError("FORBIDDEN", "The student is not available to this teacher.");
      }

      if (student.status !== "ACTIVE") {
        throw new AssignmentServiceError("NOT_ASSIGNABLE", "Assignments require an active academic student.");
      }

      await transaction.lockCapsule(input.capsuleId);
      const capsule = await transaction.findTeacherOwnedCapsule(input.capsuleId, teacherId);

      if (!capsule) {
        throw new AssignmentServiceError("NOT_FOUND", "The requested capsule was not found.");
      }

      if (capsule.status === "ARCHIVED") {
        throw new AssignmentServiceError("NOT_ASSIGNABLE", "Archived capsules cannot receive assignments.");
      }

      const latestVersion = capsule.versions[0] ?? null;

      if (!latestVersion) {
        throw new AssignmentServiceError("NOT_ASSIGNABLE", "The capsule has no published version.");
      }

      if (
        input.confirmedVersionId !== latestVersion.id ||
        input.expectedCapsuleRevision !== capsule.revision
      ) {
        throw new AssignmentServiceError("STALE_VERSION", "The capsule changed. Refresh the published version.");
      }

      if (latestVersion.resources.length === 0) {
        throw new AssignmentServiceError("NOT_ASSIGNABLE", "Empty published capsules cannot be assigned.");
      }

      if (!latestVersion.resources.every((resource) => isSupportedAssignmentResource(resource, { allowInteractiveHtml: this.allowInteractiveHtml, teacherId }))) {
        throw new AssignmentServiceError(
          "UNSUPPORTED_RESOURCE",
          "The latest published version contains unsupported resources.",
        );
      }

      const eligible = isPublishedCapsuleAssignable({
        capsuleId: capsule.id,
        capsuleOwnerType: capsule.ownerType,
        capsuleOwnerId: capsule.ownerId,
        capsuleStatus: capsule.status,
        teacherId,
        confirmedVersionId: input.confirmedVersionId,
        expectedCapsuleRevision: input.expectedCapsuleRevision,
        capsuleRevision: capsule.revision,
        latestPublishedVersionId: latestVersion.id,
        latestPublishedVersionStatus: latestVersion.status,
        resources: latestVersion.resources,
      }, { allowInteractiveHtml: this.allowInteractiveHtml });

      if (!eligible) {
        throw new AssignmentServiceError("NOT_ASSIGNABLE", "The capsule is not eligible for assignment.");
      }

      const assignment = await transaction.createAssignment({
        studentId: input.studentId,
        assignedByTeacherId: teacherId,
        capsuleVersionId: latestVersion.id,
        instructions: input.instructions ?? null,
        dueDate: input.dueDate ?? null,
      });

      return { assignmentId: assignment.id };
    });
  }
}
