
import { Suspense } from "react";

import { connection } from "next/server";

import {
  notFound,
} from "next/navigation";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  createEmptyCapsuleEditor,
} from "@/lib/content/capsule-editor";

import {
  DEVELOPMENT_CONTENT_PACKS,
} from "@/lib/content/content-catalog-fixtures";

import {
  CapsuleEditor,
} from "../../components/capsule-editor";

async function NewCapsuleContent() {
  await connection();
  await requireTeacher();

  if (
    process.env.NODE_ENV !== "development"
  ) {
    notFound();
  }

  return (
    <CapsuleEditor
      initialState={createEmptyCapsuleEditor()}
      contentPacks={DEVELOPMENT_CONTENT_PACKS}
      status="DRAFT"
      versionNumber={1}
      isNew={true}
    />
  );
}

export default function NewCapsulePage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm">
          Loading capsule editor...
        </p>
      }
    >
      <NewCapsuleContent />
    </Suspense>
  );
}
