"use client";

import { useState } from "react";

export function ColorSwatch({
  name,
  token,
  hex,
  purpose,
}: {
  name: string;
  token: string;
  hex: string;
  purpose: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyHex() {
    await navigator.clipboard.writeText(hex);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article className="overflow-hidden rounded-xl border border-[#DCE0E9] bg-white">
      <div
        aria-label={`${name} color ${hex}`}
        className="h-28 border-b border-[#DCE0E9]"
        style={{ backgroundColor: hex }}
      />
      <div className="space-y-2 p-4">
        <h3 className="font-bold text-[#10172F]">{name}</h3>
        <p className="text-xs text-[#5A6075]">{purpose}</p>
        <p className="break-all font-mono text-xs text-[#10172F]">{token}</p>
        <button
          className="rounded-md border border-[#DCE0E9] px-3 py-2 text-sm font-bold text-[#10172F] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#665AF1]"
          onClick={copyHex}
          type="button"
        >
          {copied ? "Copied" : hex}
        </button>
      </div>
    </article>
  );
}
