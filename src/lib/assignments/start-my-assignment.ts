import { getCurrentUserState } from "@/lib/auth-authorization";
import { startAssignmentSchema } from "@/lib/validations/assignment.schema";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { AssignmentProgressDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function startMyAssignment(input: unknown): Promise<AssignmentResult<AssignmentProgressDto>> {
  const parsed = startAssignmentSchema.safeParse(input);
  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The start request is invalid.");
  }

  try {
    const state = await getCurrentUserState();
    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }

    const progress = await assignmentModule.startMyAssignment.execute(
      state.user.id,
      parsed.data.assignmentId,
    );
    return assignmentSuccess(progress);
  } catch (error) {
    return normalizeAssignmentError<AssignmentProgressDto>(error);
  }
}
