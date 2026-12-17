"use client";

import { useEffect, useState, useRef } from "react";
import { ContentPlayer } from "@/components/content-player/content-player";
import { getAssetDownloadUrl } from "@/lib/content/asset-reference-policy";
import { MAX_INTERACTIVE_HTML_UPLOAD_BYTES } from "@/lib/content/asset-upload-selection";

export function StoredHtmlPreview({ assetId, title }: { assetId: string; title: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  function close() {
    requestRef.current?.abort();
    requestRef.current = null;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setSrc(null);
    setPending(false);
    setCompleted(false);
    setError("");
  }

  async function load() {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setPending(true);
    setError("");
    setCompleted(false);

    try {
      const response = await fetch(getAssetDownloadUrl(assetId), {
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
      });
      if (!response.ok || response.headers.get("content-type") !== "application/octet-stream") {
        throw new Error("The stored HTML is unavailable.");
      }
      const length = Number(response.headers.get("content-length"));
      if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_INTERACTIVE_HTML_UPLOAD_BYTES) {
        throw new Error("The stored HTML size is invalid.");
      }
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength !== length) throw new Error("The stored HTML size is inconsistent.");
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(new Blob([bytes], { type: "text/html;charset=utf-8" }));
      urlRef.current = url;
      setSrc(url);
    } catch {
      if (!controller.signal.aborted) setError("Unable to load the stored HTML. Check that the asset is available and development file access is enabled.");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setPending(false);
      }
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <h4 className="font-semibold">Interactive content</h4>
      <p className="text-sm text-neutral-500">Stored HTML · Teacher preview only. Use trusted development content.</p>
      {src ? (
        <button type="button" onClick={close} className="rounded-md border px-3 py-2 text-sm">Close preview</button>
      ) : (
        <button type="button" disabled={pending} onClick={() => void load()} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">
          {pending ? "Loading stored HTML..." : "Play stored HTML"}
        </button>
      )}
      {pending && <button type="button" onClick={close} className="ml-2 rounded-md border px-3 py-2 text-sm">Cancel loading</button>}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {src && (
        <div className="h-[75dvh] min-h-[400px] overflow-hidden rounded-lg border">
          <ContentPlayer src={src} title={title} onContentEvent={(event) => {
            if (event.type === "BLOCK_COMPLETED") setCompleted(true);
          }} />
        </div>
      )}
      {completed && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">Building Block completed in preview.</p>}
      <p className="text-xs text-neutral-500">Preview activity does not affect student learning records.</p>
    </section>
  );
}
