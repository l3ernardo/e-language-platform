
"use client";

import {
  useEffect,
  useState,
  useTransition,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  createContentPackSchema,
} from "@/lib/validations/content.schema";

import {
  createContentPackAction,
  updateContentPackAction,
  archiveContentPackAction,
} from "../actions";

type EditablePack = {
  id: string;
  title: string;
  description: string | null;
  revision: number;
  status: ContentStatus;
};

const fieldClass =
  "w-full rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const buttonClass =
  "rounded-lg border border-brand-border px-4 py-2.5 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

export function ContentPackForm({
  pack,
}: {
  pack?: EditablePack;
}) {
  const router = useRouter();

  const [title, setTitle] =
    useState(pack?.title ?? "");

  const [description, setDescription] =
    useState(pack?.description ?? "");

  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const archived = pack?.status === "ARCHIVED";

  const dirty =
    title !== (pack?.title ?? "") ||
    description !== (pack?.description ?? "");

  useEffect(() => {
    if (!dirty) return;

    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      beforeUnload,
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        beforeUnload,
      );
  }, [dirty]);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (archived || pending) return;

    const parsed =
      createContentPackSchema.safeParse({
        title,
        description: description || null,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues
          .map((issue) => issue.message)
          .join(" "),
      );

      return;
    }

    setError("");

    startTransition(async () => {
      const result = pack
        ? await updateContentPackAction({
            ...parsed.data,
            contentPackId: pack.id,
            revision: pack.revision,
          })
        : await createContentPackAction(
            parsed.data,
          );

      if (!result.success) {
        setError(result.message);
        return;
      }

      if (pack) {
        router.refresh();
      } else {
        router.replace("/teacher/content/packs");
      }
    });
  }

  function handleArchive() {
    if (!pack || archived || pending) return;

    if (
      !window.confirm(
        "Archive this Learning Sequence? Its Building Blocks will remain available.",
      )
    ) {
      return;
    }

    setError("");

    startTransition(async () => {
      const result =
        await archiveContentPackAction({
          contentPackId: pack.id,
          revision: pack.revision,
        });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="space-y-5 rounded-xl border border-brand-border bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
    >
      <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
        {pack ? "Learning Sequence details" : "Create Learning Sequence"}
      </h3>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
          Title
        </span>

        <input
          required
          maxLength={200}
          disabled={pending || archived}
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
          rows={5}
          maxLength={5000}
          disabled={pending || archived}
          value={description}
          onChange={(event) =>
            setDescription(event.target.value)
          }
          className={fieldClass}
        />
      </label>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {archived ? (
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Archived Learning Sequences are read-only.
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending || !dirty}
            className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending
              ? "Working..."
              : pack
                ? "Save changes"
                : "Create Learning Sequence"}
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (
                !dirty ||
                window.confirm("Discard changes?")
              ) {
                router.push("/teacher/content/packs");
              }
            }}
            className={buttonClass}
          >
            Cancel
          </button>

          {pack && (
            <button
              type="button"
              disabled={pending || dirty}
              onClick={handleArchive}
              className={`${buttonClass} text-red-700 dark:text-red-300`}
            >
              Archive Learning Sequence
            </button>
          )}
        </div>
      )}
    </form>
  );
}
