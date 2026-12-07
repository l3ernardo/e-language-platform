
import { Suspense } from "react";

import Link from "next/link";

import {
  notFound,
} from "next/navigation";

import {
  connection,
} from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  DEVELOPMENT_CAPSULES,
  DEVELOPMENT_CONTENT_PACKS,
} from "@/lib/content/content-catalog-fixtures";

import {
  buildContentPackCatalog,
  findContentPack,
  getCapsulesForContentPack,
} from "@/lib/content/content-pack-catalog";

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

  /**
   * Development fixtures must not resolve
   * as real persisted records in production.
   */
  if (
    process.env.NODE_ENV !== "development"
  ) {
    notFound();
  }

  const packs = buildContentPackCatalog(
    DEVELOPMENT_CONTENT_PACKS,
    DEVELOPMENT_CAPSULES,
  );

  const pack = findContentPack(
    packs,
    packId,
  );

  if (pack === null) {
    notFound();
  }

  const capsules =
    getCapsulesForContentPack(
      pack.id,
      DEVELOPMENT_CAPSULES,
    );

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/content/packs"
        className="inline-flex min-h-10 items-center rounded-md px-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <span
          aria-hidden="true"
          className="mr-2"
        >
          ←
        </span>

        All Content Packs
      </Link>

      <header className="space-y-3 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Content Pack
        </p>

        <h2 className="break-words text-2xl font-semibold tracking-tight">
          {pack.title}
        </h2>

        {pack.description && (
          <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {pack.description}
          </p>
        )}

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {pack.totalCapsules}{" "}
          {pack.totalCapsules === 1
            ? "learning capsule"
            : "learning capsules"}
          {" · "}
          {pack.publishedCapsules} published
        </p>
      </header>

      <ContentCatalog
        capsules={capsules}
        contentPacks={
          DEVELOPMENT_CONTENT_PACKS.filter(
            (item) =>
              item.id === pack.id,
          )
        }
        isDevelopmentPreview={true}
      />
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
        <p
          role="status"
          className="p-6 text-sm text-neutral-500"
        >
          Loading Content Pack...
        </p>
      }
    >
      <ContentPackDetails
        params={params}
      />
    </Suspense>
  );
}
