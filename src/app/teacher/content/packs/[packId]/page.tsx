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

import type {
  ContentStatus,
} from "@/lib/content/content-types";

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

const statusStyles: Record<ContentStatus, string> = {
  DRAFT:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  PUBLISHED:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  ARCHIVED:
    "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300",
};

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
    <div className="min-w-0 space-y-5">
      <header className="space-y-5 rounded-xl border border-brand-border bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-violet">
              Learning Sequence
            </p>

            <h2 className="break-words text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
              {pack.title}
            </h2>

            {pack.description && (
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-brand-muted dark:text-neutral-400">
                {pack.description}
              </p>
            )}
          </div>

          <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusStyles[pack.status]}`}>
            {CONTENT_STATUS_LABELS[pack.status]}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-3 border-t border-brand-border pt-5 dark:border-neutral-800 @min-[36rem]:grid-cols-3 @min-[62rem]:grid-cols-5">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="min-w-0 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-950"
            >
              <dt className="text-xs text-brand-muted dark:text-neutral-400">
                {metric.label}
              </dt>

              <dd className="mt-2 text-2xl font-semibold tabular-nums text-brand-deep-navy dark:text-neutral-100">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {archived && (
          <p className="rounded-lg border border-brand-border bg-brand-surface p-3 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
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

      <details className="rounded-xl border border-brand-border bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <summary className="cursor-pointer rounded-xl p-5 text-sm font-semibold text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-800">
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
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Explore this collection
          </h3>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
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
        <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading Learning Sequence...
        </p>
      }
    >
      <ContentPackDetails params={params} />
    </Suspense>
  );
}