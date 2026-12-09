
import { Suspense } from "react";
import Link from "next/link";

import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentPacksCatalog,
} from "@/lib/content/content-query-service";

import {
  ContentPackCatalog,
} from "../components/content-pack-catalog";

async function ContentPacksContent() {
  await connection();

  await requireTeacher();

  const packs =
    await getContentPacksCatalog();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            Content Packs
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Organize reusable Learning Capsules
            into curated collections.
          </p>
        </div>

        <Link
          href="/teacher/content/packs/new"
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
        >
          + New pack
        </Link>
      </header>

      <ContentPackCatalog packs={packs} />
    </div>
  );
}

export default function ContentPacksPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm">
          Loading Content Packs...
        </p>
      }
    >
      <ContentPacksContent />
    </Suspense>
  );
}
