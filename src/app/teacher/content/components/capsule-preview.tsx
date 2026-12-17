
import type {
  CapsuleEditorState,
} from "@/lib/content/capsule-editor";

import {
  getDraftPublicationReadiness,
} from "@/lib/content/capsule-editor";

import {
  RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-catalog";

import {
  CONTENT_CATEGORY_LABELS,
  PEDAGOGICAL_SOURCE_LABELS,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-taxonomy";

import {
  normalizeMetadataTerms,
} from "@/lib/content/content-metadata";

import {
  getAssetDownloadUrl,
} from "@/lib/content/asset-reference-policy";

import {
  externalResourceUrlSchema,
} from "@/lib/validations/content.schema";

import {
  InteractiveContentPreview,
} from "./interactive-content-preview";
import { StoredHtmlPreview } from "./stored-html-preview";

const tagClass =
  "max-w-full break-words rounded-md bg-neutral-100 px-2 py-1 text-xs dark:bg-neutral-800";

function MetadataGroup({
  label,
  values,
}: {
  label: string;
  values: readonly string[];
}) {
  const normalized =
    normalizeMetadataTerms(values);

  if (normalized.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-neutral-500">
        {label}
      </p>

      <ul className="flex flex-wrap gap-2">
        {normalized.map((value) => (
          <li
            key={value}
            className={tagClass}
          >
            {value}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CapsulePreview({
  capsule,
}: {
  capsule: CapsuleEditorState;
}) {
  const metadata = capsule.metadata;

  const readiness =
    getDraftPublicationReadiness(capsule);

  const containsManagedFiles =
    capsule.resources.some(
      (entry) =>
        entry.resource.source === "FILE",
    );

  const category =
    metadata.category ?? "LEARNING_CAPSULE";

  const categoryLabel =
    CONTENT_CATEGORY_LABELS[category];

  const sourceLabel =
    metadata.pedagogicalSource
      ? PEDAGOGICAL_SOURCE_LABELS[
          metadata.pedagogicalSource
        ]
      : null;

  const outcomes =
    metadata.learningObjectives.filter(
      (outcome) => outcome.trim(),
    );

  const resourceTypes = (
    metadata.pedagogicalResourceTypes ?? []
  ).map(
    (type) =>
      PEDAGOGICAL_RESOURCE_TYPE_LABELS[type],
  );

  return (
    <section className="min-w-0 space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          Building Block preview
        </p>

        <div className="flex flex-wrap gap-2">
          <span className={tagClass}>
            {categoryLabel}
          </span>

          {sourceLabel && (
            <span className={tagClass}>
              {sourceLabel}
            </span>
          )}
        </div>

        <h3 className="break-words text-2xl font-semibold">
          {capsule.title.trim() ||
            "Untitled Building Block"}
        </h3>

        {capsule.description && (
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {capsule.description}
          </p>
        )}
      </header>

      <section className="space-y-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
        <h4 className="font-semibold">
          Pedagogical information
        </h4>

        <div className="grid gap-4 sm:grid-cols-2">
          <MetadataGroup
            label="Level"
            values={metadata.proficiency.map(
              (reference) =>
                `${reference.framework} ${reference.level}`,
            )}
          />

          <MetadataGroup
            label="Skills"
            values={metadata.skills}
          />

          <MetadataGroup
            label="Resource types"
            values={resourceTypes}
          />

          <MetadataGroup
            label="Topics"
            values={metadata.topics}
          />

          <MetadataGroup
            label="Target audiences"
            values={metadata.audiences}
          />

          <MetadataGroup
            label="Keywords"
            values={metadata.keywords}
          />

          {metadata.languageCode && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-neutral-500">
                Language
              </p>

              <p className="text-sm">
                {metadata.languageCode}
              </p>
            </div>
          )}

          {metadata.estimatedDurationMinutes !== null && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-neutral-500">
                Duration
              </p>

              <p className="text-sm">
                {metadata.estimatedDurationMinutes}{" "}
                minutes
              </p>
            </div>
          )}
        </div>
      </section>

      {outcomes.length > 0 && (
        <section className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <h4 className="font-semibold">
            Learning outcomes
          </h4>

          <ul className="list-disc space-y-2 pl-5 text-sm">
            {outcomes.map((outcome, index) => (
              <li
                key={index}
                className="break-words"
              >
                {outcome}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <h4 className="font-semibold">
          Learning resources
        </h4>

        {!capsule.resources.some(({ resource }) => resource.source === "FILE" && resource.type === "INTERACTIVE_HTML") && (
          <InteractiveContentPreview />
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
                    {
                      RESOURCE_TYPE_LABELS[
                        resource.type
                      ]
                    }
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

                  {resource.source === "FILE" && resource.type === "INTERACTIVE_HTML" && (
                    <StoredHtmlPreview key={resource.assetId} assetId={resource.assetId} title={resource.title} />
                  )}

                  {resource.source === "FILE" && resource.type !== "INTERACTIVE_HTML" && (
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
            Add learning resources to complete
            this material.
          </p>
        )}
      </section>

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
          The server performs the final
          publication checks.
        </p>
      </section>
    </section>
  );
}
