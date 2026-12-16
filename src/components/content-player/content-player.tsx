
"use client";

import { useEffect, useRef } from "react";

import type { ContentEvent } from "@/lib/content-runtime/content-events";

import { isContentEvent } from "@/lib/content-runtime/content-event-validator";

export type { ContentEvent } from "@/lib/content-runtime/content-events";

type ContentPlayerProps = {
  src: string;
  title: string;
  onContentEvent?: (event: ContentEvent) => void;
};

export function ContentPlayer({
  src,
  title,
  onContentEvent,
}: ContentPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const iframeWindow =
        iframeRef.current?.contentWindow;

      if (
        !iframeWindow ||
        event.source !== iframeWindow
      ) {
        return;
      }

      if (event.origin !== "null") {
        return;
      }

      if (!isContentEvent(event.data)) {
        return;
      }

      onContentEvent?.(event.data);
    }

    window.addEventListener(
      "message",
      handleMessage
    );

    return () => {
      window.removeEventListener(
        "message",
        handleMessage
      );
    };
  }, [onContentEvent]);

  return (
    <iframe
      ref={iframeRef}
      src={src}
      title={title}
      sandbox="allow-scripts"
      allowFullScreen
      referrerPolicy="no-referrer"
      className="h-full w-full border-0"
    />
  );
}
