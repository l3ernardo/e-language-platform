import { getCurrentUserState } from "@/lib/auth-authorization";
import { completeResourceSchema } from "@/lib/validations/assignment.schema";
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

export async function completeMyResource(input: unknown): Promise<AssignmentResult<AssignmentProgressDto>> {
  const parsed = completeResourceSchema.safeParse(input);
  if (!parsed.success) {
    return assignmentFailure("INVALID_INPUT", "The resource completion request is invalid.");
  }

  try {
    const state = await getCurrentUserState();
    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }

    const progress = await assignmentModule.completeMyResource.execute(
      state.user.id,
      parsed.data.assignmentId,
      parsed.data.resourceId,
    );
    return assignmentSuccess(progress);
  } catch (error) {
    return normalizeAssignmentError<AssignmentProgressDto>(error);
  }
}
