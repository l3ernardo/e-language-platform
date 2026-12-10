
import {
  ContentServiceError,
} from "./content-service-errors";

import {
  getCurrentUser,
} from "@/lib/auth-authorization";

import {
  assertDevelopmentAssetAccess,
} from "./asset-upload-policy";

const responseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export function assetJson(
  data: unknown,
  status = 200,
): Response {
  return Response.json(data, {
    status,
    headers: responseHeaders,
  });
}

export async function authorizeAssetRequest() {
  const user = await getCurrentUser();

  if (!user || user.role !== "TEACHER") {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Teacher access is required.",
    );
  }

  assertDevelopmentAssetAccess();
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");

  if (!origin) {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Cross-origin asset mutations are not permitted.",
    );
  }

  let originUrl: URL;
  let requestUrl: URL;

  try {
    originUrl = new URL(origin);
    requestUrl = new URL(request.url);
  } catch {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Cross-origin asset mutations are not permitted.",
    );
  }

  if (originUrl.origin !== requestUrl.origin) {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Cross-origin asset mutations are not permitted.",
    );
  }
}

export function assetErrorResponse(
  error: unknown,
): Response {
  if (!(error instanceof ContentServiceError)) {
    console.error(
      "[Managed Assets] Unexpected API failure.",
    );

    return assetJson(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unable to complete the asset operation.",
      },
      500,
    );
  }

  const status =
    error.code === "FORBIDDEN"
      ? 403
      : error.code === "NOT_FOUND"
        ? 404
        : error.code === "LIMIT_EXCEEDED"
          ? 413
          : error.code === "CONFLICT" ||
              error.code === "INVALID_STATUS" ||
              error.code === "ASSET_NOT_READY"
            ? 409
            : error.code === "INTERNAL_ERROR"
              ? 500
              : 400;

  return assetJson(
    {
      success: false,
      code: error.code,
      message: error.message,
    },
    status,
  );
}
