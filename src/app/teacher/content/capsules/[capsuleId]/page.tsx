import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getCapsuleEditorData,
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import {
  CapsuleEditor,
} from "../../components/capsule-editor";

type CapsulePageProps = {
  params: Promise<{
    capsuleId: string;
  }>;

  searchParams: Promise<{
    versionId?: string | string[];
  }>;
};

async function CapsuleDetailsContent({
  params,
  searchParams,
}: CapsulePageProps) {
  await connection();
  await requireTeacher();

  const { capsuleId } = await params;
  const { versionId } = await searchParams;

  if (Array.isArray(versionId)) {
    notFound();
  }

  const [capsule, packs] =
    await Promise.all([
      getCapsuleEditorData(
        capsuleId,
        versionId,
      ),
      getContentPackOptions(true),
    ]);

  if (!capsule) {
    notFound();
  }

  const eligiblePacks = packs.filter(
    (pack) =>
      pack.status !== "ARCHIVED" ||
      capsule.initialState.contentPackIds
        .includes(pack.id),
  );

  return (
    <CapsuleEditor
      key={[
        capsule.capsuleId,
        capsule.capsuleVersionId,
        capsule.revision,
      ].join("-")}
      initialState={capsule.initialState}
      identity={{
        capsuleId: capsule.capsuleId,
        capsuleVersionId:
          capsule.capsuleVersionId,
        revision: capsule.revision,
      }}
      contentPacks={eligiblePacks}
      capsuleStatus={capsule.capsuleStatus}
      versionStatus={capsule.versionStatus}
      versionNumber={capsule.versionNumber}
      hasActiveDraft={capsule.hasActiveDraft}
      currentPublishedVersionId={
        capsule.currentPublishedVersionId
      }
      versions={capsule.versions}
    />
  );
}

export default function CapsuleDetailsPage(
  props: CapsulePageProps,
) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading Building Block...
        </p>
      }
    >
      <CapsuleDetailsContent {...props} />
    </Suspense>
  );
}