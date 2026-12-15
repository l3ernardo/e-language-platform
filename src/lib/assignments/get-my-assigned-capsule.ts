import { getCurrentUserState } from "@/lib/auth-authorization";
import { assignmentLookupSchema } from "@/lib/validations/assignment.schema";
import { assignmentFailure, assignmentSuccess, AssignmentServiceError, type AssignmentResult } from "@/modules/assignments/application/assignment-errors";
import type { StudentAssignedCapsuleDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function getMyAssignedCapsule(input: unknown): Promise<AssignmentResult<StudentAssignedCapsuleDto>> {
  const parsed = assignmentLookupSchema.safeParse(input);
  if (!parsed.success) return assignmentFailure("INVALID_INPUT", "The capsule lookup is invalid.");

  try {
    const state = await getCurrentUserState();
    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }
    const capsule = await assignmentModule.getMyAssignedCapsule.execute(state.user.id, parsed.data.assignmentId);
    return assignmentSuccess(capsule);
  } catch (error) {
    return normalizeAssignmentError<StudentAssignedCapsuleDto>(error);
  }
}
