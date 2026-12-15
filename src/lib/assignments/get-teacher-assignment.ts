import { getCurrentUserState } from "@/lib/auth-authorization";
import { assignmentLookupSchema } from "@/lib/validations/assignment.schema";
import {
  assignmentFailure,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function getTeacherAssignment(input: unknown): Promise<
  AssignmentResult<TeacherAssignmentDto>
> {
  const parsed = assignmentLookupSchema.safeParse(input);

  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The assignment lookup is invalid.");
  }

  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "TEACHER") {
      throw new AssignmentServiceError("FORBIDDEN", "Teacher access is required.");
    }

    return await assignmentModule.getTeacherAssignment.execute(
      state.user.id,
      parsed.data.assignmentId,
    );
  } catch (error) {
    return normalizeAssignmentError<TeacherAssignmentDto>(error);
  }
}
