
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ChangeEvent } from "react";

import { ContentPlayer } from "@/components/content-player/content-player";

import type { ContentEvent } from "@/lib/content-runtime/content-events";

const MAX_PREVIEW_BYTES = 50 * 1024 * 1024;

type PreviewContent = {
  filename: string;
  size: number;
  src: string;
};

export function InteractiveContentPreview() {
  const [content, setContent] =
    useState<PreviewContent | null>(null);

  const [completed, setCompleted] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const objectUrlRef = useRef<string | null>(null);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  function handleImport(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (!/\.html?$/i.test(file.name)) {
      setError("Please select an HTML file.");
      return;
    }

    if (file.size === 0) {
      setError("The selected HTML file is empty.");
      return;
    }

    if (file.size > MAX_PREVIEW_BYTES) {
      setError(
        "The selected file exceeds the 50 MiB preview limit.",
      );
      return;
    }

    const src = URL.createObjectURL(
      new Blob([file], {
        type: "text/html",
      }),
    );

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    objectUrlRef.current = src;

    setContent({
      filename: file.name,
      size: file.size,
      src,
    });

    setCompleted(false);
    setError(null);
  }

  function handleClose() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setContent(null);
    setCompleted(false);
    setError(null);
  }

  const handleContentEvent = useCallback(
    (event: ContentEvent) => {
      if (event.type === "BLOCK_COMPLETED") {
        setCompleted(true);
      }
    },
    [],
  );

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <header className="space-y-1">
        <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
          Interactive content
        </h4>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Preview a self-contained HTML learning
          experience inside this Building Block.
        </p>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".html,.htm,text/html"
        aria-label="Select interactive HTML"
        className="hidden"
        onChange={handleImport}
      />

      {!content && (
        <div className="space-y-3 rounded-xl border border-dashed border-brand-border bg-brand-surface/50 p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="font-medium text-brand-deep-navy dark:text-neutral-100">
            Import HTML for preview
          </p>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Select a self-contained HTML file
            from your computer.
          </p>

          <button
            type="button"
            onClick={() =>
              fileInputRef.current?.click()
            }
            className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Choose HTML file
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}

      {content && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-surface p-3 dark:bg-neutral-800">
            <div className="min-w-0">
              <p className="break-all text-sm font-medium">
                {content.filename}
              </p>

              <p className="text-xs text-brand-muted dark:text-neutral-400">
                {(content.size / 1024 / 1024).toFixed(2)}
                {" MiB · Local preview"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  fileInputRef.current?.click()
                }
                className="rounded-md border border-brand-border px-3 py-2 text-sm text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-700"
              >
                Replace file
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="rounded-md border border-brand-border px-3 py-2 text-sm text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-700"
              >
                Close preview
              </button>
            </div>
          </div>

          <div className="h-[75dvh] min-h-[400px] overflow-hidden rounded-xl border border-brand-border dark:border-neutral-800">
            <ContentPlayer
              key={content.src}
              src={content.src}
              title={content.filename}
              onContentEvent={handleContentEvent}
            />
          </div>

          {completed && (
            <p
              role="status"
              className="text-sm font-medium text-emerald-700 dark:text-emerald-400"
            >
              Building Block completed in preview.
            </p>
          )}
        </>
      )}

      <p       className="text-xs text-brand-muted dark:text-neutral-400">
        Preview only. The HTML file is not uploaded,
        saved, or published. Preview activity does
        not affect student learning records.
      </p>
    </section>
  );
}
