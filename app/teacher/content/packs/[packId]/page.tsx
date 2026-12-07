
import { Suspense } from "react";
import Link from "next/link";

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
  ContentPackForm,
} from "../../components/content-pack-form";

import { ContentCatalog } from "../../content-catalog";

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

  const pack = await getContentPackDetails(packId);

  if (!pack) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/content/packs"
        className="text-sm text-neutral-600 hover:underline dark:text-neutral-400"
      >
        ← All Content Packs
      </Link>

      <header className="space-y-2">
        <h2 className="break-words text-2xl font-semibold">
          {pack.title}
        </h2>

        <p className="text-sm text-neutral-500">
          {CONTENT_STATUS_LABELS[pack.status]}
          {" · "}
          {pack.capsules.length} learning capsules
        </p>
      </header>

      <ContentPackForm
        key={`${pack.id}-${pack.revision}`}
        pack={pack}
      />

      <ContentCatalog
        capsules={pack.capsules}
        contentPacks={[
          {
            id: pack.id,
            title: pack.title,
          },
        ]}
        initialContentPackId={pack.id}
        showCreateButton={pack.status !== "ARCHIVED"}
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
        <p role="status" className="text-sm">
          Loading Content Pack...
        </p>
      }
    >
      <ContentPackDetails params={params} />
    </Suspense>
  );
}
