
import { Suspense } from "react";

import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  DEVELOPMENT_CAPSULES,
  DEVELOPMENT_CONTENT_PACKS,
} from "@/lib/content/content-catalog-fixtures";

import {
  buildContentPackCatalog,
} from "@/lib/content/content-pack-catalog";

import {
  ContentPackCard,
} from "../components/content-pack-card";

async function ContentPacksContent() {
  await connection();

  await requireTeacher();

  const isDevelopmentPreview =
    process.env.NODE_ENV === "development";

  const packs = buildContentPackCatalog(
    isDevelopmentPreview
      ? DEVELOPMENT_CONTENT_PACKS
      : [],

    isDevelopmentPreview
      ? DEVELOPMENT_CAPSULES
      : [],
  );

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Content Packs
        </h2>

        <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Organize reusable learning capsules
          into curated teaching collections.
        </p>
      </header>

      {isDevelopmentPreview && (
        <aside
          aria-label="Development preview"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          <p className="font-medium">
            Development preview
          </p>

          <p className="mt-1 leading-6">
            These collections contain sample
            learning capsules. Pack creation
            and membership editing will be
            enabled after persistence is
            implemented.
          </p>
        </aside>
      )}

      <section
        aria-labelledby="content-packs-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3
            id="content-packs-heading"
            className="text-base font-semibold"
          >
            Your collections
          </h3>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {packs.length}{" "}
            {packs.length === 1
              ? "content pack"
              : "content packs"}
          </p>
        </div>

        {packs.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {packs.map((pack) => (
              <ContentPackCard
                key={pack.id}
                pack={pack}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <h4 className="font-semibold">
              No Content Packs yet
            </h4>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              Your curated learning collections
              will appear here when pack
              management becomes available.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default function ContentPacksPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="p-6 text-sm text-neutral-500"
        >
          Loading Content Packs...
        </p>
      }
    >
      <ContentPacksContent />
    </Suspense>
  );
}
