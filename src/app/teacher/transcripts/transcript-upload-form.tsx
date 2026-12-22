
"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function TranscriptUploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file || pending) return;

    setError("");
    setNotice("");

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setError("Select a non-empty transcript up to 10 MiB.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    const contentType =
      extension === "txt"
        ? "text/plain"
        : extension === "md"
          ? "text/markdown"
          : null;

    if (!contentType) {
      setError("Only .txt and .md transcript files are supported.");
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/teacher/content/assets", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": contentType,
          "X-Asset-Filename": encodeURIComponent(file.name),
        },
        body: file,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          typeof result.message === "string"
            ? result.message
            : "Upload failed.",
        );
        return;
      }

      setNotice("Transcript uploaded.");
      setFile(null);

      if (inputRef.current) inputRef.current.value = "";

      router.refresh();
    } catch {
      setError(
        "Unable to upload the transcript. Refresh the page before retrying.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Upload transcript
        </h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Upload an exported lesson transcript in TXT or Markdown format.
          Maximum size: 10 MiB.
        </p>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
          Transcript file
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          disabled={pending}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError("");
            setNotice("");
          }}
          className="block w-full rounded-md border border-brand-border p-3 text-sm text-brand-text file:mr-3 file:rounded-md file:border-0 file:bg-brand-surface file:px-3 file:py-1 file:font-semibold file:text-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100"
        />
      </label>

      {file && (
        <p className="break-all text-sm text-brand-muted dark:text-neutral-400">
          {file.name} · {(file.size / 1024).toFixed(1)} KiB
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={!file || pending}
        className="rounded-md bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-violet/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? "Uploading..." : "Upload transcript"}
      </button>

      <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
        This upload currently uses the existing local-development storage
        setup. Production storage is not enabled by this first increment.
      </p>
    </form>
  );
}
