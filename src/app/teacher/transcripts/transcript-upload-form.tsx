
"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/app/components/ui/controls";
import { Button, IconCircle } from "@/app/components/ui/primitives";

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
      className="space-y-4 rounded-xl border border-workspace-border bg-workspace-surface p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex items-start gap-3">
        <IconCircle tone="soft"><svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></svg></IconCircle>
        <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold">Upload transcript</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Upload an exported lesson transcript in TXT or Markdown format.
          Maximum size: 10 MiB.
        </p>
        </div>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium">Transcript file</span>
        <Input
          ref={inputRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          disabled={pending}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError("");
            setNotice("");
          }}
          className="block file:mr-3 file:rounded-md file:border-0 file:bg-brand-accent-soft file:px-3 file:py-2 file:font-medium file:text-brand-charcoal"
        />
      </label>

      {file && (
        <p className="break-all text-sm text-neutral-600 dark:text-neutral-400">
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

      <Button
        type="submit"
        disabled={!file || pending}
      >
        {pending ? "Uploading..." : "Upload transcript"}
      </Button>

      <p className="text-xs leading-5 text-neutral-500">
        This upload currently uses the existing local-development storage
        setup. Production storage is not enabled by this first increment.
      </p>
    </form>
  );
}
