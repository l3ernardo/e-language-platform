
import type {
  CapsuleEditorState,
} from "@/lib/content/capsule-editor";

import {
  getDraftPublicationReadiness,
} from "@/lib/content/capsule-editor";

import {
  LEARNING_CYCLE_STAGE_LABELS,
  RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-catalog";

import {
  getAssetDownloadUrl,
} from "@/lib/content/asset-reference-policy";

import {
  externalResourceUrlSchema,
} from "@/lib/validations/content.schema";

export function CapsulePreview({
  capsule,
}: {
  capsule: CapsuleEditorState;
}) {
  const readiness =
    getDraftPublicationReadiness(capsule);

  const containsManagedFiles =
    capsule.resources.some(
      (entry) =>
        entry.resource.source === "FILE",
    );

  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          Learning experience preview
        </p>

        <h3 className="break-words text-2xl font-semibold">
          {capsule.title.trim() || "Untitled capsule"}
        </h3>

        {capsule.description && (
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {capsule.description}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {capsule.metadata.proficiency.map(
            (reference, index) => (
              <span
                key={index}
                className="rounded-md bg-neutral-100 px-2 py-1 text-xs dark:bg-neutral-800"
              >
                {reference.framework} {reference.level}
              </span>
            ),
          )}

          {capsule.metadata.learningCycleStages.map(
            (stage) => (
              <span
                key={stage}
                className="rounded-md bg-neutral-100 px-2 py-1 text-xs dark:bg-neutral-800"
              >
                {LEARNING_CYCLE_STAGE_LABELS[stage]}
              </span>
            ),
          )}

          {capsule.metadata.estimatedDurationMinutes !== null && (
            <span className="rounded-md bg-neutral-100 px-2 py-1 text-xs dark:bg-neutral-800">
              {capsule.metadata.estimatedDurationMinutes} min
            </span>
          )}
        </div>
      </header>

      {capsule.metadata.learningObjectives.some(
        (objective) => objective.trim(),
      ) && (
        <section className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <h4 className="font-semibold">
            Learning objectives
          </h4>

          <ul className="list-disc space-y-2 pl-5 text-sm">
            {capsule.metadata.learningObjectives
              .filter(
                (objective) => objective.trim(),
              )
              .map((objective, index) => (
                <li key={index}>
                  {objective}
                </li>
              ))}
          </ul>
        </section>
      )}

      <ol className="space-y-4">
        {capsule.resources.map(
          ({ id, resource }, index) => {
            const externalUrl =
              resource.source === "EXTERNAL"
                ? externalResourceUrlSchema.safeParse(
                    resource.url,
                  )
                : null;

            return (
              <li
                key={id}
                className="space-y-3 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <p className="text-xs font-medium text-neutral-500">
                  {RESOURCE_TYPE_LABELS[
                    resource.type
                  ]}
                </p>

                <h4 className="break-words font-semibold">
                  {index + 1}. {resource.title}
                </h4>

                {resource.description && (
                  <p className="whitespace-pre-wrap break-words text-sm text-neutral-600 dark:text-neutral-400">
                    {resource.description}
                  </p>
                )}

                {resource.source === "NATIVE" && (
                  <div className="whitespace-pre-wrap break-words text-sm leading-7">
                    {resource.text}
                  </div>
                )}

                {resource.source === "EXTERNAL" &&
                  externalUrl?.success && (
                    <a
                      href={externalUrl.data}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700"
                    >
                      Open external resource ↗
                    </a>
                  )}

                {resource.source === "EXTERNAL" &&
                  !externalUrl?.success && (
                    <p className="text-sm text-red-700 dark:text-red-300">
                      Invalid external resource URL.
                    </p>
                  )}

                {resource.source === "FILE" && (
                  <div className="space-y-3 rounded-md bg-neutral-50 p-4 dark:bg-neutral-950">
                    <p className="text-sm font-medium">
                      Private managed file
                    </p>

                    <p className="text-xs leading-5 text-neutral-500">
                      Available through authenticated
                      development file retrieval.
                      Inline rendering is not enabled.
                    </p>

                    <a
                      href={getAssetDownloadUrl(
                        resource.assetId,
                      )}
                      download
                      className="inline-flex rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700"
                    >
                      Download teacher copy
                    </a>

                    <p className="text-xs text-neutral-500">
                      {resource.allowDownload
                        ? "Future student download permitted."
                        : "Future student download restricted."}
                    </p>
                  </div>
                )}
              </li>
            );
          },
        )}
      </ol>

      {capsule.resources.length === 0 && (
        <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
          Add learning resources to complete this capsule.
        </p>
      )}

      <section className="space-y-2 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
        <h4 className="font-semibold">
          Structural publication checklist
        </h4>

        {readiness.valid ? (
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            Basic structural requirements satisfied.
          </p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-800 dark:text-amber-200">
            {readiness.errors.map(
              (error, index) => (
                <li key={index}>
                  {error}
                </li>
              ),
            )}
          </ul>
        )}

        {containsManagedFiles && (
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Managed files can be published only
            in enabled local development.
            Production publication requires
            additional asset security controls.
          </p>
        )}

        <p className="text-xs text-neutral-500">
          Save your draft before publishing.
          The server performs the final publication checks.
        </p>
      </section>
    </section>
  );
}
