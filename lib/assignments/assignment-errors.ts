export const ASSIGNMENT_ERROR_CODES = [
  "INVALID_INPUT",
  "FORBIDDEN",
  "NOT_FOUND",
  "NOT_ASSIGNABLE",
  "UNSUPPORTED_RESOURCE",
  "STALE_VERSION",
  "DUPLICATE_ASSIGNMENT",
  "CONFLICT",
  "INVALID_STATUS",
  "RESOURCE_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type AssignmentErrorCode =
  (typeof ASSIGNMENT_ERROR_CODES)[number];

export type AssignmentResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      code: AssignmentErrorCode;
      message: string;
    };

export class AssignmentServiceError extends Error {
  constructor(
    readonly code: AssignmentErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function assignmentSuccess<T>(
  data: T,
): AssignmentResult<T> {
  return {
    success: true,
    data,
  };
}

export function assignmentFailure<T>(
  code: AssignmentErrorCode,
  message: string,
): AssignmentResult<T> {
  return {
    success: false,
    code,
    message,
  };
}

export function normalizeAssignmentError<T>(
  error: unknown,
): AssignmentResult<T> {
  if (
    error instanceof AssignmentServiceError
  ) {
    return assignmentFailure(
      error.code,
      error.message,
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error
  ) {
    if (
      error.code === "P2002" ||
      error.code === "P2034"
    ) {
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

  console.error(
    "[Assignment Services] Unexpected mutation failure.",
  );

  return assignmentFailure(
    "INTERNAL_ERROR",
    "Unable to complete the assignment operation.",
  );
}
