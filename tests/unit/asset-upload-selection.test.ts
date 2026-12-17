import { describe, expect, it } from "vitest";
import { validateAssetUploadSelection, MAX_INTERACTIVE_HTML_UPLOAD_BYTES, MAX_DEVELOPMENT_UPLOAD_BYTES } from "@/lib/content/asset-upload-selection";

describe("managed asset upload selection", () => {
  it.each(["lesson.html", "lesson.HTM"])("allows large HTML: %s", (name) => {
    expect(validateAssetUploadSelection({ name, type: "text/html", size: MAX_INTERACTIVE_HTML_UPLOAD_BYTES })).toEqual({ success: true, contentType: "text/html" });
  });
  it("infers HTML MIME only when empty", () => {
    expect(validateAssetUploadSelection({ name: "lesson.html", size: 100, type: "" })).toEqual({ success: true, contentType: "text/html" });
    expect(validateAssetUploadSelection({ name: "lesson.pdf", size: 100, type: "" }).success).toBe(false);
  });
  it.each([
    { name: "lesson.html", size: MAX_INTERACTIVE_HTML_UPLOAD_BYTES + 1, type: "text/html" },
    { name: "lesson.html", size: 0, type: "text/html" },
    { name: "lesson.html", size: 100, type: "application/pdf" },
    { name: "../lesson.html", size: 100, type: "text/html" },
    { name: "lesson.pdf", size: MAX_DEVELOPMENT_UPLOAD_BYTES + 1, type: "application/pdf" },
    { name: "lesson.docx", size: 100, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  ])("rejects unsupported selection $name ($size)", (file) => {
    expect(validateAssetUploadSelection(file).success).toBe(false);
  });
  it("preserves supported audio aliases", () => {
    expect(validateAssetUploadSelection({ name: "lesson.wav", size: 100, type: "audio/x-wav" })).toEqual({ success: true, contentType: "audio/wav" });
  });
});
