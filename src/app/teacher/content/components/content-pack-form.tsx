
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
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950";

const buttonClass =
  "rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 dark:border-neutral-700";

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
      className="space-y-5 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
    >
      <h3 className="text-lg font-semibold">
        {pack ? "Learning Sequence details" : "Create Learning Sequence"}
      </h3>

      <label className="block space-y-2">
        <span className="text-sm font-medium">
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
        <span className="text-sm font-medium">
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
        <p className="text-sm text-neutral-500">
          Archived Learning Sequences are read-only.
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending || !dirty}
            className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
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
