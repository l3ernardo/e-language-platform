import { getCurrentUserState } from "@/lib/auth-authorization";
import { assignmentLookupSchema } from "@/lib/validations/assignment.schema";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { StudentAssignmentDetailDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function getMyAssignment(input: unknown): Promise<AssignmentResult<StudentAssignmentDetailDto>> {
  const parsed = assignmentLookupSchema.safeParse(input);
  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The assignment lookup is invalid.");
  }

  try {
    const state = await getCurrentUserState();
    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }

    const assignment = await assignmentModule.getMyAssignment.execute(
      state.user.id,
      parsed.data.assignmentId,
    );
    return assignmentSuccess(assignment);
  } catch (error) {
    return normalizeAssignmentError<StudentAssignmentDetailDto>(error);
  }
}
