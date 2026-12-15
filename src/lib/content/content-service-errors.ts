
export const CONTENT_SERVICE_ERROR_CODES = [
  "INVALID_INPUT",
  "NOT_FOUND",
  "FORBIDDEN",
  "CONFLICT",
  "INVALID_STATUS",
  "INVALID_MEMBERSHIP",
  "PUBLICATION_NOT_READY",
  "ASSET_NOT_READY",
  "LIMIT_EXCEEDED",
  "INTERNAL_ERROR",
] as const;

export type ContentServiceErrorCode =
  (typeof CONTENT_SERVICE_ERROR_CODES)[number];

export class ContentServiceError extends Error {
  readonly code: ContentServiceErrorCode;

  constructor(
    code: ContentServiceErrorCode,
    message: string,
  ) {
    super(message);

    this.name = "ContentServiceError";
    this.code = code;
  }
}

export type ContentMutationResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      code: ContentServiceErrorCode;
      message: string;
    };

export function contentSuccess<T>(
  data: T,
): ContentMutationResult<T> {
  return {
    success: true,
    data,
  };
}

export function contentFailure<T>(
  code: ContentServiceErrorCode,
  message: string,
): ContentMutationResult<T> {
  return {
    success: false,
    code,
    message,
  };
}

export function normalizeContentMutationError<T>(
  error: unknown,
): ContentMutationResult<T> {
  if (error instanceof ContentServiceError) {
    return contentFailure(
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
      return contentFailure(
        "CONFLICT",
        "Content changed concurrently. Refresh and try again.",
      );
    }

    if (error.code === "P2025") {
      return contentFailure(
        "NOT_FOUND",
        "The requested content was not found.",
      );
    }
  }

  console.error(
    "[Content Library] Unexpected mutation failure.",
  );

  return contentFailure(
    "INTERNAL_ERROR",
    "Unable to complete the content operation.",
  );
}
