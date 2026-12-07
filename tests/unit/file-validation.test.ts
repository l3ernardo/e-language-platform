
import { describe, expect, it } from "vitest";

import {
  MAX_UPLOAD_SIZE_BYTES,
  SUPPORTED_FILE_FORMATS,
  getFileExtension,
  getSupportedFileFormat,
  normalizeDeclaredContentType,
  sanitizeOriginalFilename,
  validateFileUploadDescriptor,
} from "@/lib/storage/file-policy";

import type {
  FileUploadDescriptor,
  FileSignature,
} from "@/lib/storage/file-policy";

import {
  inspectFileHeader,
  matchesFileSignature,
} from "@/lib/storage/file-inspection";

import {
  assetChecksumSchema,
  deleteManagedAssetSchema,
  finalizeManagedAssetSchema,
  managedAssetLookupSchema,
  originalFilenameSchema,
  registerManagedAssetSchema,
} from "@/lib/validations/asset.schema";

const assetId =
  "550e8400-e29b-41d4-a716-446655440001";

const MIB = 1024 * 1024;

const validDescriptor: FileUploadDescriptor = {
  originalFilename: "lesson.pdf",
  resourceType: "DOCUMENT",
  contentType: "application/pdf",
  sizeBytes: 1024,
};

const validRegistration = {
  ...validDescriptor,

  checksum: {
    algorithm: "SHA256",
    value: "a".repeat(64),
  },
};

const ascii = (value: string): Uint8Array =>
  new TextEncoder().encode(value);

function getFormat(extension: string) {
  const format = getSupportedFileFormat(
    `resource.${extension}`,
  );

  if (!format) {
    throw new Error(
      `Missing test format: ${extension}`,
    );
  }

  return format;
}

describe("original filename validation", () => {
  it.each([
    ["lesson.pdf", "lesson.pdf"],
    ["  lesson.pdf  ", "lesson.pdf"],
    ["My lesson.pdf", "My lesson.pdf"],
    ["Introdução.pdf", "Introdução.pdf"],
    ["Lesson 01.PDF", "Lesson 01.PDF"],
    ["Lesson.v2.pdf", "Lesson.v2.pdf"],
    ["Cafe\u0301.pdf", "Café.pdf"],
  ])(
    "normalizes %s",
    (input, expected) => {
      expect(
        sanitizeOriginalFilename(input),
      ).toBe(expected);

      expect(
        originalFilenameSchema.parse(input),
      ).toBe(expected);
    },
  );

  it.each([
    "",
    " ",
    ".",
    "..",
    ".hidden.pdf",
    "lesson.",
    "../lesson.pdf",
    "..\\lesson.pdf",
    "/tmp/lesson.pdf",
    "C:\\lesson.pdf",
    "folder/lesson.pdf",
    "lesson?.pdf",
    "lesson*.pdf",
    "lesson:secret.pdf",
    "lesson|file.pdf",
    "lesson<file>.pdf",
    "lesson\"file.pdf",
    "lesson\u0000.pdf",
    "lesson\n.pdf",
    "lesson\u202e.pdf",
    "CON.pdf",
    "NUL.pdf",
    "COM1.pdf",
    "LPT9.pdf",
    "COM¹.pdf",
    "a".repeat(201),
  ])("rejects unsafe filename %s", (value) => {
    expect(
      sanitizeOriginalFilename(value),
    ).toBeNull();

    expect(
      originalFilenameSchema.safeParse(value)
        .success,
    ).toBe(false);
  });
});

describe("supported file extensions", () => {
  it.each(SUPPORTED_FILE_FORMATS)(
    "recognizes .$extension",
    (format) => {
      expect(
        getSupportedFileFormat(
          `resource.${format.extension}`,
        ),
      ).toEqual(format);
    },
  );

  it("normalizes uppercase extensions", () => {
    expect(
      getFileExtension("lesson.PDF"),
    ).toBe("pdf");
  });

  it("uses the final extension", () => {
    expect(
      getFileExtension("lesson.pdf.exe"),
    ).toBe("exe");
  });

  it.each([
    "lesson",
    "lesson.",
    ".pdf",
    "../lesson.pdf",
    "lesson.p df",
  ])(
    "rejects invalid extension input %s",
    (filename) => {
      expect(
        getFileExtension(filename),
      ).toBeNull();
    },
  );

  it.each([
    "exe",
    "zip",
    "svg",
    "html",
    "js",
    "doc",
    "ppt",
    "docm",
    "pptm",
    "mp4",
  ])(
    "does not support .%s",
    (extension) => {
      expect(
        getSupportedFileFormat(
          `lesson.${extension}`,
        ),
      ).toBeNull();
    },
  );
});

describe("declared MIME normalization", () => {
  it.each([
    [" APPLICATION/PDF ", "application/pdf"],
    ["audio/x-wav", "audio/wav"],
    ["audio/wave", "audio/wav"],
    ["audio/vnd.wave", "audio/wav"],
    ["audio/x-m4a", "audio/mp4"],
    ["image/jpg", "image/jpeg"],
  ])(
    "normalizes %s",
    (input, expected) => {
      expect(
        normalizeDeclaredContentType(input),
      ).toBe(expected);
    },
  );
});

describe("file upload policy", () => {
  it.each(SUPPORTED_FILE_FORMATS)(
    "accepts a valid $extension descriptor",
    (format) => {
      expect(
        validateFileUploadDescriptor({
          originalFilename:
            `resource.${format.extension}`,

          resourceType:
            format.resourceType,

          contentType:
            format.contentType,

          sizeBytes: 1024,
        }).success,
      ).toBe(true);
    },
  );

  it("rejects an unsafe filename", () => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        originalFilename: "../lesson.pdf",
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_FILENAME",
    });
  });

  it("rejects an unsupported extension", () => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        originalFilename: "lesson.exe",
      }),
    ).toMatchObject({
      success: false,
      code: "UNSUPPORTED_EXTENSION",
    });
  });

  it("rejects an incompatible resource type", () => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        resourceType: "IMAGE",
      }),
    ).toMatchObject({
      success: false,
      code: "RESOURCE_TYPE_MISMATCH",
    });
  });

  it("rejects an incompatible MIME type", () => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        contentType: "image/png",
      }),
    ).toMatchObject({
      success: false,
      code: "CONTENT_TYPE_MISMATCH",
    });
  });

  it("rejects an unrecognized generic MIME type", () => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        contentType:
          "application/octet-stream",
      }),
    ).toMatchObject({
      success: false,
      code: "CONTENT_TYPE_MISMATCH",
    });
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
  ])("rejects invalid size %s", (sizeBytes) => {
    expect(
      validateFileUploadDescriptor({
        ...validDescriptor,
        sizeBytes,
      }),
    ).toMatchObject({
      success: false,
      code: "INVALID_SIZE",
    });
  });

  it.each(SUPPORTED_FILE_FORMATS)(
    "accepts the size boundary for $extension",
    (format) => {
      expect(
        validateFileUploadDescriptor({
          originalFilename:
            `resource.${format.extension}`,

          resourceType:
            format.resourceType,

          contentType:
            format.contentType,

          sizeBytes:
            format.maxSizeBytes,
        }).success,
      ).toBe(true);
    },
  );

  it.each(SUPPORTED_FILE_FORMATS)(
    "rejects oversized $extension files",
    (format) => {
      expect(
        validateFileUploadDescriptor({
          originalFilename:
            `resource.${format.extension}`,

          resourceType:
            format.resourceType,

          contentType:
            format.contentType,

          sizeBytes:
            format.maxSizeBytes + 1,
        }),
      ).toMatchObject({
        success: false,
        code: "FILE_TOO_LARGE",
      });
    },
  );

  it("accepts recognized WAV MIME aliases", () => {
    expect(
      validateFileUploadDescriptor({
        originalFilename: "lesson.wav",
        resourceType: "AUDIO",
        contentType: "audio/x-wav",
        sizeBytes: 1024,
      }).success,
    ).toBe(true);
  });
});

describe("binary signature inspection", () => {
  const signatureCases: {
    signature: FileSignature;
    bytes: Uint8Array;
  }[] = [
    {
      signature: "PDF",
      bytes: ascii("%PDF-1.7"),
    },
    {
      signature: "JPEG",
      bytes: new Uint8Array([
        0xff, 0xd8, 0xff, 0xe0,
      ]),
    },
    {
      signature: "PNG",
      bytes: new Uint8Array([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ]),
    },
    {
      signature: "WEBP",
      bytes: ascii("RIFF0000WEBP"),
    },
    {
      signature: "WAV",
      bytes: ascii("RIFF0000WAVE"),
    },
    {
      signature: "MP3",
      bytes: new Uint8Array([
        0xff, 0xfb, 0x90, 0x64,
      ]),
    },
    {
      signature: "MP3",
      bytes: new Uint8Array([
        0x49, 0x44, 0x33,
        0x04, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00,
      ]),
    },
    {
      signature: "OGG",
      bytes: new Uint8Array([
        0x4f, 0x67, 0x67, 0x53, 0x00,
      ]),
    },
    {
      signature: "M4A",
      bytes: new Uint8Array([
        0x00, 0x00, 0x00, 0x18,
        0x66, 0x74, 0x79, 0x70,
        0x4d, 0x34, 0x41, 0x20,
      ]),
    },
    {
      signature: "ZIP",
      bytes: new Uint8Array([
        0x50, 0x4b, 0x03, 0x04,
      ]),
    },
  ];

  it.each(signatureCases)(
    "recognizes a $signature header",
    ({ signature, bytes }) => {
      expect(
        matchesFileSignature(bytes, signature),
      ).toBe(true);
    },
  );

  it.each(signatureCases)(
    "rejects an empty $signature header",
    ({ signature }) => {
      expect(
        matchesFileSignature(
          new Uint8Array(),
          signature,
        ),
      ).toBe(false);
    },
  );

  it.each(signatureCases)(
    "rejects incompatible bytes for $signature",
    ({ signature }) => {
      expect(
        matchesFileSignature(
          ascii("not a valid file"),
          signature,
        ),
      ).toBe(false);
    },
  );

  it("rejects a disguised executable", () => {
    const header = new Uint8Array([
      0x4d, 0x5a, 0x90, 0x00,
    ]);

    expect(
      inspectFileHeader(
        header,
        getFormat("pdf"),
      ),
    ).toMatchObject({
      status: "REJECTED",
      code: "SIGNATURE_MISMATCH",
    });
  });

  it("rejects WAV bytes as WebP", () => {
    expect(
      matchesFileSignature(
        ascii("RIFF0000WAVE"),
        "WEBP",
      ),
    ).toBe(false);
  });

  it("rejects WebP bytes as WAV", () => {
    expect(
      matchesFileSignature(
        ascii("RIFF0000WEBP"),
        "WAV",
      ),
    ).toBe(false);
  });

  it("rejects an invalid MP3 frame", () => {
    expect(
      matchesFileSignature(
        new Uint8Array([
          0xff, 0xff, 0xff, 0xff,
        ]),
        "MP3",
      ),
    ).toBe(false);
  });

  it("rejects an incomplete ID3 header", () => {
    expect(
      matchesFileSignature(
        ascii("ID3"),
        "MP3",
      ),
    ).toBe(false);
  });

  it("rejects unsupported OGG versions", () => {
    expect(
      matchesFileSignature(
        new Uint8Array([
          0x4f, 0x67, 0x67, 0x53, 0x01,
        ]),
        "OGG",
      ),
    ).toBe(false);
  });
});

describe("file inspection results", () => {
  it("accepts a matching PDF signature", () => {
    expect(
      inspectFileHeader(
        ascii("%PDF-1.7"),
        getFormat("pdf"),
      ),
    ).toEqual({
      status: "SIGNATURE_MATCH",
      requiresContainerInspection: false,
    });
  });

  it.each(["docx", "pptx"])(
    "requires deeper inspection for %s",
    (extension) => {
      expect(
        inspectFileHeader(
          new Uint8Array([
            0x50, 0x4b, 0x03, 0x04,
          ]),
          getFormat(extension),
        ),
      ).toEqual({
        status: "SIGNATURE_MATCH",
        requiresContainerInspection: true,
      });
    },
  );

  it("requires deeper inspection of OGG", () => {
    expect(
      inspectFileHeader(
        new Uint8Array([
          0x4f, 0x67, 0x67, 0x53, 0x00,
        ]),
        getFormat("ogg"),
      ),
    ).toEqual({
      status: "SIGNATURE_MATCH",
      requiresContainerInspection: true,
    });
  });

  it("requires deeper inspection of M4A", () => {
    expect(
      inspectFileHeader(
        ascii("0000ftypM4A "),
        getFormat("m4a"),
      ),
    ).toEqual({
      status: "SIGNATURE_MATCH",
      requiresContainerInspection: true,
    });
  });

  it("rejects an empty header", () => {
    expect(
      inspectFileHeader(
        new Uint8Array(),
        getFormat("pdf"),
      ),
    ).toMatchObject({
      status: "REJECTED",
      code: "EMPTY_HEADER",
    });
  });
});

describe("asset registration validation", () => {
  it("accepts valid registration metadata", () => {
    expect(
      registerManagedAssetSchema.safeParse(
        validRegistration,
      ).success,
    ).toBe(true);
  });

  it("rejects an oversized document", () => {
    expect(
      registerManagedAssetSchema.safeParse({
        ...validRegistration,
        sizeBytes: 25 * MIB + 1,
      }).success,
    ).toBe(false);
  });

  it("rejects an excessive global upload size", () => {
    expect(
      registerManagedAssetSchema.safeParse({
        ...validRegistration,
        sizeBytes:
          MAX_UPLOAD_SIZE_BYTES + 1,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported resource types", () => {
    expect(
      registerManagedAssetSchema.safeParse({
        ...validRegistration,
        resourceType: "EXTERNAL_VIDEO",
      }).success,
    ).toBe(false);
  });

  it("rejects incompatible MIME types", () => {
    expect(
      registerManagedAssetSchema.safeParse({
        ...validRegistration,
        contentType: "image/jpeg",
      }).success,
    ).toBe(false);
  });

  it.each([
    ["ownerId", "another-teacher"],
    ["authorId", "another-user"],
    ["storageProvider", "local"],
    ["storageKey", "../private"],
    ["status", "READY"],
    ["url", "https://example.com/file"],
  ])(
    "rejects client-controlled %s",
    (field, value) => {
      expect(
        registerManagedAssetSchema.safeParse({
          ...validRegistration,
          [field]: value,
        }).success,
      ).toBe(false);
    },
  );
});

describe("asset checksum validation", () => {
  it("accepts a normalized SHA-256 checksum", () => {
    expect(
      assetChecksumSchema.safeParse({
        algorithm: "SHA256",
        value: "a".repeat(64),
      }).success,
    ).toBe(true);
  });

  it.each([
    "",
    "a".repeat(63),
    "a".repeat(65),
    "g".repeat(64),
    "A".repeat(64),
  ])("rejects an invalid checksum", (value) => {
    expect(
      assetChecksumSchema.safeParse({
        algorithm: "SHA256",
        value,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported algorithms", () => {
    expect(
      assetChecksumSchema.safeParse({
        algorithm: "MD5",
        value: "a".repeat(32),
      }).success,
    ).toBe(false);
  });
});

describe("asset lifecycle requests", () => {
  const mutationSchemas = [
    {
      name: "finalization",
      schema: finalizeManagedAssetSchema,
    },
    {
      name: "deletion",
      schema: deleteManagedAssetSchema,
    },
  ];

  it.each(mutationSchemas)(
    "accepts a valid $name request",
    ({ schema }) => {
      expect(
        schema.safeParse({
          assetId,
          revision: 0,
        }).success,
      ).toBe(true);
    },
  );

  it.each(mutationSchemas)(
    "rejects an invalid $name identifier",
    ({ schema }) => {
      expect(
        schema.safeParse({
          assetId: "invalid",
          revision: 0,
        }).success,
      ).toBe(false);
    },
  );

  it.each(mutationSchemas)(
    "requires a revision for $name",
    ({ schema }) => {
      expect(
        schema.safeParse({
          assetId,
        }).success,
      ).toBe(false);
    },
  );

  it.each(mutationSchemas)(
    "rejects a negative revision for $name",
    ({ schema }) => {
      expect(
        schema.safeParse({
          assetId,
          revision: -1,
        }).success,
      ).toBe(false);
    },
  );

  it.each(mutationSchemas)(
    "rejects a supplied storage key for $name",
    ({ schema }) => {
      expect(
        schema.safeParse({
          assetId,
          revision: 0,
          storageKey: "private/file",
        }).success,
      ).toBe(false);
    },
  );

  it("accepts a valid asset lookup", () => {
    expect(
      managedAssetLookupSchema.safeParse({
        assetId,
      }).success,
    ).toBe(true);
  });

  it("rejects an invalid asset lookup", () => {
    expect(
      managedAssetLookupSchema.safeParse({
        assetId: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled lookup scope", () => {
    expect(
      managedAssetLookupSchema.safeParse({
        assetId,
        teacherId: "another-teacher",
      }).success,
    ).toBe(false);
  });
});
