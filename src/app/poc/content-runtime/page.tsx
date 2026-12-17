
"use client";

import { useCallback, useState } from "react";

import {
  ContentPlayer,
  type ContentEvent,
} from "@/components/content-player/content-player";

export default function ContentRuntimePocPage() {
  const [events, setEvents] = useState<ContentEvent[]>([]);
  const [completed, setCompleted] = useState(false);

  const handleContentEvent = useCallback(
    (event: ContentEvent) => {
      console.log("Content event received:", event);

      setEvents((current) => [...current, event]);

      if (event.type === "BLOCK_COMPLETED") {
        setCompleted(true);
      }
    },
    []
  );

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b p-4">
        <h1 className="text-xl font-semibold">
          2Connect Content Runtime
        </h1>

        <p className="text-sm text-gray-500">
           POC — Real Building Block Integration
        </p>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1">
        <ContentPlayer
          src="/poc/content/BB001/2Connect_BB001_Complete_v06_runtime.html"
          title="BB001 — Greetings in Context"
          onContentEvent={handleContentEvent}
        />
        </main>

        <aside className="w-80 shrink-0 overflow-y-auto border-l p-4">
          <h2 className="mb-4 font-semibold">
            Runtime Monitor
          </h2>

          <div className="rounded-lg border p-4">
            <p className="text-sm text-gray-500">
              Building Block status
            </p>

            <p
              className={
                completed
                  ? "font-semibold text-green-600"
                  : "font-semibold text-blue-600"
              }
            >
              {completed ? "Completed" : "In progress"}
            </p>
          </div>

          <div className="mt-6">
            <h3 className="font-medium">
              Received events ({events.length})
            </h3>

            <div className="mt-3 space-y-3">
              {events.map((event, index) => (
                <div
                  key={index}
                  className="rounded-md border p-3"
                >
                  <p className="break-all text-sm font-medium">
                    {event.type}
                  </p>

                  <pre className="mt-2 overflow-x-auto text-xs">
                    {JSON.stringify(event, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="mt-6 rounded-md border px-4 py-2 text-sm"
            onClick={() => {
              setEvents([]);
              setCompleted(false);
            }}
          >
            Reset monitor
          </button>
        </aside>
      </div>
    </div>
  );
}
