
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { ContentPlayer } from "@/components/content-player/content-player";

type ContentItem = {
  id: string;
  title: string;
  filename: string;
  buildingBlockCode: string;
  version: string;
  src: string;
  size: number | null;
  source: "static" | "imported";
};

const DEFAULT_CONTENT: ContentItem = {
  id: "BB001-v06-static",
  title: "Greetings in Context",
  filename: "2Connect_BB001_Complete_v06.html",
  buildingBlockCode: "BB001",
  version: "06",
  src: "/poc/content/BB001/2Connect_BB001_Complete_v06.html",
  size: null,
  source: "static",
};

function extractMetadata(filename: string) {
  const blockMatch = filename.match(/BB(\d+)/i);
  const versionMatch = filename.match(/v(\d+)\.html?$/i);

  return {
    buildingBlockCode: blockMatch
      ? `BB${blockMatch[1]}`
      : "Unknown",
    version: versionMatch
      ? versionMatch[1]
      : "Unknown",
  };
}

export default function ContentPlayerPocPage() {
  const [contents, setContents] = useState<ContentItem[]>([
    DEFAULT_CONTENT,
  ]);

  const [selectedContentId, setSelectedContentId] =
    useState(DEFAULT_CONTENT.id);

  const [error, setError] = useState<string | null>(null);

  const objectUrls = useRef(new Map<string, string>());

  const selectedContent =
    contents.find(
      (content) => content.id === selectedContentId
    ) ?? DEFAULT_CONTENT;

  useEffect(() => {
    const urls = objectUrls.current;

    return () => {
      urls.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      urls.clear();
    };
  }, []);

  function handleImport(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) return;

    const invalidFile = files.find(
      (file) =>
        !/\.html?$/i.test(file.name) ||
        file.size === 0
    );

    if (invalidFile) {
      setError(
        `Invalid or empty HTML file: ${invalidFile.name}`
      );

      event.target.value = "";
      return;
    }

    const importedContents: ContentItem[] = files.map(
      (file) => {
        const id = crypto.randomUUID();

        const src = URL.createObjectURL(
          new Blob([file], { type: "text/html" })
        );

        objectUrls.current.set(id, src);

        const metadata = extractMetadata(file.name);

        return {
          id,
          title: file.name.replace(/\.html?$/i, ""),
          filename: file.name,
          buildingBlockCode:
            metadata.buildingBlockCode,
          version: metadata.version,
          src,
          size: file.size,
          source: "imported",
        };
      }
    );

    setContents((current) => [
      ...current,
      ...importedContents,
    ]);

    setSelectedContentId(importedContents[0].id);
    setError(null);

    event.target.value = "";
  }

  function handleRemove(content: ContentItem) {
    if (content.source === "static") return;

    const objectUrl = objectUrls.current.get(content.id);

    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrls.current.delete(content.id);
    }

    setContents((current) =>
      current.filter((item) => item.id !== content.id)
    );

    if (selectedContentId === content.id) {
      setSelectedContentId(DEFAULT_CONTENT.id);
    }
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">
              2Connect Content Player
            </h1>

            <p className="text-sm text-gray-500">
              POC — Content Catalog
            </p>
          </div>

          <label className="cursor-pointer rounded-md border px-4 py-2 text-sm">
            Import HTML

            <input
              type="file"
              accept=".html,.htm,text/html"
              multiple
              aria-label="Import HTML files"
              className="sr-only"
              onChange={handleImport}
            />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="max-h-64 w-full shrink-0 overflow-y-auto border-b p-4 md:max-h-none md:w-80 md:border-b-0 md:border-r">
          <h2 className="mb-1 font-semibold">
            Available content
          </h2>

          <p className="mb-4 text-sm text-gray-500">
            {contents.length} content items
          </p>

          <div className="space-y-3">
            {contents.map((content) => {
              const isSelected =
                content.id === selectedContentId;

              return (
                <div
                  key={content.id}
                  className={`rounded-lg border p-3 ${
                    isSelected
                      ? "border-blue-500 bg-blue-50 text-slate-900"
                      : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className="w-full text-left"
                    onClick={() =>
                      setSelectedContentId(content.id)
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {content.buildingBlockCode}
                      </span>

                      <span className="text-xs">
                        v{content.version}
                      </span>
                    </div>

                    <p className="mt-2 break-all text-xs">
                      {content.filename}
                    </p>

                    <p className="mt-2 text-xs text-gray-500">
                      {content.source === "static"
                        ? "Default content"
                        : `${(
                            (content.size ?? 0) /
                            1024 /
                            1024
                          ).toFixed(2)} MB · Imported`}
                    </p>
                  </button>

                  {content.source === "imported" && (
                    <button
                      type="button"
                      className="mt-3 text-xs text-red-600"
                      onClick={() => handleRemove(content)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <div>
              <p className="font-medium">
                {selectedContent.title}
              </p>

              <p className="text-xs text-gray-500">
                {selectedContent.buildingBlockCode}
                {" · "}
                Version {selectedContent.version}
              </p>
            </div>

            <span className="rounded-md border px-2 py-1 text-xs">
              {selectedContent.source}
            </span>
          </div>

          <div className="min-h-0 flex-1">
            <ContentPlayer
              key={selectedContent.id}
              src={selectedContent.src}
              title={selectedContent.title}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
