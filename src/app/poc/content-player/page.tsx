
"use client";

import { useEffect, useState } from "react";
import { ContentPlayer } from "@/components/content-player/content-player";

const DEFAULT_CONTENT = {
  src: "/poc/content/BB001/2Connect_BB001_Complete_v06.html",
  title: "BB001 — Greetings in Context",
};

export default function ContentPlayerPocPage() {
  const [file, setFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }

    const url = URL.createObjectURL(
      new Blob([file], { type: "text/html" })
    );

    setObjectUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleImport(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    if (!/\.html?$/i.test(selectedFile.name)) {
      setError("Please select a valid HTML file.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setError(null);
    setFile(selectedFile);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="space-y-4 border-b p-4">
        <div>
          <h1 className="text-xl font-semibold">
            2Connect Content Player
          </h1>
          <p className="text-sm text-gray-500">
            POC — Dynamic HTML Import
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <input
            type="file"
            accept=".html,.htm,text/html"
            aria-label="Import Building Block"
            onChange={handleImport}
          />

          <button
            type="button"
            className="rounded-md border px-4 py-2"
            onClick={() => {
              setFile(null);
              setError(null);
            }}
          >
            Load default BB001
          </button>
        </div>

        {file && (
          <p className="text-sm">
            Loaded: {file.name}
            {" — "}
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </header>

      <main className="min-h-0 flex-1">
        <ContentPlayer
          src={objectUrl ?? DEFAULT_CONTENT.src}
          title={file?.name ?? DEFAULT_CONTENT.title}
        />
      </main>
    </div>
  );
}
