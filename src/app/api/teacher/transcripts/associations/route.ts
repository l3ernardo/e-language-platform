
import {
  associateTranscriptWithLesson,
} from "@/lib/content/managed-asset-service";

import {
  assetJson,
  assetErrorResponse,
  authorizeAssetRequest,
  assertSameOrigin,
} from "@/lib/content/asset-http";

import {
  ContentServiceError,
} from "@/lib/content/content-service-errors";

export async function POST(
  request: Request,
): Promise<Response> {
  try {
    await authorizeAssetRequest();

    assertSameOrigin(request);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid JSON request body is required.",
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("assetId" in body) ||
      !("lessonBookingId" in body) ||
      typeof body.assetId !== "string" ||
      typeof body.lessonBookingId !== "string" ||
      !body.assetId.trim() ||
      !body.lessonBookingId.trim() ||
      body.assetId.length > 128 ||
      body.lessonBookingId.length > 128
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid asset ID and lesson booking ID are required.",
      );
    }

    const association =
      await associateTranscriptWithLesson(
        body.assetId,
        body.lessonBookingId,
      );

    return assetJson(
      {
        success: true,
        data: association,
      },
      201,
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}
