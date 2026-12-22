"use client";

import {
  useEffect,
  useState,
  useTransition,
  useRef,
} from "react";

import { useRouter } from "next/navigation";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  hasEditorChanges,
  toggleEditorPack,
} from "@/lib/content/capsule-editor";

import type {
  CapsuleEditorState,
} from "@/lib/content/capsule-editor";

import {
  createCapsuleDraftSchema,
} from "@/lib/validations/content-draft.schema";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

import {
  createCapsuleDraftAction,
  saveCapsuleDraftAction,
  openNewCapsuleVersionAction,
  publishCapsuleVersionAction,
  archiveLearningCapsuleAction,
} from "../actions";

import { ResourceEditor } from "./resource-editor";
import { MetadataEditor } from "./metadata-editor";
import { CapsulePreview } from "./capsule-preview";

import {
  CapsuleVersionHistory,
  type CapsuleVersionHistoryItem,
} from "./capsule-version-history";

type Section =
  | "overview"
  | "resources"
  | "metadata"
  | "organization"
  | "preview"
  | "versions";

type ContentPackOption = {
  id: string;
  title: string;
  status: ContentStatus;
};

type CapsuleIdentity = {
  capsuleId: string;
  capsuleVersionId: string;
  revision: number;
};

const sections: {
  key: Section;
  label: string;
}[] = [
  { key: "overview", label: "Overview" },
  { key: "resources", label: "Resources" },
  { key: "metadata", label: "Metadata" },
  { key: "organization", label: "Organization" },
  { key: "preview", label: "Preview" },
  { key: "versions", label: "Versions" },
];

const fieldClass =
  "w-full rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const buttonClass =
  "rounded-lg border border-brand-border px-4 py-2.5 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

const primaryButtonClass =
  "min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40";

export function CapsuleEditor({
  initialState,
  identity = null,
  contentPacks,
  capsuleStatus,
  versionStatus,
  versionNumber,
  hasActiveDraft = false,
  currentPublishedVersionId = null,
  versions = [],
}: {
  initialState: CapsuleEditorState;
  identity?: CapsuleIdentity | null;
  contentPacks: readonly ContentPackOption[];
  capsuleStatus: ContentStatus;
  versionStatus: ContentStatus;
  versionNumber: number;
  hasActiveDraft?: boolean;
  currentPublishedVersionId?: string | null;
  versions?: CapsuleVersionHistoryItem[];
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

  const [currentIdentity, setCurrentIdentity] =
    useState(identity);

  const [section, setSection] =
    useState<Section>("overview");

  const [errors, setErrors] =
    useState<string[]>([]);

  const [notice, setNotice] = useState("");

  const [pending, startTransition] = useTransition();

  const [resourceEditorKey, setResourceEditorKey] =
    useState(0);

  const resourceEditorRef =
    useRef<HTMLDivElement>(null);

  const [resourceFormDirty, setResourceFormDirty] =
    useState(false);

  const [completedMutation, setCompletedMutation] =
    useState(false);

  const isNew = currentIdentity === null;

  const readOnly =
    capsuleStatus === "ARCHIVED" ||
    versionStatus !== "DRAFT";

  const dirty =
    hasEditorChanges(baseline, state) ||
    resourceFormDirty;

  const busy = pending || completedMutation;

  useEffect(() => {
    if (!dirty && !pending) return;

    function beforeUnload(
      event: BeforeUnloadEvent,
    ) {
      event.preventDefault();
      event.returnValue = "";
    }

    function guardLink(
      event: MouseEvent,
    ) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");

      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        anchor.href === window.location.href
      ) {
        return;
      }

      if (
        pending ||
        !window.confirm(
          "Leave this page? Unsaved changes will be lost.",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener(
      "beforeunload",
      beforeUnload,
    );

    document.addEventListener(
      "click",
      guardLink,
      true,
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        beforeUnload,
      );

      document.removeEventListener(
        "click",
        guardLink,
        true,
      );
    };
  }, [dirty, pending]);

  function update<
    Key extends keyof CapsuleEditorState,
  >(
    key: Key,
    value: CapsuleEditorState[Key],
  ) {
    if (readOnly || busy) return;

    setState((current) => ({
      ...current,
      [key]: value,
    }));

    if (key === "resources") {
      setResourceFormDirty(false);
    }

    setErrors([]);
    setNotice("");
  }

  function resourceFormIsOpen(): boolean {
    return Boolean(
      resourceEditorRef.current?.querySelector("form"),
    );
  }

  function confirmNavigation(): boolean {
    if (busy) return false;

    return (
      (!dirty && !resourceFormIsOpen()) ||
      window.confirm(
        "Discard unsaved changes and continue?",
      )
    );
  }

  function capsuleUrl(
    capsuleId: string,
    versionId?: string,
  ): string {
    const base =
      `/teacher/content/capsules/${encodeURIComponent(capsuleId)}`;

    return versionId
      ? `${base}?versionId=${encodeURIComponent(versionId)}`
      : base;
  }

  function resetDraft() {
    if (busy) return;

    if (
      (dirty || resourceFormIsOpen()) &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    setState(structuredClone(baseline));
    setResourceEditorKey((value) => value + 1);
    setResourceFormDirty(false);
    setErrors([]);
    setNotice("");
  }

  function saveDraft() {
    if (readOnly || busy) return;

    if (resourceFormIsOpen()) {
      setSection("resources");
      setErrors([
        "Apply or cancel the open resource form before saving.",
      ]);
      return;
    }

    const parsed =
      createCapsuleDraftSchema.safeParse({
        title: state.title,
        description: state.description || null,
        contentPackIds: state.contentPackIds,
        metadata: state.metadata,
        resources: state.resources.map(
          (entry) => entry.resource,
        ),
      });

    if (!parsed.success) {
      setErrors(
        parsed.error.issues.map(
          (issue) =>
            `${issue.path.join(".")}: ${issue.message}`,
        ),
      );

      return;
    }

    setErrors([]);
    setNotice("");

    startTransition(async () => {
      const result = currentIdentity
        ? await saveCapsuleDraftAction({
            ...parsed.data,
            ...currentIdentity,
          })
        : await createCapsuleDraftAction(
            parsed.data,
          );

      if (!result.success) {
        setErrors([result.message]);
        return;
      }

      setBaseline(structuredClone(state));
      setResourceFormDirty(false);

      setCurrentIdentity({
        capsuleId: result.data.capsuleId,
        capsuleVersionId:
          result.data.capsuleVersionId,
        revision: result.data.revision,
      });

      setNotice("Draft saved successfully.");

      setCompletedMutation(true);

      router.replace(
        capsuleUrl(
          result.data.capsuleId,
          result.data.capsuleVersionId,
        ),
      );

      router.refresh();
    });
  }

  function publishVersion() {
    if (
      !currentIdentity ||
      readOnly ||
      busy ||
      dirty ||
      resourceFormIsOpen()
    ) {
      return;
    }

    if (
      !window.confirm(
        "Publish this version? Its published content will become read-only.",
      )
    ) {
      return;
    }

    setErrors([]);

    startTransition(async () => {
      const result =
        await publishCapsuleVersionAction(
          currentIdentity,
        );

      if (!result.success) {
        setErrors([result.message]);
        return;
      }

      setCompletedMutation(true);

      router.replace(
        capsuleUrl(
          result.data.capsuleId,
          result.data.capsuleVersionId,
        ),
      );

      router.refresh();
    });
  }

  function openNewVersion() {
    if (
      !currentIdentity ||
      !currentPublishedVersionId ||
      hasActiveDraft ||
      capsuleStatus !== "PUBLISHED" ||
      busy
    ) {
      return;
    }

    setErrors([]);

    startTransition(async () => {
      const result =
        await openNewCapsuleVersionAction({
          capsuleId: currentIdentity.capsuleId,
          sourceVersionId:
            currentPublishedVersionId,
          revision: currentIdentity.revision,
        });

      if (!result.success) {
        setErrors([result.message]);
        return;
      }

      setCompletedMutation(true);

      router.replace(
        capsuleUrl(
          result.data.capsuleId,
          result.data.capsuleVersionId,
        ),
      );

      router.refresh();
    });
  }

  function archiveCapsule() {
    if (
      !currentIdentity ||
      capsuleStatus === "ARCHIVED" ||
      dirty ||
      resourceFormIsOpen() ||
      busy
    ) {
      return;
    }

    if (
      !window.confirm(
        "Archive this Building Block? Published versions will be preserved, but new assignments will not be allowed.",
      )
    ) {
      return;
    }

    setErrors([]);

    startTransition(async () => {
      const result =
        await archiveLearningCapsuleAction({
          capsuleId: currentIdentity.capsuleId,
          revision: currentIdentity.revision,
        });

      if (!result.success) {
        setErrors([result.message]);
        return;
      }

      setCompletedMutation(true);

      router.replace(
        capsuleUrl(result.data.capsuleId),
      );

      router.refresh();
    });
  }

  const activeDraft = versions.find(
    (version) => version.status === "DRAFT",
  );

  return (
    <div className="@container min-w-0 space-y-5" aria-busy={busy}>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (confirmNavigation()) {
            router.push("/teacher/content/capsules");
          }
        }}
        className="text-sm font-medium text-brand-deep-navy underline-offset-4 hover:text-brand-violet hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-300"
      >
        ← Back to Building Blocks
      </button>

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4 rounded-xl border border-brand-border bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="min-w-0 space-y-2">
          <h2 className="break-words text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            {isNew
              ? "New Building Block"
              : state.title || "Untitled Building Block"}
          </h2>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Version {versionNumber}
            {" · "}
            {CONTENT_STATUS_LABELS[versionStatus]}
            {capsuleStatus === "ARCHIVED"
              ? " · Building Block archived"
              : ""}
            {dirty ? " · Unsaved changes" : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!readOnly && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={resetDraft}
                className={buttonClass}
              >
                Discard changes
              </button>

              <button
                type="button"
                disabled={busy || (!dirty && !isNew)}
                onClick={saveDraft}
                className={primaryButtonClass}
              >
                {busy ? "Working..." : "Save draft"}
              </button>

              {!isNew && (
                <button
                  type="button"
                  disabled={
                    busy ||
                    dirty ||
                    state.resources.length === 0
                  }
                  onClick={publishVersion}
                  className={buttonClass}
                >
                  Publish
                </button>
              )}
            </>
          )}

          {readOnly &&
            capsuleStatus === "PUBLISHED" &&
            !hasActiveDraft && (
              <button
                type="button"
                disabled={busy}
                onClick={openNewVersion}
                className={primaryButtonClass}
              >
                Create new draft
              </button>
            )}

          {readOnly &&
            capsuleStatus === "PUBLISHED" &&
            activeDraft &&
            currentIdentity && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  router.push(
                    capsuleUrl(
                      currentIdentity.capsuleId,
                      activeDraft.id,
                    ),
                  )
                }
                className={primaryButtonClass}
              >
                Open active draft
              </button>
            )}

          {!isNew &&
            capsuleStatus !== "ARCHIVED" && (
              <button
                type="button"
                disabled={busy || dirty}
                onClick={archiveCapsule}
                className={`${buttonClass} text-red-700 dark:text-red-300`}
              >
                Archive Building Block
              </button>
            )}
        </div>
      </header>

      {readOnly && (
        <p className="rounded-xl border border-brand-border bg-brand-surface/50 p-4 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
          This version is read-only.
          Published content is preserved in version history.
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
        >
          {notice}
        </p>
      )}

      {errors.length > 0 && (
        <ul
          role="alert"
          className="list-disc space-y-1 rounded-lg border border-red-200 bg-red-50 p-4 pl-8 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      )}

      <nav
        aria-label="Building Block editor sections"
        className="flex flex-wrap gap-1.5 rounded-xl border border-brand-border bg-white p-2 dark:border-neutral-800 dark:bg-neutral-900"
      >
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={busy}
            aria-pressed={section === item.key}
            onClick={() => setSection(item.key)}
            className={[
              "min-h-11 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-50",
              section === item.key
                ? "bg-brand-deep-navy text-white dark:bg-violet-950 dark:text-violet-100"
                : "text-brand-muted hover:bg-[#eeebfa] hover:text-[#5141a5] dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100",
            ].join(" ")}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <fieldset
        disabled={busy}
        className="min-w-0 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
      >
        <div hidden={section !== "overview"}>
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
              Building Block overview
            </h3>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
                Title
              </span>

              <input
                disabled={readOnly || busy}
                maxLength={200}
                value={state.title}
                onChange={(event) =>
                  update("title", event.target.value)
                }
                className={fieldClass}
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
                Description
              </span>

              <textarea
                disabled={readOnly || busy}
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

        <div
          ref={resourceEditorRef}
          hidden={section !== "resources"}
          onInputCapture={(event) => {
            if (
              event.target instanceof Element &&
              event.target.closest("form")
            ) {
              setResourceFormDirty(true);
            }
          }}
          onClickCapture={(event) => {
            if (!(event.target instanceof Element)) {
              return;
            }

            const button = event.target.closest("button");

            if (
              button?.textContent?.trim() === "Cancel"
            ) {
              setResourceFormDirty(false);
            }
          }}
        >
          <ResourceEditor
            key={resourceEditorKey}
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
            <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
              Learning Sequence membership
            </h3>

            <p className="text-sm text-brand-muted dark:text-neutral-400">
              Building Blocks can belong to multiple
              Learning Sequences.
              Membership applies to the Building Block,
              not an individual version.
            </p>

            {contentPacks.length === 0 && (
              <p className="text-sm text-brand-muted dark:text-neutral-400">
                No Learning Sequences available.
              </p>
            )}

            {contentPacks.map((pack) => {
              const selected =
                state.contentPackIds.includes(pack.id);

              const disabled =
                readOnly ||
                (
                  pack.status === "ARCHIVED" &&
                  !selected
                );

              return (
                <label
                  key={pack.id}
                  className="flex items-center gap-3 rounded-lg border border-brand-border p-3 text-sm text-brand-text dark:border-neutral-800 dark:text-neutral-200"
                >
                  <input
                    type="checkbox"
                    className="accent-brand-violet"
                    disabled={disabled}
                    checked={selected}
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

                  {pack.status === "ARCHIVED" && (
                    <span className="text-xs text-brand-muted dark:text-neutral-400">
                      Archived
                    </span>
                  )}
                </label>
              );
            })}
          </section>
        </div>

        <div hidden={section !== "preview"}>
          {section === "preview" && <CapsulePreview capsule={state} />}
        </div>

        <div hidden={section !== "versions"}>
          <CapsuleVersionHistory
            versions={versions}
            selectedVersionId={
              currentIdentity?.capsuleVersionId ?? null
            }
            currentPublishedVersionId={
              currentPublishedVersionId
            }
            disabled={busy}
            onSelect={(versionId) => {
              if (
                currentIdentity &&
                confirmNavigation()
              ) {
                router.push(
                  capsuleUrl(
                    currentIdentity.capsuleId,
                    versionId,
                  ),
                );
              }
            }}
          />
        </div>
      </fieldset>
    </div>
  );
}