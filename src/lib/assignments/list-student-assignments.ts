import { getCurrentUserState } from "@/lib/auth-authorization";
import { studentAssignmentListingSchema } from "@/lib/validations/assignment.schema";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function listStudentAssignments(input: unknown): Promise<
  AssignmentResult<TeacherAssignmentDto[]>
> {
  const parsed = studentAssignmentListingSchema.safeParse(input);

  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The assignment listing request is invalid.");
  }

  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "TEACHER") {
      throw new AssignmentServiceError("FORBIDDEN", "Teacher access is required.");
    }

    const assignments = await assignmentModule.listStudentAssignments.execute(
      state.user.id,
      parsed.data.studentId,
    );

    return assignmentSuccess(assignments);
  } catch (error) {
    return normalizeAssignmentError<TeacherAssignmentDto[]>(error);
  }
}
