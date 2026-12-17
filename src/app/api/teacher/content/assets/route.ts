
import {
  uploadManagedAsset,
} from "@/lib/content/managed-asset-service";

import {
  readBoundedUpload,
  getDevelopmentUploadLimit,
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

export async function POST(
  request: Request,
): Promise<Response> {
  try {
    await authorizeAssetRequest();

    assertSameOrigin(request);

    const encodedFilename =
      request.headers.get("x-asset-filename");

    const contentType =
      request.headers.get("content-type");

    if (
      !encodedFilename ||
      encodedFilename.length > 2400 ||
      !contentType ||
      contentType.length > 200
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "File metadata is required.",
      );
    }

    let filename: string;

    try {
      filename =
        decodeURIComponent(encodedFilename);
    } catch {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "Invalid filename encoding.",
      );
    }

    const maximumBytes = getDevelopmentUploadLimit(filename);

    const contentLength =
      request.headers.get("content-length");

    let declaredSize: number | null = null;

    if (contentLength !== null) {
      if (!/^[0-9]+$/.test(contentLength)) {
        throw new ContentServiceError(
          "INVALID_INPUT",
          "Invalid content length.",
        );
      }

      declaredSize = Number(contentLength);

      if (
        !Number.isSafeInteger(declaredSize) ||
        declaredSize <= 0 ||
        declaredSize > maximumBytes
      ) {
        throw new ContentServiceError(
          "LIMIT_EXCEEDED",
          "The file exceeds the allowed upload size.",
        );
      }
    }

    const bytes = await readBoundedUpload(
      request.body,
      maximumBytes,
    );

    if (
      declaredSize !== null &&
      declaredSize !== bytes.byteLength
    ) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "The received file size is inconsistent.",
      );
    }

    const asset = await uploadManagedAsset(
      filename,
      contentType,
      bytes,
    );

    return assetJson(
      {
        success: true,
        data: asset,
      },
      201,
    );
  } catch (error) {
    return assetErrorResponse(error);
  }
}
