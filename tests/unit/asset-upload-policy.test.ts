
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  isDevelopmentAssetAccessEnabled,
  validateDevelopmentUpload,
  readBoundedUpload,
  createAttachmentDisposition,
  MAX_DEVELOPMENT_UPLOAD_BYTES,
  MAX_INTERACTIVE_HTML_UPLOAD_BYTES,
  getDevelopmentUploadLimit,
  getDevelopmentAssetSizeLimit,
} from "@/lib/content/asset-upload-policy";

const pdf = Buffer.from(
  "%PDF-1.7\nDevelopment test fixture",
);

const png = Buffer.from([
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
]);

const enabledEnvironment = {
  NODE_ENV: "development",
  CONTENT_ASSET_DEV_UPLOADS: "true",
  CONTENT_STORAGE_PROVIDER: "local",
};

function createStream(
  chunks: Uint8Array[],
): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }

      controller.close();
    },
  });
}

describe("development asset access", () => {
  it("requires explicit development opt-in", () => {
    expect(
      isDevelopmentAssetAccessEnabled(
        enabledEnvironment,
      ),
    ).toBe(true);
  });

  it("denies access by default", () => {
    expect(
      isDevelopmentAssetAccessEnabled({}),
    ).toBe(false);
  });

  it("denies production access", () => {
    expect(
      isDevelopmentAssetAccessEnabled({
        ...enabledEnvironment,
        NODE_ENV: "production",
      }),
    ).toBe(false);
  });

  it("denies access in test environments", () => {
    expect(
      isDevelopmentAssetAccessEnabled({
        ...enabledEnvironment,
        NODE_ENV: "test",
      }),
    ).toBe(false);
  });

  it("denies access when disabled", () => {
    expect(
      isDevelopmentAssetAccessEnabled({
        ...enabledEnvironment,
        CONTENT_ASSET_DEV_UPLOADS: "false",
      }),
    ).toBe(false);
  });

  it("denies S3 access during development", () => {
    expect(
      isDevelopmentAssetAccessEnabled({
        ...enabledEnvironment,
        CONTENT_STORAGE_PROVIDER: "s3",
      }),
    ).toBe(false);
  });

  it("denies missing provider configuration", () => {
    expect(
      isDevelopmentAssetAccessEnabled({
        ...enabledEnvironment,
        CONTENT_STORAGE_PROVIDER: undefined,
      }),
    ).toBe(false);
  });
});

describe("development HTML limits", () => {
  it.each(["lesson.html", "lesson.HTM"])(
    "allows 50 MiB for %s", (filename) => {
      expect(getDevelopmentUploadLimit(filename)).toBe(MAX_INTERACTIVE_HTML_UPLOAD_BYTES);
    },
  );

  it.each(["lesson.pdf", "lesson.mp3", "lesson.png"])(
    "preserves the 10 MiB cap for %s", (filename) => {
      expect(getDevelopmentUploadLimit(filename)).toBe(MAX_DEVELOPMENT_UPLOAD_BYTES);
    },
  );

  it("rejects unsupported filenames before reading a body", () => {
    expect(() => getDevelopmentUploadLimit("lesson.exe")).toThrow();
    expect(() => getDevelopmentUploadLimit("../lesson.html")).toThrow();
  });

  it("uses the same type-specific cap for retrieval", () => {
    expect(getDevelopmentAssetSizeLimit("INTERACTIVE_HTML")).toBe(MAX_INTERACTIVE_HTML_UPLOAD_BYTES);
    expect(getDevelopmentAssetSizeLimit("DOCUMENT")).toBe(MAX_DEVELOPMENT_UPLOAD_BYTES);
  });

  it("accepts HTML larger than the original limit", () => {
    const bytes = Buffer.alloc(MAX_DEVELOPMENT_UPLOAD_BYTES + 1, 32);
    bytes.write("<!DOCTYPE html><html>");
    expect(validateDevelopmentUpload("lesson.html", "text/html", bytes).format.resourceType).toBe("INTERACTIVE_HTML");
  });

  it("rejects HTML beyond its size limit", () => {
    expect(() => validateDevelopmentUpload("lesson.html", "text/html", new Uint8Array(MAX_INTERACTIVE_HTML_UPLOAD_BYTES + 1))).toThrow();
  });

  it("rejects a mismatched MIME type or header", () => {
    expect(() => validateDevelopmentUpload("lesson.html", "application/pdf", pdf)).toThrow();
    expect(() => validateDevelopmentUpload("lesson.html", "text/html", pdf)).toThrow();
  });
});

describe("development HTML encoding validation", () => {
  const prefix = Buffer.from("<!DOCTYPE html><html>" + " ".repeat(128));

  it.each(["lesson.html", "lesson.htm"])(
    "preserves valid executable UTF-8 content for %s",
    (filename) => {
      const bytes = Buffer.from(
        '<!DOCTYPE html><html><meta charset="utf-8"><script>const greeting = "Olá 🌍";</script></html>',
      );
      const original = Buffer.from(bytes);
      expect(validateDevelopmentUpload(filename, "text/html", bytes).format.resourceType)
        .toBe("INTERACTIVE_HTML");
      expect(bytes.equals(original)).toBe(true);
    },
  );

  it("accepts UTF-8 BOM and leading whitespace", () => {
    const bytes = Buffer.from("\uFEFF \n<!DOCTYPE html><html></html>");
    expect(validateDevelopmentUpload("lesson.html", "text/html", bytes).format.resourceType)
      .toBe("INTERACTIVE_HTML");
  });

  it("accepts a multibyte character crossing a decoder chunk boundary", () => {
    const start = "<!DOCTYPE html><html>";
    const bytes = Buffer.from(start + " ".repeat(65535 - start.length) + "🌍</html>");
    expect(validateDevelopmentUpload("lesson.html", "text/html", bytes).format.resourceType)
      .toBe("INTERACTIVE_HTML");
  });

  it.each([
    ["invalid UTF-8", [0xff]],
    ["null byte", [0]],
    ["truncated UTF-8", [0xe2, 0x82]],
    ["overlong UTF-8", [0xc0, 0xaf]],
  ] as const)("rejects %s beyond the header", (_label, suffix) => {
    const bytes = Buffer.concat([prefix, Buffer.from(suffix)]);
    expect(() => validateDevelopmentUpload("lesson.html", "text/html", bytes))
      .toThrow("HTML files must contain valid UTF-8 without null bytes.");
  });

  it("rejects UTF-16 HTML", () => {
    expect(() => validateDevelopmentUpload(
      "lesson.html", "text/html", Buffer.from("<!DOCTYPE html><html>", "utf16le"),
    )).toThrow();
  });

  it("rejects HTML fragments without a supported document header", () => {
    expect(() => validateDevelopmentUpload(
      "lesson.html", "text/html", Buffer.from("<div>Lesson</div>"),
    )).toThrow();
  });
});

describe("development file validation", () => {
  it("accepts a matching PDF signature", () => {
    const result = validateDevelopmentUpload(
      "worksheet.pdf",
      "application/pdf",
      pdf,
    );

    expect(result.filename)
      .toBe("worksheet.pdf");

    expect(result.format.resourceType)
      .toBe("DOCUMENT");
  });

  it("accepts plain text transcript files", () => {
    const result = validateDevelopmentUpload(
      "lesson.txt",
      "text/plain",
      Buffer.from("Teacher: Hello\\nStudent: Hi\\n", "utf8"),
    );

    expect(result.filename).toBe("lesson.txt");
    expect(result.format.resourceType).toBe("DOCUMENT");
  });

  it("accepts Markdown transcript files", () => {
    const result = validateDevelopmentUpload(
      "lesson.md",
      "text/markdown",
      Buffer.from("# Lesson transcript\\n\\nTeacher: Hello", "utf8"),
    );

    expect(result.filename).toBe("lesson.md");
  });

  it("rejects binary content disguised as a text transcript", () => {
    expect(() =>
      validateDevelopmentUpload(
        "lesson.txt",
        "text/plain",
        Buffer.from([0x00, 0x01, 0x02, 0x03]),
      ),
    ).toThrow();
  });

  it("accepts a matching PNG signature", () => {
    const result = validateDevelopmentUpload(
      "example.png",
      "image/png",
      png,
    );

    expect(result.format.resourceType)
      .toBe("IMAGE");
  });

  it("rejects mismatched signatures", () => {
    expect(() =>
      validateDevelopmentUpload(
        "worksheet.pdf",
        "application/pdf",
        png,
      ),
    ).toThrow();
  });

  it("rejects mismatched content types", () => {
    expect(() =>
      validateDevelopmentUpload(
        "worksheet.pdf",
        "image/png",
        pdf,
      ),
    ).toThrow();
  });

  it("rejects unsupported executable files", () => {
    expect(() =>
      validateDevelopmentUpload(
        "program.exe",
        "application/octet-stream",
        pdf,
      ),
    ).toThrow();
  });

  it("rejects unsafe filenames", () => {
    expect(() =>
      validateDevelopmentUpload(
        "../worksheet.pdf",
        "application/pdf",
        pdf,
      ),
    ).toThrow();
  });

  it("rejects empty files", () => {
    expect(() =>
      validateDevelopmentUpload(
        "worksheet.pdf",
        "application/pdf",
        new Uint8Array(),
      ),
    ).toThrow();
  });

  it("rejects files above the development size limit", () => {
    expect(() =>
      validateDevelopmentUpload(
        "worksheet.pdf",
        "application/pdf",
        new Uint8Array(
          MAX_DEVELOPMENT_UPLOAD_BYTES + 1,
        ),
      ),
    ).toThrow();
  });

  it("rejects DOCX pending container inspection", () => {
    expect(() =>
      validateDevelopmentUpload(
        "worksheet.docx",

        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

        Buffer.from([
          0x50, 0x4b, 0x03, 0x04,
        ]),
      ),
    ).toThrow(
      "additional security inspection",
    );
  });

  it("rejects PPTX pending container inspection", () => {
    expect(() =>
      validateDevelopmentUpload(
        "slides.pptx",

        "application/vnd.openxmlformats-officedocument.presentationml.presentation",

        Buffer.from([
          0x50, 0x4b, 0x03, 0x04,
        ]),
      ),
    ).toThrow(
      "additional security inspection",
    );
  });

  it("rejects OGG pending container inspection", () => {
    expect(() =>
      validateDevelopmentUpload(
        "audio.ogg",
        "audio/ogg",
        Buffer.from([
          0x4f, 0x67, 0x67, 0x53, 0x00,
        ]),
      ),
    ).toThrow(
      "additional security inspection",
    );
  });

  it("rejects M4A pending container inspection", () => {
    expect(() =>
      validateDevelopmentUpload(
        "audio.m4a",
        "audio/mp4",
        Buffer.from([
          0x00, 0x00, 0x00, 0x18,
          0x66, 0x74, 0x79, 0x70,
          0x4d, 0x34, 0x41, 0x20,
        ]),
      ),
    ).toThrow(
      "additional security inspection",
    );
  });
});

describe("bounded binary upload reading", () => {
  it("collects streamed chunks", async () => {
    const result = await readBoundedUpload(
      createStream([
        Buffer.from("hello "),
        Buffer.from("world"),
      ]),
      20,
    );

    expect(result.toString())
      .toBe("hello world");
  });

  it("accepts an exact size limit", async () => {
    const result = await readBoundedUpload(
      createStream([
        Buffer.from("12345"),
      ]),
      5,
    );

    expect(result.byteLength).toBe(5);
  });

  it("rejects oversized bodies", async () => {
    await expect(
      readBoundedUpload(
        createStream([
          Buffer.from("123"),
          Buffer.from("456"),
        ]),
        5,
      ),
    ).rejects.toMatchObject({
      code: "LIMIT_EXCEEDED",
    });
  });

  it("rejects missing bodies", async () => {
    await expect(
      readBoundedUpload(null),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });

  it("rejects empty streams", async () => {
    await expect(
      readBoundedUpload(
        createStream([]),
      ),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });

  it("rejects invalid limits", async () => {
    await expect(
      readBoundedUpload(
        createStream([]),
        0,
      ),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });

  it("rejects limits above the absolute development maximum", async () => {
    await expect(
      readBoundedUpload(
        createStream([]),
        MAX_INTERACTIVE_HTML_UPLOAD_BYTES + 1,
      ),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });

  it("accepts a bounded HTML stream above the original limit", async () => {
    const bytes = new Uint8Array(MAX_DEVELOPMENT_UPLOAD_BYTES + 1);
    const result = await readBoundedUpload(createStream([bytes]), MAX_INTERACTIVE_HTML_UPLOAD_BYTES);
    expect(result.byteLength).toBe(bytes.byteLength);
  });

  it("cancels an oversized upload stream", async () => {
    let cancelled = false;

    const stream =
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            Buffer.from("123456"),
          );
        },

        cancel() {
          cancelled = true;
        },
      });

    await expect(
      readBoundedUpload(stream, 5),
    ).rejects.toMatchObject({
      code: "LIMIT_EXCEEDED",
    });

    expect(cancelled).toBe(true);
  });
});

describe("attachment response headers", () => {
  it("forces attachment disposition", () => {
    expect(
      createAttachmentDisposition("test.pdf"),
    ).toBe(
      `attachment; filename="download"; filename*=UTF-8''test.pdf`,
    );
  });

  it("encodes Unicode filenames", () => {
    expect(
      createAttachmentDisposition("lição.pdf"),
    ).toContain(
      "li%C3%A7%C3%A3o.pdf",
    );
  });

  it("encodes spaces", () => {
    expect(
      createAttachmentDisposition("lesson one.pdf"),
    ).toContain("lesson%20one.pdf");
  });

  it("does not allow raw newline characters", () => {
    const disposition =
      createAttachmentDisposition(
        "test\r\nInjected.pdf",
      );

    expect(disposition).not.toContain("\r");
    expect(disposition).not.toContain("\n");
  });

  it("encodes apostrophes", () => {
    expect(
      createAttachmentDisposition(
        "teacher's notes.pdf",
      ),
    ).toContain(
      "teacher%27s%20notes.pdf",
    );
  });
});
