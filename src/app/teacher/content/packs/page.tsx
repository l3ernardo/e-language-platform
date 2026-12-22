import { Suspense } from "react";
import Link from "next/link";

import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentLibraryCatalog,
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import {
  buildContentPackCatalog,
} from "@/lib/content/content-pack-catalog";

import {
  ContentPackCatalog,
} from "../components/content-pack-catalog";

async function ContentPacksContent() {
  await connection();
  await requireTeacher();

  const [packOptions, capsules] =
    await Promise.all([
      getContentPackOptions(true),
      getContentLibraryCatalog(),
    ]);

  const definitions = new Map(
    packOptions.map((pack) => [
      pack.id,
      pack,
    ] as const),
  );

  const packs = buildContentPackCatalog(
    packOptions,
    capsules,
  ).map((pack) => {
    const definition =
      definitions.get(pack.id);

    if (!definition) {
      throw new Error(
        "Inconsistent Learning Sequence state.",
      );
    }

    return {
      ...pack,
      status: definition.status,
      revision: definition.revision,
    };
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            Learning Sequences
          </h2>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Discover and organize collections
            of reusable Building Blocks.
          </p>
        </div>

        <Link
          href="/teacher/content/packs/new"
          className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          + New Learning Sequence
        </Link>
      </header>

      <ContentPackCatalog
        packs={packs}
        capsules={capsules}
      />
    </div>
  );
}

export default function ContentPacksPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading Learning Sequences...
        </p>
      }
    >
      <ContentPacksContent />
    </Suspense>
  );
}