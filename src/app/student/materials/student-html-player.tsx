"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ContentPlayer } from "@/components/content-player/content-player";
import { createLearningSessionClient } from "@/lib/assignments/learning-session-client";
import { readStoredHtmlResponse } from "@/lib/content-runtime/read-stored-html-response";

export function StudentHtmlPlayer({ assignmentId, resourceId, title }: { assignmentId: string; resourceId: string; title: string }) {
  const [attempt, setAttempt] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [completionError, setCompletionError] = useState("");
  const completionPending = useRef(false);
  const sessionRef = useRef<ReturnType<typeof createLearningSessionClient> | null>(null);
  const router = useRouter();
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
        sessionRef.current = session;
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
      sessionRef.current = null;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assignmentId, resourceId, attempt]);

  async function saveCompletion() {
    if (completed || completionPending.current) return;
    const session = sessionRef.current;
    if (!session) return;
    completionPending.current = true;
    setSavingCompletion(true);
    setCompletionError("");
    try {
      await session.complete();
      if (sessionRef.current !== session) return;
      setCompleted(true);
      router.refresh();
    } catch {
      if (sessionRef.current === session) setCompletionError("Completion could not be saved. Try again before leaving this activity.");
    } finally {
      completionPending.current = false;
      if (sessionRef.current === session) setSavingCompletion(false);
    }
  }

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
          <button type="button" onClick={retry} className="rounded-md border border-brand-border bg-white px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800">Try again</button>
        </div>
      ) : src ? (
        <>
          <div className="flex justify-end">
            <button type="button" onClick={() => { void frameContainer.current?.requestFullscreen?.().catch(() => undefined); }} className="rounded-md border border-brand-border bg-white px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800">Full screen</button>
          </div>
          <div ref={frameContainer} className="h-[75dvh] min-h-[400px] overflow-hidden rounded-xl border border-brand-border bg-white fullscreen:h-screen fullscreen:rounded-none">
            <ContentPlayer src={src} title={title} onContentEvent={event => { if (event.type === "BLOCK_COMPLETED") void saveCompletion(); }} />
          </div>
          {savingCompletion && <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">Saving completion...</p>}
          {completed && <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Activity completed. Your progress has been saved.</p>}
          {completionError && <div className="space-y-2"><p role="alert" className="text-sm text-red-700 dark:text-red-300">{completionError}</p><button type="button" onClick={() => void saveCompletion()} disabled={savingCompletion} className="rounded-md border border-brand-border bg-white px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800">Retry saving completion</button></div>}
        </>
      ) : (
        <p role="status" aria-busy="true" className="p-6 text-sm text-brand-muted dark:text-neutral-400">Loading your learning experience...</p>
      )}
      <p className="text-xs text-brand-muted dark:text-neutral-400">Development only · Completion is saved when this activity sends its completion event.</p>
    </div>
  );
}
