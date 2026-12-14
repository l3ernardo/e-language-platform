import { getCurrentUserState } from "@/lib/auth-authorization";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
} from "@/modules/assignments/application/assignment-errors";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function listAssignableCapsules() {
  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "TEACHER") {
      throw new AssignmentServiceError("FORBIDDEN", "Teacher access is required.");
    }

    const result = await assignmentModule.listAssignableCapsules.execute(state.user.id);
    return assignmentSuccess(result);
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}
