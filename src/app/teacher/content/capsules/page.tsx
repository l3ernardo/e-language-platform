import { Suspense } from "react";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getContentLibraryCatalog,
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import { ContentCatalog } from "../content-catalog";

async function LearningCapsulesContent() {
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
    />
  );
}

export default function LearningCapsulesPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading Building Blocks...
        </p>
      }
    >
      <LearningCapsulesContent />
    </Suspense>
  );
}