
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  createEmptyCapsuleEditor,
} from "@/lib/content/capsule-editor";

import {
  getContentPackOptions,
} from "@/lib/content/content-query-service";

import {
  CapsuleEditor,
} from "../../components/capsule-editor";

type NewCapsuleSearchParams = Promise<{
  packId?: string | string[];
}>;

async function NewCapsuleContent({
  searchParams,
}: {
  searchParams: NewCapsuleSearchParams;
}) {
  await connection();
  await requireTeacher();

  const { packId } = await searchParams;

  const packs = await getContentPackOptions();

  const initialState =
    createEmptyCapsuleEditor();

  if (packId !== undefined) {
    if (
      typeof packId !== "string" ||
      !packs.some((pack) => pack.id === packId)
    ) {
      notFound();
    }

    initialState.contentPackIds = [packId];
  }

  return (
    <CapsuleEditor
      key={packId ?? "new-capsule"}
      initialState={initialState}
      contentPacks={packs}
      capsuleStatus="DRAFT"
      versionStatus="DRAFT"
      versionNumber={1}
    />
  );
}

export default function NewCapsulePage({
  searchParams,
}: {
  searchParams: NewCapsuleSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading capsule editor...
        </p>
      }
    >
      <NewCapsuleContent
        searchParams={searchParams}
      />
    </Suspense>
  );
}
