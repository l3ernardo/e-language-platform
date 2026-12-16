
import {
  getTeacherClassAssessmentContext,
  publishTeacherClassAssessment,
  saveTeacherClassAssessment,
} from "@/lib/booking/teacher-class-assessment-service";

import {
  assetJson,
  assetErrorResponse,
  authorizeAssetRequest,
  assertSameOrigin,
} from "@/lib/content/asset-http";

import {
  ContentServiceError,
} from "@/lib/content/content-service-errors";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidTextField(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === "string" && value.length <= 10000)
  );
}

export async function GET(
  request: Request,
): Promise<Response> {
  try {
    await authorizeAssetRequest();
    assertSameOrigin(request);

    const lessonBookingId = new URL(request.url)
      .searchParams.get("lessonBookingId");

    if (
      !lessonBookingId ||
      !lessonBookingId.trim() ||
      lessonBookingId.length > 128
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid lesson booking ID is required.",
      );
    }

    const context = await getTeacherClassAssessmentContext(
      lessonBookingId,
    );

    return assetJson(
      {
        success: true,
        data: context,
      },
      200,
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}

export async function PUT(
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

    if (!isRecord(body)) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid assessment payload is required.",
      );
    }

    const textFields = [
      "observations",
      "strengths",
      "areasForImprovement",
      "pronunciationNotes",
      "nextSteps",
    ] as const;

    if (
      typeof body.lessonBookingId !== "string" ||
      !body.lessonBookingId.trim() ||
      body.lessonBookingId.length > 128
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid lesson booking ID is required.",
      );
    }

    if (
      body.sourceTranscriptId !== undefined &&
      body.sourceTranscriptId !== null &&
      (
        typeof body.sourceTranscriptId !== "string" ||
        !body.sourceTranscriptId.trim() ||
        body.sourceTranscriptId.length > 128
      )
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid source transcript ID is required.",
      );
    }

    for (const field of textFields) {
      if (
        !(field in body) ||
        !isValidTextField(body[field])
      ) {
        throw new ContentServiceError(
          "INVALID_INPUT",
          `The ${field} field must be a string or null, with a maximum of 10000 characters.`,
        );
      }
    }

    const assessment = await saveTeacherClassAssessment({
      lessonBookingId: body.lessonBookingId,
      sourceTranscriptId: body.sourceTranscriptId as
        string | null | undefined,
      observations: body.observations as string | null,
      strengths: body.strengths as string | null,
      areasForImprovement: body.areasForImprovement as string | null,
      pronunciationNotes: body.pronunciationNotes as string | null,
      nextSteps: body.nextSteps as string | null,
    });

    return assetJson(
      {
        success: true,
        data: assessment,
      },
      200,
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}


export async function POST(request: Request): Promise<Response> {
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
      !isRecord(body) ||
      typeof body.lessonBookingId !== "string" ||
      !body.lessonBookingId.trim() ||
      body.lessonBookingId.length > 128
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid lesson booking ID is required.",
      );
    }

    const assessment = await publishTeacherClassAssessment(body.lessonBookingId);
    return assetJson({ success: true, data: assessment }, 200);
  } catch (error) {
    return assetErrorResponse(error);
  }
}
