import { getSupportedFileFormat, normalizeDeclaredContentType, validateFileUploadDescriptor } from "@/lib/storage/file-policy";

export const MAX_DEVELOPMENT_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_INTERACTIVE_HTML_UPLOAD_BYTES = 50 * 1024 * 1024;

export function getDevelopmentAssetSizeLimit(resourceType: string): number {
  return resourceType === "INTERACTIVE_HTML"
    ? MAX_INTERACTIVE_HTML_UPLOAD_BYTES
    : MAX_DEVELOPMENT_UPLOAD_BYTES;
}

// Client-side preflight only. The server still validates the original bytes.
export function validateAssetUploadSelection(file: { name: string; size: number; type: string }): { success: true; contentType: string } | { success: false; message: string } {
  const format = getSupportedFileFormat(file.name);
  if (!format || format.requiresContainerInspection) {
    return { success: false, message: "Select a supported file format." };
  }
  const maximum = Math.min(format.maxSizeBytes, getDevelopmentAssetSizeLimit(format.resourceType));
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > maximum) {
    return { success: false, message: `Select a non-empty file up to ${maximum / (1024 * 1024)} MiB.` };
  }
  // Some browsers do not report an HTML MIME type. Only infer HTML when empty.
  const contentType = file.type || (format.resourceType === "INTERACTIVE_HTML" ? "text/html" : "");
  if (!contentType) {
    return { success: false, message: "The browser could not identify the file type." };
  }
  const result = validateFileUploadDescriptor({
    originalFilename: file.name, resourceType: format.resourceType, contentType, sizeBytes: file.size,
  });
  if (!result.success) return { success: false, message: result.message };
  return { success: true, contentType: normalizeDeclaredContentType(contentType) };
}
