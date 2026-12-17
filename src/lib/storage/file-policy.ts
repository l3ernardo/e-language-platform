
import type {
  ManagedAssetResourceType,
} from "@/lib/content/asset-domain";

const MIB = 1024 * 1024;

export type FileSignature =
  | "PDF"
  | "JPEG"
  | "PNG"
  | "WEBP"
  | "MP3"
  | "WAV"
  | "OGG"
  | "M4A"
  | "ZIP"
  | "TEXT"
  | "HTML";

export type SupportedFileFormat = {
  extension: string;

  resourceType: ManagedAssetResourceType;

  contentType: string;

  maxSizeBytes: number;

  signature: FileSignature;

  requiresContainerInspection: boolean;
};

export const SUPPORTED_FILE_FORMATS:
  readonly SupportedFileFormat[] = [
    {
      extension: "txt",
      resourceType: "DOCUMENT",
      contentType: "text/plain",
      maxSizeBytes: 10 * MIB,
      signature: "TEXT",
      requiresContainerInspection: false,
    },
    {
      extension: "md",
      resourceType: "DOCUMENT",
      contentType: "text/markdown",
      maxSizeBytes: 10 * MIB,
      signature: "TEXT",
      requiresContainerInspection: false,
    },
    {
      extension: "pdf",
      resourceType: "DOCUMENT",
      contentType: "application/pdf",
      maxSizeBytes: 25 * MIB,
      signature: "PDF",
      requiresContainerInspection: false,
    },
    {
      extension: "docx",
      resourceType: "DOCUMENT",
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      maxSizeBytes: 20 * MIB,
      signature: "ZIP",
      requiresContainerInspection: true,
    },
    {
      extension: "jpg",
      resourceType: "IMAGE",
      contentType: "image/jpeg",
      maxSizeBytes: 10 * MIB,
      signature: "JPEG",
      requiresContainerInspection: false,
    },
    {
      extension: "jpeg",
      resourceType: "IMAGE",
      contentType: "image/jpeg",
      maxSizeBytes: 10 * MIB,
      signature: "JPEG",
      requiresContainerInspection: false,
    },
    {
      extension: "png",
      resourceType: "IMAGE",
      contentType: "image/png",
      maxSizeBytes: 10 * MIB,
      signature: "PNG",
      requiresContainerInspection: false,
    },
    {
      extension: "webp",
      resourceType: "IMAGE",
      contentType: "image/webp",
      maxSizeBytes: 10 * MIB,
      signature: "WEBP",
      requiresContainerInspection: false,
    },
    {
      extension: "mp3",
      resourceType: "AUDIO",
      contentType: "audio/mpeg",
      maxSizeBytes: 50 * MIB,
      signature: "MP3",
      requiresContainerInspection: false,
    },
    {
      extension: "wav",
      resourceType: "AUDIO",
      contentType: "audio/wav",
      maxSizeBytes: 50 * MIB,
      signature: "WAV",
      requiresContainerInspection: false,
    },
    {
      extension: "ogg",
      resourceType: "AUDIO",
      contentType: "audio/ogg",
      maxSizeBytes: 50 * MIB,
      signature: "OGG",
      requiresContainerInspection: true,
    },
    {
      extension: "m4a",
      resourceType: "AUDIO",
      contentType: "audio/mp4",
      maxSizeBytes: 50 * MIB,
      signature: "M4A",
      requiresContainerInspection: true,
    },
    {
      extension: "pptx",
      resourceType: "PRESENTATION",
      contentType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      maxSizeBytes: 30 * MIB,
      signature: "ZIP",
      requiresContainerInspection: true,
    },
    {
      extension: "html",
      resourceType: "INTERACTIVE_HTML",
      contentType: "text/html",
      maxSizeBytes: 50 * MIB,
      signature: "HTML",
      requiresContainerInspection: false,
    },
    {
      extension: "htm",
      resourceType: "INTERACTIVE_HTML",
      contentType: "text/html",
      maxSizeBytes: 50 * MIB,
      signature: "HTML",
      requiresContainerInspection: false,
    },
  ];

export const MAX_FILENAME_LENGTH = 200;

export const MAX_UPLOAD_SIZE_BYTES =
  50 * MIB;

const unsafeFilenamePattern =
  /[<>:"/\\|?*]/u;

const unsafeUnicodePattern =
  /[\p{Cc}\p{Cf}]/u;

const reservedWindowsNamePattern =
  /^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])$/iu;

/**
 * Original filenames are display metadata only.
 *
 * They must never be used as storage paths.
 */
export function sanitizeOriginalFilename(
  filename: string,
): string | null {
  const normalized = filename
    .normalize("NFC")
    .trim();

  if (
    normalized.length === 0 ||
    normalized.length > MAX_FILENAME_LENGTH ||
    normalized.startsWith(".") ||
    normalized.endsWith(".") ||
    unsafeFilenamePattern.test(normalized) ||
    unsafeUnicodePattern.test(normalized)
  ) {
    return null;
  }

  const firstSegment = normalized
    .split(".")[0]
    .trim();

  if (
    reservedWindowsNamePattern.test(
      firstSegment,
    )
  ) {
    return null;
  }

  return normalized;
}

export function getFileExtension(
  filename: string,
): string | null {
  const safeFilename =
    sanitizeOriginalFilename(filename);

  if (!safeFilename) {
    return null;
  }

  const lastDot =
    safeFilename.lastIndexOf(".");

  if (
    lastDot <= 0 ||
    lastDot === safeFilename.length - 1
  ) {
    return null;
  }

  const extension = safeFilename
    .slice(lastDot + 1)
    .toLowerCase();

  return /^[a-z0-9]+$/.test(extension)
    ? extension
    : null;
}

export function getSupportedFileFormat(
  filename: string,
): SupportedFileFormat | null {
  const extension =
    getFileExtension(filename);

  if (!extension) {
    return null;
  }

  return (
    SUPPORTED_FILE_FORMATS.find(
      (format) =>
        format.extension === extension,
    ) ?? null
  );
}

export function normalizeDeclaredContentType(
  contentType: string,
): string {
  const normalized = contentType
    .trim()
    .toLowerCase();

  const aliases: Record<string, string> = {
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/vnd.wave": "audio/wav",
    "audio/x-m4a": "audio/mp4",
    "image/jpg": "image/jpeg",
  };

  return aliases[normalized] ?? normalized;
}

export type FileUploadDescriptor = {
  originalFilename: string;

  resourceType: ManagedAssetResourceType;

  contentType: string;

  sizeBytes: number;
};

export const FILE_POLICY_ERROR_CODES = [
  "INVALID_FILENAME",
  "UNSUPPORTED_EXTENSION",
  "RESOURCE_TYPE_MISMATCH",
  "CONTENT_TYPE_MISMATCH",
  "INVALID_SIZE",
  "FILE_TOO_LARGE",
] as const;

export type FilePolicyErrorCode =
  (typeof FILE_POLICY_ERROR_CODES)[number];

export type FilePolicyResult =
  | {
      success: true;

      filename: string;

      format: SupportedFileFormat;
    }
  | {
      success: false;

      code: FilePolicyErrorCode;

      message: string;
    };

/**
 * Validates declared upload metadata.
 *
 * This does not establish binary integrity,
 * safe contents or authorization.
 */
export function validateFileUploadDescriptor(
  input: FileUploadDescriptor,
): FilePolicyResult {
  const filename =
    sanitizeOriginalFilename(
      input.originalFilename,
    );

  if (!filename) {
    return {
      success: false,
      code: "INVALID_FILENAME",
      message: "The filename is invalid.",
    };
  }

  const format =
    getSupportedFileFormat(filename);

  if (!format) {
    return {
      success: false,
      code: "UNSUPPORTED_EXTENSION",
      message:
        "This file format is not supported.",
    };
  }

  if (
    format.resourceType !== input.resourceType
  ) {
    return {
      success: false,
      code: "RESOURCE_TYPE_MISMATCH",
      message:
        "The file does not match the selected resource type.",
    };
  }

  if (
    normalizeDeclaredContentType(
      input.contentType,
    ) !== format.contentType
  ) {
    return {
      success: false,
      code: "CONTENT_TYPE_MISMATCH",
      message:
        "The declared content type does not match the file format.",
    };
  }

  if (
    !Number.isSafeInteger(input.sizeBytes) ||
    input.sizeBytes <= 0
  ) {
    return {
      success: false,
      code: "INVALID_SIZE",
      message: "The file size is invalid.",
    };
  }

  if (
    input.sizeBytes > format.maxSizeBytes
  ) {
    return {
      success: false,
      code: "FILE_TOO_LARGE",
      message:
        "The file exceeds the allowed size.",
    };
  }

  return {
    success: true,
    filename,
    format,
  };
}
