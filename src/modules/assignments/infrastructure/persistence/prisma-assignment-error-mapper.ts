import {
  assignmentFailure,
  AssignmentServiceError,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";

export function normalizeAssignmentError<T>(
  error: unknown,
): AssignmentResult<T> {
  if (error instanceof AssignmentServiceError) {
    return assignmentFailure(error.code, error.message);
  }

  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "P2002" || error.code === "P2034") {
      return assignmentFailure(
        "CONFLICT",
        "The assignment changed concurrently. Refresh and try again.",
      );
    }

    if (error.code === "P2025") {
      return assignmentFailure(
        "NOT_FOUND",
        "The requested assignment was not found.",
      );
    }
  }

  console.error("[Assignment Services] Unexpected mutation failure.");

  return assignmentFailure(
    "INTERNAL_ERROR",
    "Unable to complete the assignment operation.",
  );
}
