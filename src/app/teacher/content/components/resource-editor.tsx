
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  learningResourceSchema,
} from "@/lib/validations/content.schema";

import {
  appendEditorResource,
  moveEditorResource,
  removeEditorResource,
  replaceEditorResource,
} from "@/lib/content/capsule-editor";

import type {
  EditorResource,
} from "@/lib/content/capsule-editor";

import type {
  AssetSelectionOption,
} from "@/lib/content/asset-reference-policy";

import type {
  ResourceType,
  ResourceSource,
} from "@/lib/content/content-types";

import {
  RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-catalog";

import {
  getSelectableManagedAssetsAction,
} from "../asset-actions";

import { AssetPicker } from "./asset-picker";

type ResourceOption = {
  id: string;
  label: string;
  type: ResourceType;
  source: ResourceSource;
};

const resourceOptions: ResourceOption[] = [
  {
    id: "native-text",
    label: "Native text",
    type: "TEXT",
    source: "NATIVE",
  },
  {
    id: "external-video",
    label: "External video",
    type: "EXTERNAL_VIDEO",
    source: "EXTERNAL",
  },
  {
    id: "external-activity",
    label: "External activity",
    type: "EXTERNAL_ACTIVITY",
    source: "EXTERNAL",
  },
  {
    id: "external-presentation",
    label: "External presentation",
    type: "PRESENTATION",
    source: "EXTERNAL",
  },
  {
    id: "managed-document",
    label: "Managed document",
    type: "DOCUMENT",
    source: "FILE",
  },
  {
    id: "managed-image",
    label: "Managed image",
    type: "IMAGE",
    source: "FILE",
  },
  {
    id: "managed-audio",
    label: "Managed audio",
    type: "AUDIO",
    source: "FILE",
  },
  {
    id: "managed-interactive-html",
    label: "Interactive HTML",
    type: "INTERACTIVE_HTML",
    source: "FILE",
  },
  {
    id: "managed-presentation",
    label: "Managed presentation",
    type: "PRESENTATION",
    source: "FILE",
  },
];

const fieldClass =
  "w-full min-w-0 rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const buttonClass =
  "rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

export function ResourceEditor({
  resources,
  onChange,
  readOnly = false,
}: {
  resources: EditorResource[];
  onChange: (resources: EditorResource[]) => void;
  readOnly?: boolean;
}) {
  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [formOpen, setFormOpen] =
    useState(false);

  const [optionId, setOptionId] =
    useState("native-text");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");

  const [assetId, setAssetId] = useState("");

  const [allowDownload, setAllowDownload] =
    useState(false);

  const [errors, setErrors] =
    useState<string[]>([]);

  const [assets, setAssets] =
    useState<AssetSelectionOption[]>([]);

  const [assetsEnabled, setAssetsEnabled] =
    useState(false);

  const [assetsLoading, setAssetsLoading] =
    useState(false);

  const [assetError, setAssetError] =
    useState("");

  const selectedOption =
    resourceOptions.find(
      (option) => option.id === optionId,
    ) ?? resourceOptions[0];

  async function loadAssets() {
    if (assetsLoading) return;

    setAssetsLoading(true);
    setAssetError("");
    setAssetsEnabled(false);
    setAssets([]);

    try {
      const result =
        await getSelectableManagedAssetsAction();

      setAssets(result.assets);
      setAssetsEnabled(result.enabled);
    } catch {
      setAssetError(
        "Unable to load managed files.",
      );
    } finally {
      setAssetsLoading(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setFormOpen(false);
    setOptionId("native-text");
    setTitle("");
    setDescription("");
    setText("");
    setUrl("");
    setAssetId("");
    setAllowDownload(false);
    setErrors([]);
    setAssetError("");
  }

  function openNewResource() {
    resetForm();
    setFormOpen(true);
  }

  function editResource(
    entry: EditorResource,
  ) {
    const resource = entry.resource;

    const option =
      resourceOptions.find(
        (item) =>
          item.type === resource.type &&
          item.source === resource.source,
      );

    if (!option) return;

    setEditingId(entry.id);
    setFormOpen(true);
    setOptionId(option.id);

    setTitle(resource.title);
    setDescription(resource.description ?? "");

    setText(
      resource.source === "NATIVE"
        ? resource.text
        : "",
    );

    setUrl(
      resource.source === "EXTERNAL"
        ? resource.url
        : "",
    );

    setAssetId(
      resource.source === "FILE"
        ? resource.assetId
        : "",
    );

    setAllowDownload(
      resource.allowDownload,
    );

    setErrors([]);

    if (resource.source === "FILE") {
      void loadAssets();
    }
  }

  function changeResourceType(
    value: string,
  ) {
    const option = resourceOptions.find(
      (item) => item.id === value,
    );

    if (!option) return;

    setOptionId(option.id);
    setAssetId("");
    setAllowDownload(false);
    setErrors([]);

    if (option.source === "FILE") {
      void loadAssets();
    }
  }

  function selectAsset(
    asset: AssetSelectionOption,
  ) {
    setAssetId(asset.id);

    if (!title.trim()) {
      setTitle(
        asset.originalFilename
          .replace(/\.[^.]+$/u, "")
          .slice(0, 200),
      );
    }

    setErrors([]);
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (readOnly) return;

    const base = {
      title,
      description: description || null,
      position: resources.length,
    };

    if (selectedOption.source === "FILE") {
      const asset = assets.find(
        (item) =>
          item.id === assetId &&
          item.resourceType ===
            selectedOption.type,
      );

      if (
        !assetsEnabled ||
        assetsLoading ||
        !asset
      ) {
        setErrors([
          "Select an available managed file.",
        ]);

        return;
      }
    }

    const input =
      selectedOption.source === "NATIVE"
        ? {
            ...base,

            type: "TEXT",
            source: "NATIVE",

            text,
            allowDownload: false,
          }
        : selectedOption.source === "FILE"
          ? {
              ...base,

              type: selectedOption.type,
              source: "FILE",

              assetId,
              allowDownload,
            }
          : {
              ...base,

              type: selectedOption.type,
              source: "EXTERNAL",

              url,
              allowDownload: false,
            };

    const result =
      learningResourceSchema.safeParse(input);

    if (!result.success) {
      setErrors(
        result.error.issues.map(
          (issue) =>
            `${issue.path.join(".")}: ${issue.message}`,
        ),
      );

      return;
    }

    if (editingId) {
      onChange(
        replaceEditorResource(
          resources,
          editingId,
          result.data,
        ),
      );
    } else {
      onChange(
        appendEditorResource(resources, {
          id: crypto.randomUUID(),
          resource: result.data,
        }),
      );
    }

    resetForm();
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Learning resources
          </h3>

          <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
            Add and arrange content in learning order.
          </p>
        </div>

        {!readOnly && !formOpen && (
          <button
            type="button"
            disabled={resources.length >= 50}
            onClick={openNewResource}
            className={buttonClass}
          >
            + Add resource
          </button>
        )}
      </header>

      {resources.length === 0 && (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface/50 p-6 text-center text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
          No learning resources added.
        </div>
      )}

      <ol className="space-y-3">
        {resources.map((entry, index) => (
          <li
            key={entry.id}
            className="space-y-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-medium text-brand-deep-navy dark:text-neutral-100">
                  {index + 1}. {entry.resource.title}
                </p>

                <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">
                  {RESOURCE_TYPE_LABELS[
                    entry.resource.type
                  ]}

                  {" · "}

                  {entry.resource.source}
                </p>

                {entry.resource.source === "FILE" && (
                  <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">
                    {entry.resource.allowDownload
                      ? "Future student download permitted"
                      : "Future student download restricted"}
                  </p>
                )}
              </div>

              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={
                      formOpen || index === 0
                    }
                    aria-label={`Move ${entry.resource.title} up`}
                    onClick={() =>
                      onChange(
                        moveEditorResource(
                          resources,
                          entry.id,
                          -1,
                        ),
                      )
                    }
                    className={buttonClass}
                  >
                    ↑
                  </button>

                  <button
                    type="button"
                    disabled={
                      formOpen ||
                      index === resources.length - 1
                    }
                    aria-label={`Move ${entry.resource.title} down`}
                    onClick={() =>
                      onChange(
                        moveEditorResource(
                          resources,
                          entry.id,
                          1,
                        ),
                      )
                    }
                    className={buttonClass}
                  >
                    ↓
                  </button>

                  <button
                    type="button"
                    disabled={formOpen}
                    onClick={() =>
                      editResource(entry)
                    }
                    className={buttonClass}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={formOpen}
                    className={buttonClass}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Remove "${entry.resource.title}" from this draft?`,
                        )
                      ) {
                        onChange(
                          removeEditorResource(
                            resources,
                            entry.id,
                          ),
                        );
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {entry.resource.description && (
              <p className="break-words text-sm text-brand-muted dark:text-neutral-400">
                {entry.resource.description}
              </p>
            )}
          </li>
        ))}
      </ol>

      {formOpen && !readOnly && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-brand-border bg-brand-surface/40 p-5 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            {editingId
              ? "Edit resource"
              : "New resource"}
          </h4>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
              Resource type
            </span>

            <select
              value={optionId}
              onChange={(event) =>
                changeResourceType(
                  event.target.value,
                )
              }
              className={fieldClass}
            >
              {resourceOptions.map(
                (option) => (
                  <option
                    key={option.id}
                    value={option.id}
                  >
                    {option.label}
                  </option>
                ),
              )}
            </select>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
              Title
            </span>

            <input
              required
              maxLength={200}
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              className={fieldClass}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
              Description
            </span>

            <textarea
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              className={fieldClass}
            />
          </label>

          {selectedOption.source === "NATIVE" && (
            <label className="block space-y-2">
              <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
                Text content
              </span>

              <textarea
                required
                rows={8}
                maxLength={100000}
                value={text}
                onChange={(event) =>
                  setText(event.target.value)
                }
                className={fieldClass}
              />
            </label>
          )}

          {selectedOption.source === "EXTERNAL" && (
            <label className="block space-y-2">
              <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
                External HTTPS URL
              </span>

              <input
                required
                type="url"
                maxLength={2048}
                value={url}
                onChange={(event) =>
                  setUrl(event.target.value)
                }
                placeholder="https://"
                className={fieldClass}
              />
            </label>
          )}

          {selectedOption.source === "FILE" && (
            <div className="space-y-4">
              {assetsLoading ? (
                <p
                  role="status"
                  className="text-sm text-brand-muted dark:text-neutral-400"
                >
                  Loading available files...
                </p>
              ) : assetError ? (
                <p
                  role="alert"
                  className="text-sm text-red-700 dark:text-red-300"
                >
                  {assetError}
                </p>
              ) : assetsEnabled ? (
                <AssetPicker
                  assets={assets}
                  resourceType={selectedOption.type}
                  selectedAssetId={assetId}
                  onSelect={selectAsset}
                />
              ) : (
                <p className="text-sm text-brand-muted dark:text-neutral-400">
                  Managed file selection is not
                  enabled in this environment.
                </p>
              )}

              {assetsEnabled && selectedOption.type === "INTERACTIVE_HTML" && (
                <p className="text-sm text-brand-muted dark:text-neutral-400">
                  Upload a trusted self-contained HTML file in{" "}
                  <a
                    href="/teacher/content/assets"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-deep-navy underline underline-offset-2 hover:text-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
                  >
                    My Stuff (opens in a new tab)
                  </a>
                  , then refresh available files. Applying a resource changes the draft; save the Building Block to persist it.
                </p>
              )}

              <button
                type="button"
                disabled={assetsLoading}
                onClick={() => void loadAssets()}
                className={buttonClass}
              >
                Refresh available files
              </button>

              {assetsEnabled && (
                <label className="flex items-start gap-3 rounded-lg border border-brand-border p-3 text-sm text-brand-text dark:border-neutral-800 dark:text-neutral-200">
                  <input
                    type="checkbox"
                    className="accent-brand-violet"
                    checked={allowDownload}
                    onChange={(event) =>
                      setAllowDownload(
                        event.target.checked,
                      )
                    }
                  />

                  <span>
                    Permit future student downloads

                    <span className="mt-1 block text-xs text-brand-muted dark:text-neutral-400">
                      Student file delivery is
                      deferred to Task 011.
                    </span>
                  </span>
                </label>
              )}
            </div>
          )}

          {errors.length > 0 && (
            <ul
              role="alert"
              className="list-disc space-y-1 pl-5 text-sm text-red-700 dark:text-red-300"
            >
              {errors.map(
                (error, index) => (
                  <li key={index}>
                    {error}
                  </li>
                ),
              )}
            </ul>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={
                selectedOption.source === "FILE" &&
                (
                  assetsLoading ||
                  !assetsEnabled ||
                  !assetId
                )
              }
              className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40"
            >
              Apply resource
            </button>

            <button
              type="button"
              onClick={resetForm}
              className={buttonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
        Managed files are available only in
        explicitly enabled local development.
        Removing a resource does not delete its
        underlying asset.
      </p>
    </section>
  );
}
