import { describe, expect, it } from "vitest";
import { readStoredHtmlResponse } from "@/lib/content-runtime/read-stored-html-response";

const html = "<!DOCTYPE html><html>Olá</html>";
const bytes = new TextEncoder().encode(html);
function response(headers: Record<string, string> = {}, status = 200) {
  return new Response(bytes, { status, headers: { "content-type": "application/octet-stream", ...headers } });
}

describe("stored HTML response", () => {
  it("accepts a response without Content-Length", async () => {
    expect(await (await readStoredHtmlResponse(response())).text()).toBe(html);
  });
  it("accepts decoded bytes with a compressed wire length", async () => {
    expect(await (await readStoredHtmlResponse(response({ "content-encoding": "gzip", "content-length": "10" }))).text()).toBe(html);
  });
  it("checks the identity response length", async () => {
    const blob = await readStoredHtmlResponse(response({ "content-length": String(bytes.length) }));
    expect(blob.type).toBe("text/html;charset=utf-8");
    expect(await blob.text()).toBe(html);
  });
  it("rejects mismatched lengths", async () => {
    await expect(readStoredHtmlResponse(response({ "content-length": String(bytes.length + 1) }))).rejects.toThrow("size is inconsistent");
  });
  it("rejects an unexpected response type", async () => {
    await expect(readStoredHtmlResponse(response({ "content-type": "text/html" }))).rejects.toThrow("response type");
  });
  it("rejects unsuccessful requests", async () => {
    await expect(readStoredHtmlResponse(response({}, 403))).rejects.toThrow("HTTP 403");
  });
  it("rejects an empty body", async () => {
    await expect(readStoredHtmlResponse(new Response("", { headers: { "content-type": "application/octet-stream" } }))).rejects.toThrow("size is inconsistent");
  });
});
