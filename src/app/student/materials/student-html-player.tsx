"use client";

import { useEffect, useRef, useState } from "react";
import { ContentPlayer } from "@/components/content-player/content-player";
import { createLearningSessionClient } from "@/lib/assignments/learning-session-client";
import { readStoredHtmlResponse } from "@/lib/content-runtime/read-stored-html-response";

export function StudentHtmlPlayer({ assignmentId, resourceId, title }: { assignmentId: string; resourceId: string; title: string }) {
  const [attempt, setAttempt] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const frameContainer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null;
    let stopSession: (() => void) | undefined;
    async function load() {
      try {
        const response = await fetch(`/api/student/assignments/${encodeURIComponent(assignmentId)}/resources/${encodeURIComponent(resourceId)}/html`, {
          credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal,
        });
        const blob = await readStoredHtmlResponse(response);
        if (controller.signal.aborted) return;
        const session = createLearningSessionClient(assignmentId, resourceId);
        stopSession = session.close;
        await session.start();
        if (controller.signal.aborted) { session.close(); return; }
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } catch (error) {
        stopSession?.();
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to open this learning experience.");
      }
    }
    void load();
    return () => {
      controller.abort();
      stopSession?.();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assignmentId, resourceId, attempt]);

  function retry() {
    setSrc(null);
    setError("");
    setCompleted(false);
    setAttempt(value => value + 1);
  }

  return (
    <div className="min-w-0 space-y-3">
      {error ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button type="button" onClick={retry} className="rounded-md border px-4 py-2 text-sm font-medium">Try again</button>
        </div>
      ) : src ? (
        <>
          <div className="flex justify-end">
            <button type="button" onClick={() => { void frameContainer.current?.requestFullscreen?.().catch(() => undefined); }} className="rounded-md border px-3 py-2 text-sm">Full screen</button>
          </div>
          <div ref={frameContainer} className="h-[75dvh] min-h-[400px] overflow-hidden rounded-lg border bg-white fullscreen:h-screen fullscreen:rounded-none">
            <ContentPlayer src={src} title={title} onContentEvent={event => { if (event.type === "BLOCK_COMPLETED") setCompleted(true); }} />
          </div>
          {completed && <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Activity completed. Progress recording is not enabled in this development preview.</p>}
        </>
      ) : (
        <p role="status" aria-busy="true" className="p-6 text-sm text-neutral-500">Loading your learning experience...</p>
      )}
      <p className="text-xs text-neutral-500">Development only · Learning sessions are recorded; HTML completion is not saved yet.</p>
    </div>
  );
}
