
import {
  analyzeLessonTranscript,
} from "@/lib/ai/transcript-analysis-service";

import {
  assetJson,
  assetErrorResponse,
  authorizeAssetRequest,
  assertSameOrigin,
} from "@/lib/content/asset-http";

import {
  ContentServiceError,
} from "@/lib/content/content-service-errors";

interface AnalyzeTranscriptRequest {
  lessonBookingId: string;
  transcriptId: string;
}

function isValidRequest(
  value: unknown,
): value is AnalyzeTranscriptRequest {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const body = value as Record<string, unknown>;

  return (
    typeof body.lessonBookingId === "string" &&
    body.lessonBookingId.trim().length > 0 &&
    body.lessonBookingId.length <= 128 &&
    typeof body.transcriptId === "string" &&
    body.transcriptId.trim().length > 0 &&
    body.transcriptId.length <= 128
  );
}

export async function POST(request: Request) {
  try {
    await authorizeAssetRequest();
    assertSameOrigin(request);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "Invalid JSON request body.",
      );
    }

    if (!isValidRequest(body)) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid lesson booking ID and transcript ID are required.",
      );
    }

    const result = await analyzeLessonTranscript({
      lessonBookingId: body.lessonBookingId,
      transcriptId: body.transcriptId,
    });

    return assetJson(
      {
        success: true,
        data: result,
      },
      200,
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}