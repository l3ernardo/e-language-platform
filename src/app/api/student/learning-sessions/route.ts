import { mutateLearningSession } from "@/lib/assignments/mutate-learning-session";
import { assertSameOrigin, assetJson } from "@/lib/content/asset-http";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import { ContentServiceError } from "@/lib/content/content-service-errors";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    // Small JSON messages only.
    const reader = request.body?.getReader();
    if (!reader) return assetJson({ success: false }, 400);
    let size = 0;
    const chunks: Uint8Array[] = [];
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4096) { await reader.cancel(); return assetJson({ success: false }, 413); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    let input: unknown;
    try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return assetJson({ success: false }, 400); }
    const data = await mutateLearningSession(input);
    return assetJson({ success: true, data });
  } catch (error) {
    if (error instanceof AssignmentServiceError || error instanceof ContentServiceError) {
      return assetJson({ success: false }, error.code === "FORBIDDEN" ? 403 : error.code === "INVALID_INPUT" ? 400 : error.code === "INVALID_STATUS" ? 409 : 404);
    }
    return assetJson({ success: false }, 500);
  }
}
