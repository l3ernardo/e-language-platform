
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  learningResourceSchema,
} from "@/lib/validations/content.schema";

import type {
  LearningResourceInput,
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

type EditableResourceType =
  | "TEXT"
  | "EXTERNAL_VIDEO"
  | "EXTERNAL_ACTIVITY"
  | "PRESENTATION";

const resourceTypes: {
  value: EditableResourceType;
  label: string;
}[] = [
  { value: "TEXT", label: "Native text" },
  { value: "EXTERNAL_VIDEO", label: "External video" },
  { value: "EXTERNAL_ACTIVITY", label: "External activity" },
  { value: "PRESENTATION", label: "External presentation" },
];

const fieldClass =
  "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-950";

const buttonClass =
  "rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:hover:bg-neutral-800";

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

  const [type, setType] =
    useState<EditableResourceType>("TEXT");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");

  const [errors, setErrors] =
    useState<string[]>([]);

  function resetForm() {
    setEditingId(null);
    setFormOpen(false);
    setType("TEXT");
    setTitle("");
    setDescription("");
    setText("");
    setUrl("");
    setErrors([]);
  }

  function openNewResource() {
    resetForm();
    setFormOpen(true);
  }

  function editResource(entry: EditorResource) {
    const resource = entry.resource;

    if (resource.source === "FILE") {
      return;
    }

    setEditingId(entry.id);
    setFormOpen(true);
    setType(resource.type);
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
      allowDownload: false,
    };

    const input =
      type === "TEXT"
        ? {
            ...base,
            type: "TEXT",
            source: "NATIVE",
            text,
          }
        : {
            ...base,
            type,
            source: "EXTERNAL",
            url,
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

    const resource: LearningResourceInput =
      result.data;

    if (editingId) {
      onChange(
        replaceEditorResource(
          resources,
          editingId,
          resource,
        ),
      );
    } else {
      onChange(
        appendEditorResource(resources, {
          id: crypto.randomUUID(),
          resource,
        }),
      );
    }

    resetForm();
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">
            Learning resources
          </h3>

          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Add and arrange content in learning order.
          </p>
        </div>

        {!readOnly && !formOpen && (
          <button
            type="button"
            onClick={openNewResource}
            className={buttonClass}
          >
            + Add resource
          </button>
        )}
      </header>

      {resources.length === 0 && (
        <div className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          No learning resources added.
        </div>
      )}

      <ol className="space-y-3">
        {resources.map((entry, index) => (
          <li
            key={entry.id}
            className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-medium">
                  {index + 1}. {entry.resource.title}
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  {entry.resource.type
                    .replaceAll("_", " ")}
                  {" · "}
                  {entry.resource.source}
                </p>
              </div>

              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={index === 0}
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
                    disabled={
                      entry.resource.source === "FILE"
                    }
                    onClick={() => editResource(entry)}
                    className={buttonClass}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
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

                        if (
                          editingId === entry.id
                        ) {
                          resetForm();
                        }
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {entry.resource.description && (
              <p className="break-words text-sm text-neutral-600 dark:text-neutral-400">
                {entry.resource.description}
              </p>
            )}
          </li>
        ))}
      </ol>

      {formOpen && !readOnly && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <h4 className="font-semibold">
            {editingId
              ? "Edit resource"
              : "New resource"}
          </h4>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Resource type
            </span>

            <select
              value={type}
              onChange={(event) =>
                setType(
                  event.target.value as EditableResourceType,
                )
              }
              className={fieldClass}
            >
              {resourceTypes.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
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
            <span className="text-sm font-medium">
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

          {type === "TEXT" ? (
            <label className="block space-y-2">
              <span className="text-sm font-medium">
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
          ) : (
            <label className="block space-y-2">
              <span className="text-sm font-medium">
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

          {errors.length > 0 && (
            <ul
              role="alert"
              className="list-disc space-y-1 pl-5 text-sm text-red-700 dark:text-red-300"
            >
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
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

      <p className="text-xs leading-5 text-neutral-500">
        Managed file uploads will become available
        after asset persistence and upload security
        integration.
      </p>
    </section>
  );
}
