
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";
import { retrieveManagedAsset } from "@/lib/content/managed-asset-service";

import { OllamaProvider } from "@/lib/ai/providers/ollama/ollama-provider";
import {
  analyzeTranscript,
  type AnalyzeTranscriptResult,
} from "@/lib/ai/transcript-analysis/analyze-transcript";

export interface AnalyzeLessonTranscriptInput {
  lessonBookingId: string;
  transcriptId: string;
}

export async function analyzeLessonTranscript(
  input: AnalyzeLessonTranscriptInput,
): Promise<AnalyzeTranscriptResult> {
  const teacher = await requireTeacher();

  const transcript = await prisma.lessonTranscript.findFirst({
    where: {
      id: input.transcriptId,
      lessonBookingId: input.lessonBookingId,
      lessonBooking: {
        status: "CONFIRMED",
        lesson: {
          teacherId: teacher.id,
          kind: "INDIVIDUAL",
          endsAt: { lt: new Date() },
        },
      },
      asset: {
        ownerType: "TEACHER",
        ownerId: teacher.id,
        resourceType: "DOCUMENT",
        status: "READY",
      },
    },
    select: {
      id: true,
      assetId: true,
      asset: {
        select: {
          originalFilename: true,
          contentType: true,
        },
      },
    },
  });

  if (!transcript) {
    throw new Error(
      "Transcript not found or not eligible for analysis.",
    );
  }

  const filename = transcript.asset.originalFilename;
  const extension = filename.split(".").pop()?.toLowerCase();

  if (extension !== "txt" && extension !== "md") {
    throw new Error(
      "Unsupported transcript format. Please upload a TXT or Markdown file.",
    );
  }

  if (
    transcript.asset.contentType !== "text/plain" &&
    transcript.asset.contentType !== "text/markdown" &&
    transcript.asset.contentType !== "application/octet-stream"
  ) {
    throw new Error(
      "The uploaded file is not recognized as a supported text transcript.",
    );
  }

  const asset = await retrieveManagedAsset(transcript.assetId);

  let transcriptText: string;

  try {
    transcriptText = new TextDecoder("utf-8", {
      fatal: true,
    }).decode(asset.bytes);
  } catch {
    throw new Error(
      "The transcript could not be decoded as UTF-8 text.",
    );
  }

  const provider = new OllamaProvider();

  return analyzeTranscript(
    {
      transcriptId: transcript.id,
      transcriptText,
    },
    provider,
  );
}
