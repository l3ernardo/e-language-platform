
import {
  getSupportedFileFormat,
  validateFileUploadDescriptor,
} from "@/lib/storage/file-policy";

import {
  inspectFileHeader,
  hasValidHtmlEncoding,
} from "@/lib/storage/file-inspection";

import {
  ContentServiceError,
} from "./content-service-errors";

import { MAX_DEVELOPMENT_UPLOAD_BYTES, MAX_INTERACTIVE_HTML_UPLOAD_BYTES, getDevelopmentAssetSizeLimit } from "./asset-upload-selection";
export { MAX_DEVELOPMENT_UPLOAD_BYTES, MAX_INTERACTIVE_HTML_UPLOAD_BYTES, getDevelopmentAssetSizeLimit } from "./asset-upload-selection";

export function getDevelopmentUploadLimit(filename: string): number {
  const format = getSupportedFileFormat(filename);
  if (!format) {
    throw new ContentServiceError("INVALID_INPUT", "Unsupported file format.");
  }
  return Math.min(format.maxSizeBytes, getDevelopmentAssetSizeLimit(format.resourceType));
}

export const MAX_INTERACTIVE_HTML_UPLOAD_BYTES =
  50 * 1024 * 1024;

export function getDevelopmentAssetSizeLimit(resourceType: string): number {
  return resourceType === "INTERACTIVE_HTML"
    ? MAX_INTERACTIVE_HTML_UPLOAD_BYTES
    : MAX_DEVELOPMENT_UPLOAD_BYTES;
}

export function getDevelopmentUploadLimit(filename: string): number {
  const format = getSupportedFileFormat(filename);
  if (!format) {
    throw new ContentServiceError("INVALID_INPUT", "Unsupported file format.");
  }
  return Math.min(format.maxSizeBytes, getDevelopmentAssetSizeLimit(format.resourceType));
}

export const MAX_TEACHER_STORAGE_BYTES =
  250 * 1024 * 1024;

export const MAX_TEACHER_ASSETS = 200;

export function isDevelopmentAssetAccessEnabled(
  env: Readonly<
    Record<string, string | undefined>
  > = process.env,
): boolean {
  return (
    env.NODE_ENV === "development" &&
    env.CONTENT_ASSET_DEV_UPLOADS === "true" &&
    env.CONTENT_STORAGE_PROVIDER === "local"
  );
}

export function assertDevelopmentAssetAccess() {
  if (!isDevelopmentAssetAccessEnabled()) {
    throw new ContentServiceError(
      "FORBIDDEN",
      "Managed file access is not enabled.",
    );
  }
}

export function validateDevelopmentUpload(
  filename: string,
  contentType: string,
  bytes: Uint8Array,
) {
  const maximumBytes = getDevelopmentUploadLimit(filename);
  if (
    bytes.byteLength === 0 ||
    bytes.byteLength > maximumBytes
  ) {
    throw new ContentServiceError(
      "LIMIT_EXCEEDED",
      "The file exceeds the allowed upload size or is empty.",
    );
  }

  const format = getSupportedFileFormat(filename);

  if (!format) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "Unsupported file format.",
    );
  }

  const policy = validateFileUploadDescriptor({
    originalFilename: filename,
    resourceType: format.resourceType,
    contentType,
    sizeBytes: bytes.byteLength,
  });

  if (!policy.success) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      policy.message,
    );
  }

  const inspection = inspectFileHeader(
    bytes,
    policy.format,
  );

  if (inspection.status === "REJECTED") {
    throw new ContentServiceError(
      "INVALID_INPUT",
      inspection.message,
    );
  }

  if (
    policy.format.resourceType === "INTERACTIVE_HTML" &&
    !hasValidHtmlEncoding(bytes)
  ) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "HTML files must contain valid UTF-8 without null bytes.",
    );
  }

  if (inspection.requiresContainerInspection) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "This format requires additional security inspection and is not enabled yet.",
    );
  }

  return {
    filename: policy.filename,
    format: policy.format,
  };
}

export async function readBoundedUpload(
  body: ReadableStream<Uint8Array> | null,
  maximumBytes = MAX_DEVELOPMENT_UPLOAD_BYTES,
): Promise<Buffer> {
  if (
    !Number.isSafeInteger(maximumBytes) ||
    maximumBytes <= 0 ||
    maximumBytes > MAX_INTERACTIVE_HTML_UPLOAD_BYTES
  ) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "Invalid upload size limit.",
    );
  }

  if (!body) {
    throw new ContentServiceError(
      "INVALID_INPUT",
      "No file content was provided.",
    );
  }

  const reader = body.getReader();

  const chunks: Buffer[] = [];

  let received = 0;
  let completed = false;

  try {
    while (true) {
      const result = await reader.read();

      if (result.done) {
        completed = true;
        break;
      }

      received += result.value.byteLength;

      if (received > maximumBytes) {
        throw new ContentServiceError(
          "LIMIT_EXCEEDED",
          "The file exceeds the allowed upload size.",
        );
      }

      chunks.push(
        Buffer.from(result.value),
      );
    }

    if (received === 0) {
      throw new ContentServiceError(
        "INVALID_INPUT",
        "The uploaded file is empty.",
      );
    }

    return Buffer.concat(chunks, received);
  } finally {
    if (!completed) {
      await reader.cancel().catch(() => undefined);
    }

    reader.releaseLock();
  }
}

export function createAttachmentDisposition(
  filename: string,
): string {
  const encoded = encodeURIComponent(filename)
    .replace(
      /['()*]/g,
      (character) =>
        `%${character.charCodeAt(0)
          .toString(16)
          .toUpperCase()}`,
    );

  return (
    `attachment; filename="download"; ` +
    `filename*=UTF-8''${encoded}`
  );
}
