import { createElement } from "react";

type ContentPlayerProps = {
  src: string;
  title: string;
};

export function ContentPlayer({
  src,
  title,
}: ContentPlayerProps) {
  return createElement("iframe", {
    src,
    title,
    sandbox: "allow-scripts",
    allowFullScreen: true,
    referrerPolicy: "no-referrer",
    className: "h-full w-full border-0",
  });
}