"use client";

import { useEffect, useState, useRef } from "react";
import { ContentPlayer } from "@/components/content-player/content-player";
import { getAssetDownloadUrl } from "@/lib/content/asset-reference-policy";
import { readStoredHtmlResponse } from "@/lib/content-runtime/read-stored-html-response";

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
      const blob = await readStoredHtmlResponse(response);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setSrc(url);
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to load the stored HTML.");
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
