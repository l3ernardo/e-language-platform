import { Suspense } from "react";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentLibraryCatalog,
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import { ContentCatalog } from "./content-catalog";

async function ContentLibraryContent() {
  await connection();
  await requireTeacher();

  const [capsules, packs] = await Promise.all([
    getContentLibraryCatalog(),
    getContentPackOptions(true),
  ]);

  return (
    <ContentCatalog
      capsules={capsules}
      contentPacks={packs}
      isDevelopmentPreview={false}
      includeContentPacks={true}
    />
  );
}

export default function ContentLibraryPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-neutral-500"
        >
          Loading Content Library...
        </p>
      }
    >
      <ContentLibraryContent />
    </Suspense>
  );
}