
import {
  retrieveManagedAsset,
  deleteManagedAsset,
} from "@/lib/content/managed-asset-service";

import {
  createAttachmentDisposition,
} from "@/lib/content/asset-upload-policy";

import {
  assetJson,
  assetErrorResponse,
  authorizeAssetRequest,
  assertSameOrigin,
} from "@/lib/content/asset-http";

import {
  ContentServiceError,
} from "@/lib/content/content-service-errors";

type AssetRouteContext = {
  params: Promise<{
    assetId: string;
  }>;
};

export async function GET(
  _request: Request,
  context: AssetRouteContext,
): Promise<Response> {
  try {
    await authorizeAssetRequest();

    const { assetId } =
      await context.params;

    const asset =
      await retrieveManagedAsset(assetId);

    return new Response(
      Uint8Array.from(asset.bytes),
      {
        status: 200,

        headers: {
          "Content-Type":
            "application/octet-stream",

          "Content-Length":
            String(asset.bytes.byteLength),

          "Content-Disposition":
            createAttachmentDisposition(
              asset.filename,
            ),

          "Cache-Control":
            "private, no-store",

          "X-Content-Type-Options":
            "nosniff",

          "Content-Security-Policy":
            "default-src 'none'; sandbox",

          "Cross-Origin-Resource-Policy":
            "same-origin",

          "X-Frame-Options":
            "DENY",
        },
      },
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  context: AssetRouteContext,
): Promise<Response> {
  try {
    await authorizeAssetRequest();

    assertSameOrigin(request);

    const { assetId } =
      await context.params;

    const rawRevision =
      new URL(request.url)
        .searchParams.get("revision");

    if (
      rawRevision === null ||
      !/^[0-9]+$/.test(rawRevision)
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "A valid asset revision is required.",
      );
    }

    const result =
      await deleteManagedAsset({
        assetId,
        revision: Number(rawRevision),
      });

    return assetJson({
      success: true,
      data: result,
    });
  } catch (error) {
    return assetErrorResponse(error);
  }
}
