
import type {
  FileSignature,
  SupportedFileFormat,
} from "./file-policy";

export const FILE_INSPECTION_HEADER_BYTES = 64;

function matchesBytes(
  bytes: Uint8Array,
  expected: readonly number[],
  offset = 0,
): boolean {
  if (
    offset < 0 ||
    bytes.length < offset + expected.length
  ) {
    return false;
  }

  return expected.every(
    (value, index) =>
      bytes[offset + index] === value,
  );
}

function matchesAscii(
  bytes: Uint8Array,
  expected: string,
  offset = 0,
): boolean {
  return matchesBytes(
    bytes,
    Array.from(
      expected,
      (character) =>
        character.charCodeAt(0),
    ),
    offset,
  );
}

function matchesMp3Header(
  bytes: Uint8Array,
): boolean {
  if (
    bytes.length >= 10 &&
    matchesAscii(bytes, "ID3")
  ) {
    const majorVersion = bytes[3];

    return (
      majorVersion >= 2 &&
      majorVersion <= 4 &&
      bytes[4] !== 0xff &&
      bytes
        .slice(6, 10)
        .every((byte) => byte < 0x80)
    );
  }

  if (bytes.length < 4) {
    return false;
  }

  const frameSync =
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0;

  const version =
    (bytes[1] >> 3) & 0x03;

  const layer =
    (bytes[1] >> 1) & 0x03;

  const bitrateIndex =
    (bytes[2] >> 4) & 0x0f;

  const sampleRateIndex =
    (bytes[2] >> 2) & 0x03;

  return (
    frameSync &&
    version !== 1 &&
    layer === 1 &&
    bitrateIndex > 0 &&
    bitrateIndex < 15 &&
    sampleRateIndex !== 3
  );
}

/**
 * Preliminary signature inspection.
 *
 * A matching signature identifies a candidate
 * format. It does not prove that the complete
 * file is valid, harmless or correctly encoded.
 */
export function matchesFileSignature(
  bytes: Uint8Array,
  signature: FileSignature,
): boolean {
  switch (signature) {
    case "PDF":
      return matchesAscii(bytes, "%PDF-");

    case "JPEG":
      return matchesBytes(
        bytes,
        [0xff, 0xd8, 0xff],
      );

    case "PNG":
      return matchesBytes(
        bytes,
        [
          0x89,
          0x50,
          0x4e,
          0x47,
          0x0d,
          0x0a,
          0x1a,
          0x0a,
        ],
      );

    case "WEBP":
      return (
        matchesAscii(bytes, "RIFF") &&
        matchesAscii(bytes, "WEBP", 8)
      );

    case "MP3":
      return matchesMp3Header(bytes);

    case "WAV":
      return (
        matchesAscii(bytes, "RIFF") &&
        matchesAscii(bytes, "WAVE", 8)
      );

    case "OGG":
      return (
        matchesAscii(bytes, "OggS") &&
        bytes.length >= 5 &&
        bytes[4] === 0
      );

    case "M4A":
      return (
        bytes.length >= 12 &&
        matchesAscii(bytes, "ftyp", 4) &&
        [
          "M4A ",
          "isom",
          "mp42",
          "mp41",
        ].some((brand) =>
          matchesAscii(bytes, brand, 8),
        )
      );

    case "ZIP":
      return matchesBytes(
        bytes,
        [0x50, 0x4b, 0x03, 0x04],
      );
    case "HTML": {
      if (bytes.includes(0)) {
        return false;
      }

      const header = new TextDecoder("utf-8")
        .decode(bytes)
        .trimStart();

      return /^(?:<!doctype\s+html\s*>|<html(?:\s|>))/i
        .test(header);
    }

    case "TEXT": {
      if (bytes.includes(0)) return false;
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        return true;
      } catch {
        return false;
      }
    }
  }
}

/**
 * Validate the complete bounded HTML payload without retaining a decoded copy.
 * This checks encoding only, not the safety of executable HTML.
 */
export function hasValidHtmlEncoding(bytes: Uint8Array): boolean {
  if (bytes.length === 0 || bytes.includes(0)) {
    return false;
  }

  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunkSize = 64 * 1024;

  try {
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      decoder.decode(bytes.subarray(offset, offset + chunkSize), {
        stream: true,
      });
    }

    decoder.decode();
    return true;
  } catch {
    return false;
  }
}

export type FileInspectionResult =
  | {
      status: "SIGNATURE_MATCH";

      requiresContainerInspection: boolean;
    }
  | {
      status: "REJECTED";

      code:
        | "EMPTY_HEADER"
        | "SIGNATURE_MISMATCH";

      message: string;
    };

/**
 * Inspects a bounded file header.
 *
 * Never load an entire large file into memory
 * solely for this operation.
 */
export function inspectFileHeader(
  header: Uint8Array,
  format: SupportedFileFormat,
): FileInspectionResult {
  if (header.length === 0) {
    return {
      status: "REJECTED",
      code: "EMPTY_HEADER",
      message:
        "The file has no readable contents.",
    };
  }

  const boundedHeader = header.subarray(
    0,
    FILE_INSPECTION_HEADER_BYTES,
  );

  if (
    !matchesFileSignature(
      boundedHeader,
      format.signature,
    )
  ) {
    return {
      status: "REJECTED",
      code: "SIGNATURE_MISMATCH",
      message:
        "The file contents do not match the expected format.",
    };
  }

  return {
    status: "SIGNATURE_MATCH",
    requiresContainerInspection:
      format.requiresContainerInspection,
  };
}
