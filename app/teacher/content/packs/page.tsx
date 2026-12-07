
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
  ContentPackCard,
} from "../components/content-pack-card";

async function ContentPacksContent() {
  await connection();
  await requireTeacher();

  const packs = await getContentPacksCatalog();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            Content Packs
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Organize reusable Learning Capsules into curated collections.
          </p>
        </div>

        <Link
          href="/teacher/content/packs/new"
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
        >
          + New pack
        </Link>
      </header>

      <p className="text-sm text-neutral-500">
        {packs.length}{" "}
        {packs.length === 1 ? "collection" : "collections"}
      </p>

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
        <div className="space-y-2 rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <h3 className="font-semibold">
            No Content Packs yet
          </h3>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Create your first collection to organize teaching content.
          </p>
        </div>
      )}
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
