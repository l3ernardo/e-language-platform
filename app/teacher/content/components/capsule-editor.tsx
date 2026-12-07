
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  hasEditorChanges,
  toggleEditorPack,
  validateCapsuleEditor,
} from "@/lib/content/capsule-editor";

import type {
  CapsuleEditorState,
  EditorSection,
} from "@/lib/content/capsule-editor";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

import {
  ResourceEditor,
} from "./resource-editor";

import {
  MetadataEditor,
} from "./metadata-editor";

import {
  CapsulePreview,
} from "./capsule-preview";

type ContentPackOption = {
  id: string;
  title: string;
};

const sections: {
  key: EditorSection;
  label: string;
}[] = [
  { key: "overview", label: "Overview" },
  { key: "resources", label: "Resources" },
  { key: "metadata", label: "Metadata" },
  { key: "organization", label: "Organization" },
  { key: "preview", label: "Preview" },
];

const fieldClass =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950";

const buttonClass =
  "rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700";

export function CapsuleEditor({
  initialState,
  contentPacks,
  status,
  versionNumber,
  isNew,
  hasActiveDraft = false,
  existingResourceCount = 0,
}: {
  initialState: CapsuleEditorState;
  contentPacks: readonly ContentPackOption[];
  status: ContentStatus;
  versionNumber: number;
  isNew: boolean;
  hasActiveDraft?: boolean;
  existingResourceCount?: number;
}) {
  const router = useRouter();

  const [state, setState] =
    useState<CapsuleEditorState>(
      () => structuredClone(initialState),
    );

  const [baseline, setBaseline] =
    useState<CapsuleEditorState>(
      () => structuredClone(initialState),
    );

  const [section, setSection] =
    useState<EditorSection>("overview");

  const [workingStatus, setWorkingStatus] =
    useState<ContentStatus>(status);

  const [workingVersion, setWorkingVersion] =
    useState(versionNumber);

  const [newDraftPreview, setNewDraftPreview] =
    useState(false);

  const [errors, setErrors] =
    useState<string[]>([]);

  const [notice, setNotice] = useState("");

  const readOnly =
    workingStatus !== "DRAFT";

  const dirty =
    newDraftPreview ||
    hasEditorChanges(baseline, state);

  useEffect(() => {
    if (!dirty) return;

    function handleBeforeUnload(
      event: BeforeUnloadEvent,
    ) {
      event.preventDefault();
      event.returnValue = "";
    }

    function handleNavigationClick(
      event: MouseEvent,
    ) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const anchor =
        target.closest("a[href]");

      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (
        anchor.href === window.location.href
      ) {
        return;
      }

      if (
        !window.confirm(
          "Leave this page? Temporary draft changes will be lost.",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload,
    );

    document.addEventListener(
      "click",
      handleNavigationClick,
      true,
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload,
      );

      document.removeEventListener(
        "click",
        handleNavigationClick,
        true,
      );
    };
  }, [dirty]);

  function update<
    Key extends keyof CapsuleEditorState,
  >(
    key: Key,
    value: CapsuleEditorState[Key],
  ) {
    if (readOnly) return;

    setState((current) => ({
      ...current,
      [key]: value,
    }));

    setNotice("");
    setErrors([]);
  }

  function validateDraft() {
    const result =
      validateCapsuleEditor(state);

    setErrors(result.errors);

    setNotice(
      result.valid
        ? "Draft validation passed. Changes are temporary and have not been persisted."
        : "",
    );
  }

  function resetDraft() {
    if (
      dirty &&
      !window.confirm(
        "Discard temporary changes?",
      )
    ) {
      return;
    }

    setState(
      structuredClone(initialState),
    );

    setBaseline(
      structuredClone(initialState),
    );

    setWorkingStatus(status);
    setWorkingVersion(versionNumber);
    setNewDraftPreview(false);
    setErrors([]);
    setNotice("");
  }

  function createDraftPreview() {
    if (
      workingStatus !== "PUBLISHED" ||
      hasActiveDraft
    ) {
      return;
    }

    setWorkingStatus("DRAFT");

    setWorkingVersion(
      versionNumber + 1,
    );

    setNewDraftPreview(true);

    setNotice(
      "Temporary new-version preview created. Existing published content remains unchanged.",
    );
  }

  function returnToCatalog() {
    if (
      dirty &&
      !window.confirm(
        "Return to the catalog? Temporary changes will be lost.",
      )
    ) {
      return;
    }

    router.push("/teacher/content");
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={returnToCatalog}
        className="text-sm font-medium text-neutral-600 hover:underline dark:text-neutral-400"
      >
        ← Back to Learning Capsules
      </button>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h2 className="break-words text-2xl font-semibold tracking-tight">
            {isNew
              ? "New Learning Capsule"
              : state.title || "Untitled capsule"}
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Version {workingVersion}
            {" · "}
            {CONTENT_STATUS_LABELS[workingStatus]}
            {dirty ? " · Unsaved changes" : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!readOnly && (
            <>
              <button
                type="button"
                disabled={!dirty}
                onClick={resetDraft}
                className={buttonClass}
              >
                Discard changes
              </button>

              <button
                type="button"
                onClick={validateDraft}
                className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
              >
                Validate draft
              </button>

              <button
                type="button"
                disabled
                className={buttonClass}
              >
                Publish
              </button>
            </>
          )}

          {workingStatus === "PUBLISHED" &&
            !hasActiveDraft && (
              <button
                type="button"
                onClick={createDraftPreview}
                className={buttonClass}
              >
                Create draft preview
              </button>
            )}
        </div>
      </header>

      <aside className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
        <p className="font-medium">
          Development editor
        </p>

        <p>
          Changes are temporary. Saving and publication
          will be enabled after persistence is implemented.
        </p>

        {existingResourceCount > 0 && (
          <p>
            This catalog fixture references
            {" "}{existingResourceCount} resources,
            but their actual payloads are not available.
          </p>
        )}

        {workingStatus === "PUBLISHED" &&
          hasActiveDraft && (
            <p>
              This fixture already has an active draft.
              Opening that draft requires version persistence.
            </p>
          )}
      </aside>

      <nav
        aria-label="Capsule editor sections"
        className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-800"
      >
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={section === item.key}
            onClick={() => setSection(item.key)}
            className={[
              "border-b-2 px-3 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
              section === item.key
                ? "border-neutral-900 dark:border-neutral-100"
                : "border-transparent text-neutral-500",
            ].join(" ")}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
        >
          {notice}
        </p>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          <p className="font-medium">
            Review the following fields:
          </p>

          <ul className="list-disc space-y-1 pl-5">
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div hidden={section !== "overview"}>
          <section className="space-y-4">
            <h3 className="text-lg font-semibold">
              Capsule overview
            </h3>

            <label className="block space-y-2">
              <span className="text-sm font-medium">
                Title
              </span>

              <input
                disabled={readOnly}
                maxLength={200}
                value={state.title}
                onChange={(event) =>
                  update("title", event.target.value)
                }
                className={fieldClass}
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium">
                Description
              </span>

              <textarea
                disabled={readOnly}
                rows={6}
                maxLength={5000}
                value={state.description}
                onChange={(event) =>
                  update(
                    "description",
                    event.target.value,
                  )
                }
                className={fieldClass}
              />
            </label>
          </section>
        </div>

        <div hidden={section !== "resources"}>
          <ResourceEditor
            resources={state.resources}
            readOnly={readOnly}
            onChange={(resources) =>
              update("resources", resources)
            }
          />
        </div>

        <div hidden={section !== "metadata"}>
          <MetadataEditor
            metadata={state.metadata}
            readOnly={readOnly}
            onChange={(metadata) =>
              update("metadata", metadata)
            }
          />
        </div>

        <div hidden={section !== "organization"}>
          <section className="space-y-4">
            <h3 className="text-lg font-semibold">
              Content Pack membership
            </h3>

            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              A Learning Capsule may belong to multiple collections.
            </p>

            {contentPacks.length === 0 && (
              <p className="text-sm text-neutral-500">
                No Content Packs available.
              </p>
            )}

            {contentPacks.map((pack) => (
              <label
                key={pack.id}
                className="flex items-center gap-3 rounded-md border border-neutral-200 p-3 text-sm dark:border-neutral-800"
              >
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={
                    state.contentPackIds.includes(pack.id)
                  }
                  onChange={() =>
                    update(
                      "contentPackIds",
                      toggleEditorPack(
                        state.contentPackIds,
                        pack.id,
                      ),
                    )
                  }
                />

                {pack.title}
              </label>
            ))}
          </section>
        </div>

        <div hidden={section !== "preview"}>
          <CapsulePreview capsule={state} />
        </div>
      </div>
    </div>
  );
}
