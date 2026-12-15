import { getCurrentUserState } from "@/lib/auth-authorization";
import {
  assignmentSuccess,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";
import type { StudentAssignmentListItemDto } from "@/modules/assignments/application/dto/assignment-dto";
import { createAssignmentModule } from "@/modules/assignments/infrastructure/assignment-module";
import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

const assignmentModule = createAssignmentModule();

export async function listMyAssignments(): Promise<
  AssignmentResult<StudentAssignmentListItemDto[]>
> {
  try {
    const state = await getCurrentUserState();

    if (state.status !== "authenticated" || state.user.role !== "STUDENT") {
      throw new AssignmentServiceError("FORBIDDEN", "Student access is required.");
    }

    const assignments = await assignmentModule.listMyAssignments.execute(state.user.id);
    return assignmentSuccess(assignments);
  } catch (error) {
    return normalizeAssignmentError<StudentAssignmentListItemDto[]>(error);
  }
}
