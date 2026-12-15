
"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

const MAX_UPLOAD_BYTES =
  10 * 1024 * 1024;

const acceptedExtensions =
  ".pdf,.jpg,.jpeg,.png,.webp,.mp3,.wav";

export function AssetUploadForm() {
  const router = useRouter();

  const inputRef =
    useRef<HTMLInputElement>(null);

  const [file, setFile] =
    useState<File | null>(null);

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (pending || !file) return;

    setError("");
    setNotice("");

    if (
      file.size <= 0 ||
      file.size > MAX_UPLOAD_BYTES
    ) {
      setError(
        "Select a non-empty file up to 10 MiB.",
      );

      return;
    }

    if (!file.type) {
      setError(
        "The browser could not identify the file type.",
      );

      return;
    }

    setPending(true);

    try {
      const response = await fetch(
        "/api/teacher/content/assets",
        {
          method: "POST",

          credentials: "same-origin",

          headers: {
            "Content-Type": file.type,

            "X-Asset-Filename":
              encodeURIComponent(file.name),
          },

          body: file,
        },
      );

      const result = await response.json();

      if (
        !response.ok ||
        !result.success
      ) {
        setError(
          typeof result.message === "string"
            ? result.message
            : "Upload failed.",
        );

        router.refresh();
        return;
      }

      setNotice("File uploaded successfully.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      router.refresh();
    } catch {
      setError(
        "Unable to upload the file. Refresh the asset library before retrying.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">
          Upload learning material
        </h3>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          PDF, JPEG, PNG, WebP, MP3 and WAV.
          Maximum file size: 10 MiB.
        </p>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium">
          Select file
        </span>

        <input
          ref={inputRef}
          type="file"
          accept={acceptedExtensions}
          disabled={pending}
          onChange={(event) => {
            setFile(
              event.target.files?.[0] ?? null,
            );

            setError("");
            setNotice("");
          }}
          className="block w-full rounded-md border border-neutral-300 p-3 text-sm dark:border-neutral-700"
        />
      </label>

      {file && (
        <p className="break-all text-sm text-neutral-600 dark:text-neutral-400">
          {file.name}
          {" · "}
          {(file.size / 1024).toFixed(1)} KiB
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="text-sm text-emerald-700 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={!file || pending}
        className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 dark:bg-white dark:text-neutral-900"
      >
        {pending
          ? "Uploading..."
          : "Upload file"}
      </button>

      <p className="text-xs leading-5 text-neutral-500">
        Local development only. Use trusted test files.
        Malware scanning is not enabled.
      </p>
    </form>
  );
}
