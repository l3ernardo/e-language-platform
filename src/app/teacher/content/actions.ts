
"use server";

import { revalidatePath } from "next/cache";

import {
  createContentPack,
  updateContentPack,
  archiveContentPack,
} from "@/lib/content/content-pack-service";

import {
  createCapsuleDraft,
  saveCapsuleDraft,
  openNewCapsuleVersion,
  publishCapsuleVersion,
  archiveLearningCapsule,
} from "@/lib/content/capsule-service";

function revalidateContentLibrary() {
  revalidatePath("/teacher/content", "layout");
}

export async function createContentPackAction(
  input: unknown,
) {
  const result = await createContentPack(input);

  if (result.success) {
    revalidateContentLibrary();
    return { success: true as const };
  }

  return result;
}

export async function updateContentPackAction(
  input: unknown,
) {
  const result = await updateContentPack(input);

  if (result.success) {
    revalidateContentLibrary();
    return { success: true as const };
  }

  return result;
}

export async function archiveContentPackAction(
  input: unknown,
) {
  const result = await archiveContentPack(input);

  if (result.success) {
    revalidateContentLibrary();
    return { success: true as const };
  }

  return result;
}

export async function createCapsuleDraftAction(
  input: unknown,
) {
  const result = await createCapsuleDraft(input);

  if (result.success) {
    revalidateContentLibrary();
  }

  return result;
}

export async function saveCapsuleDraftAction(
  input: unknown,
) {
  const result = await saveCapsuleDraft(input);

  if (result.success) {
    revalidateContentLibrary();
  }

  return result;
}

export async function openNewCapsuleVersionAction(
  input: unknown,
) {
  const result = await openNewCapsuleVersion(input);

  if (result.success) {
    revalidateContentLibrary();
  }

  return result;
}

export async function publishCapsuleVersionAction(
  input: unknown,
) {
  const result = await publishCapsuleVersion(input);

  if (result.success) {
    revalidateContentLibrary();
  }

  return result;
}

export async function archiveLearningCapsuleAction(
  input: unknown,
) {
  const result = await archiveLearningCapsule(input);

  if (result.success) {
    revalidateContentLibrary();
  }

  return result;
}
