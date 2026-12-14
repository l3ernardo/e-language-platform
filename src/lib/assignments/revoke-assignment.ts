import { getCurrentUserState } from "@/lib/auth-authorization";
import { revokeAssignmentSchema } from "@/lib/validations/assignment.schema";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
} from "@/modules/assignments/application/assignment-errors";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function revokeAssignment(input: unknown) {
  const parsed = revokeAssignmentSchema.safeParse(input);

  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The revoke request is invalid.");
  }

  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "TEACHER") {
      throw new AssignmentServiceError("FORBIDDEN", "Teacher access is required.");
    }

    const result = await assignmentModule.revokeAssignment.execute(
      state.user.id,
      parsed.data,
    );

    return assignmentSuccess(result);
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}
