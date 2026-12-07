
import { Suspense } from "react";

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
  createCapsuleEditorFromCatalog,
} from "@/lib/content/capsule-editor";

import {
  CapsuleEditor,
} from "../../components/capsule-editor";

async function CapsuleDetailsContent({
  params,
}: {
  params: Promise<{
    capsuleId: string;
  }>;
}) {
  await connection();
  await requireTeacher();

  if (
    process.env.NODE_ENV !== "development"
  ) {
    notFound();
  }

  const { capsuleId } = await params;

  const capsule =
    DEVELOPMENT_CAPSULES.find(
      (item) => item.id === capsuleId,
    );

  if (!capsule) {
    notFound();
  }

  return (
    <CapsuleEditor
      key={capsule.id}
      initialState={
        createCapsuleEditorFromCatalog(capsule)
      }
      contentPacks={DEVELOPMENT_CONTENT_PACKS}
      status={capsule.status}
      versionNumber={capsule.versionNumber}
      isNew={false}
      hasActiveDraft={capsule.hasActiveDraft}
      existingResourceCount={capsule.resourceCount}
    />
  );
}

export default function CapsuleDetailsPage({
  params,
}: {
  params: Promise<{
    capsuleId: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm">
          Loading Learning Capsule...
        </p>
      }
    >
      <CapsuleDetailsContent params={params} />
    </Suspense>
  );
}
