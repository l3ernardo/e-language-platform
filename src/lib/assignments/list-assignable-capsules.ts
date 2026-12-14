import { getCurrentUserState } from "@/lib/auth-authorization";
import {
  assignmentFailure,
  assignmentSuccess,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { AssignableCapsuleDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function listAssignableCapsules(): Promise<
  AssignmentResult<AssignableCapsuleDto[]>
> {
  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "TEACHER") {
      throw new AssignmentServiceError("FORBIDDEN", "Teacher access is required.");
    }

    const result = await assignmentModule.listAssignableCapsules.execute(state.user.id);
    return assignmentSuccess(result);
  } catch (error) {
    return normalizeAssignmentError<AssignableCapsuleDto[]>(error);
  }
}
