import { MAX_INTERACTIVE_HTML_UPLOAD_BYTES } from "@/lib/content/asset-upload-selection";

export async function readStoredHtmlResponse(response: Response): Promise<Blob> {
  if (!response.ok) throw new Error(`Stored HTML request failed (HTTP ${response.status}).`);
  const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/octet-stream") throw new Error("Unexpected stored HTML response type.");
  const encoding = response.headers.get("content-encoding");
  const rawLength = response.headers.get("content-length");
  // HTTP compression can omit Content-Length or describe compressed rather than decoded bytes.
  const expectedLength = rawLength !== null && (!encoding || encoding === "identity")
    ? Number(rawLength) : null;
  if (expectedLength !== null && (!Number.isSafeInteger(expectedLength) || expectedLength <= 0 || expectedLength > MAX_INTERACTIVE_HTML_UPLOAD_BYTES)) {
    throw new Error("Invalid stored HTML response length.");
  }
  if (!response.body) throw new Error("Stored HTML response has no body.");
  const reader = response.body.getReader();
  const chunks: ArrayBuffer[] = [];
  let received = 0;
  let finished = false;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) { finished = true; break; }
      received += result.value.byteLength;
      if (received > MAX_INTERACTIVE_HTML_UPLOAD_BYTES || (expectedLength !== null && received > expectedLength)) {
        throw new Error("Stored HTML exceeds the permitted response size.");
      }
      chunks.push(Uint8Array.from(result.value).buffer);
    }
    if (received === 0 || (expectedLength !== null && received !== expectedLength)) {
      throw new Error("Stored HTML response size is inconsistent.");
    }
    return new Blob(chunks, { type: "text/html;charset=utf-8" });
  } finally {
    if (!finished) await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
