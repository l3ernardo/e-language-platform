import { retrieveMyAssignedHtml } from "@/lib/assignments/retrieve-my-assigned-html";
import { createAttachmentDisposition } from "@/lib/content/asset-upload-policy";
import { assetErrorResponse } from "@/lib/content/asset-http";
import { ContentServiceError } from "@/lib/content/content-service-errors";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";

export async function GET(_request: Request, context: { params: Promise<{ assignmentId: string; resourceId: string }> }): Promise<Response> {
  try {
    const asset = await retrieveMyAssignedHtml(await context.params);
    return new Response(Uint8Array.from(asset.bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(asset.bytes.byteLength),
        "Content-Disposition": createAttachmentDisposition(asset.filename),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Frame-Options": "DENY",
      },
    });
  } catch (error) {
    if (error instanceof AssignmentServiceError) {
      return assetErrorResponse(new ContentServiceError(error.code === "FORBIDDEN" ? "FORBIDDEN" : error.code === "INTERNAL_ERROR" ? "INTERNAL_ERROR" : "NOT_FOUND", "Assigned HTML is unavailable."));
    }
    return assetErrorResponse(error);
  }
}
