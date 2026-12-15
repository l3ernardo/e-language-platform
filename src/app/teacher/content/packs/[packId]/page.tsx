import { Suspense } from "react";

import { notFound } from "next/navigation";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentPackDetails,
} from "@/lib/content/content-query-service";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

import {
  summarizePackMembers,
} from "@/lib/content/content-pack-pedagogy";

import {
  ContentPackPedagogy,
} from "../../components/content-pack-pedagogy";

import {
  ContentPackForm,
} from "../../components/content-pack-form";

import {
  ContentCatalog,
} from "../../content-catalog";

async function ContentPackDetails({
  params,
}: {
  params: Promise<{
    packId: string;
  }>;
}) {
  await connection();
  await requireTeacher();

  const { packId } = await params;

  const pack =
    await getContentPackDetails(packId);

  if (!pack) {
    notFound();
  }

  const pedagogy = summarizePackMembers(
    pack.capsules,
  );

  const metrics = [
    {
      label: "Building Blocks",
      value: pedagogy.capsuleCount,
    },
    {
      label: "Published",
      value: pedagogy.publishedCount,
    },
    {
      label: "Drafts",
      value: pedagogy.draftCount,
    },
    {
      label: "Archived",
      value: pedagogy.archivedCount,
    },
    {
      label: "Resource references",
      value: pedagogy.resourceCount,
    },
  ];

  const archived =
    pack.status === "ARCHIVED";

  return (
    <div className="space-y-6">
      <header className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-medium text-neutral-500">
              Learning Sequence
            </p>

            <h2 className="break-words text-2xl font-semibold tracking-tight">
              {pack.title}
            </h2>

            {pack.description && (
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                {pack.description}
              </p>
            )}
          </div>

          <span className="rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-medium dark:bg-neutral-800">
            {CONTENT_STATUS_LABELS[pack.status]}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800 md:grid-cols-3 xl:grid-cols-5">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="min-w-0 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-950"
            >
              <dt className="text-xs text-neutral-500">
                {metric.label}
              </dt>

              <dd className="mt-2 text-2xl font-semibold tabular-nums">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {archived && (
          <p className="rounded-md bg-neutral-100 p-3 text-sm text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            This Learning Sequence is archived.
            Its Building Blocks remain
            available according to their own
            status and permissions.
          </p>
        )}
      </header>

      <ContentPackPedagogy
        summary={pedagogy}
      />

      <details className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <summary className="cursor-pointer rounded-lg p-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
          {archived
            ? "Learning Sequence settings"
            : "Edit Learning Sequence"}
        </summary>

        <div className="p-4 pt-0">
          <ContentPackForm
            key={`${pack.id}-${pack.revision}`}
            pack={pack}
          />
        </div>
      </details>

      <section
        aria-label="Learning Sequence materials"
        className="space-y-4"
      >
        <div className="space-y-1">
          <h3 className="text-lg font-semibold">
            Explore this collection
          </h3>

          <p className="text-sm text-neutral-500">
            Open a Building Block to review
            its learning outcomes, resources
            and available versions.
            Materials are not arranged in a
            prescribed teaching sequence.
          </p>
        </div>

        <ContentCatalog
          key={pack.id}
          capsules={pack.capsules}
          contentPacks={[
            {
              id: pack.id,
              title: pack.title,
            },
          ]}
          initialContentPackId={pack.id}
          showCreateButton={!archived}
        />
      </section>
    </div>
  );
}

export default function ContentPackDetailsPage({
  params,
}: {
  params: Promise<{
    packId: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm">
          Loading Learning Sequence...
        </p>
      }
    >
      <ContentPackDetails params={params} />
    </Suspense>
  );
}