import { getCurrentUserState } from "@/lib/auth-authorization";
import { completeResourceSchema } from "@/lib/validations/assignment.schema";
import { assignmentFailure, assignmentSuccess, AssignmentServiceError, type AssignmentResult } from "@/modules/assignments/application/assignment-errors";
import type { AssignmentResourceDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function getMyAuthorizedResource(input: unknown): Promise<AssignmentResult<AssignmentResourceDto>> {
  const parsed = completeResourceSchema.safeParse(input);
  if (!parsed.success) return assignmentFailure("INVALID_INPUT", "The resource lookup is invalid.");

  try {
    const state = await getCurrentUserState();
    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }
    const resource = await assignmentModule.getMyAuthorizedResource.execute(
      state.user.id,
      parsed.data.assignmentId,
      parsed.data.resourceId,
    );
    return assignmentSuccess(resource);
  } catch (error) {
    return normalizeAssignmentError<AssignmentResourceDto>(error);
  }
}
