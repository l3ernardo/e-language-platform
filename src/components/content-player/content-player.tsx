"use client";

import { useEffect, useRef } from "react";

export type ContentEvent = {
  namespace: "2connect.content";
  apiVersion: 1;
  type: "BLOCK_COMPLETED";
  payload: {
    progress: 100;
  };
};

type ContentPlayerProps = {
  src: string;
  title: string;
  onContentEvent?: (event: ContentEvent) => void;
};

function isContentEvent(
  data: unknown
): data is ContentEvent {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const event = data as Record<string, unknown>;

  if (
    event.namespace !== "2connect.content" ||
    event.apiVersion !== 1 ||
    event.type !== "BLOCK_COMPLETED"
  ) {
    return false;
  }

  if (
    typeof event.payload !== "object" ||
    event.payload === null
  ) {
    return false;
  }

  const payload = event.payload as Record<string, unknown>;

  return payload.progress === 100;
}

export function ContentPlayer({
  src,
  title,
  onContentEvent,
}: ContentPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const iframeWindow = iframeRef.current?.contentWindow;

      if (!iframeWindow || event.source !== iframeWindow) {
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

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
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
