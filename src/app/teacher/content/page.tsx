
import { Suspense } from "react";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentLibraryCatalog,
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import {
  ContentDiscover,
} from "./components/content-discover";

async function DiscoverContent() {
  await connection();

  await requireTeacher();

  const [capsules, contentPacks] =
    await Promise.all([
      getContentLibraryCatalog(),
      getContentPackOptions(true),
    ]);

  return (
    <ContentDiscover
      capsules={capsules}
      contentPacks={contentPacks}
    />
  );
}

export default function ContentLibraryPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading Content Library...
        </p>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
