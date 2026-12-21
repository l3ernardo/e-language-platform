"use client";

import { useState } from "react";

import type { BrandValueStatus } from "@/lib/brand/types";

const statusClassNames: Record<BrandValueStatus, string> = {
  approved: "text-emerald-800",
  provisional: "text-amber-800",
  unavailable: "text-brand-muted",
};

export function ColorSwatch({
  name,
  token,
  hex,
  usage,
  status,
  evidence,
}: {
  name: string;
  token: string;
  hex: string;
  usage: string;
  status: BrandValueStatus;
  evidence: string;
}) {
  const [copyState, setCopyState] = useState<"idle" | "success" | "error">("idle");

  async function copyHex() {
    setCopyState("idle");
    try {
      await navigator.clipboard.writeText(hex);
      setCopyState("success");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <article className="overflow-hidden rounded-xl border border-brand-border bg-white">
      <div
        aria-label={`${name} color ${hex}`}
        className="h-28 border-b border-brand-border"
        style={{ backgroundColor: hex }}
      />
      <div className="space-y-2 p-4">
        <h3 className="font-bold text-brand-text">{name}</h3>
        <p className="text-xs text-brand-muted">{usage}</p>
        <p className="break-all font-mono text-xs text-brand-text">{token}</p>
        <p className={`text-xs font-semibold ${statusClassNames[status]}`}>
          Status: {status}
        </p>
        <p className="text-xs leading-5 text-brand-muted">{evidence}</p>
        <button
          aria-label={`Copy ${name} hex value ${hex}`}
          className="rounded-md border border-brand-border px-3 py-2 text-sm font-bold text-brand-text outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand-violet"
          onClick={copyHex}
          type="button"
        >
          {hex}
        </button>
        <p aria-live="polite" className="min-h-5 text-xs text-brand-muted" role="status">
          {copyState === "success" && "Hex value copied."}
          {copyState === "error" && "Could not copy. Select and copy the hex value manually."}
        </p>
      </div>
    </article>
  );
}
