
"use client";

import { useState } from "react";

import type {
  AssetSelectionOption,
} from "@/lib/content/asset-reference-policy";

import type {
  ResourceType,
} from "@/lib/content/content-types";

import {
  filterSelectableAssets,
} from "@/lib/content/asset-reference-policy";

const fieldClass =
  "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-950";

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  }

  return `${(bytes / 1024).toFixed(1)} KiB`;
}

export function AssetPicker({
  assets,
  resourceType,
  selectedAssetId,
  onSelect,
  disabled = false,
}: {
  assets: readonly AssetSelectionOption[];
  resourceType: ResourceType;
  selectedAssetId: string;
  onSelect: (asset: AssetSelectionOption) => void;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");

  const candidates = filterSelectableAssets(
    assets,
    resourceType,
  );

  const normalizedSearch =
    search.trim().toLowerCase();

  const visibleAssets = candidates.filter(
    (asset) =>
      asset.originalFilename
        .toLowerCase()
        .includes(normalizedSearch),
  );

  return (
    <section
      aria-label="Select managed asset"
      className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
    >
      <div className="space-y-1">
        <h4 className="font-medium">
          Select a managed file
        </h4>

        <p className="text-xs leading-5 text-neutral-500">
          Only files matching the selected
          resource type are displayed.
        </p>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium">
          Search files
        </span>

        <input
          type="search"
          maxLength={200}
          disabled={disabled}
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search filenames..."
          className={fieldClass}
        />
      </label>

      {visibleAssets.length === 0 ? (
        <div className="space-y-2 rounded-md border border-dashed border-neutral-300 p-4 text-sm text-neutral-500 dark:border-neutral-700">
          <p>
            No matching managed files.
          </p>

          <a
            href="/teacher/content/assets"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            Open Asset Library ↗
          </a>
        </div>
      ) : (
        <fieldset
          disabled={disabled}
          className="max-h-72 space-y-2 overflow-y-auto"
        >
          <legend className="sr-only">
            Available files
          </legend>

          {visibleAssets.map((asset) => (
            <label
              key={asset.id}
              className={[
                "flex cursor-pointer items-start gap-3 rounded-md border p-3",

                selectedAssetId === asset.id
                  ? "border-neutral-900 bg-neutral-100 dark:border-neutral-300 dark:bg-neutral-800"
                  : "border-neutral-200 dark:border-neutral-800",
              ].join(" ")}
            >
              <input
                type="radio"
                name="managed-asset-selection"
                checked={
                  selectedAssetId === asset.id
                }
                onChange={() => onSelect(asset)}
                className="mt-1"
              />

              <span className="min-w-0 space-y-1">
                <span className="block break-all text-sm font-medium">
                  {asset.originalFilename}
                </span>

                <span className="block text-xs text-neutral-500">
                  {formatSize(asset.sizeBytes)}
                  {" · "}
                  {asset.resourceType}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <p
        role="status"
        className="text-xs text-neutral-500"
      >
        {visibleAssets.length} matching files
      </p>
    </section>
  );
}

