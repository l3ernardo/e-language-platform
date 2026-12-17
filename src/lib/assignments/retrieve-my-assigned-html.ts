import { prisma } from "@/lib/prisma";
import { getCurrentUserState } from "@/lib/auth-authorization";
import { completeResourceSchema } from "@/lib/validations/assignment.schema";
import { readVerifiedManagedAsset } from "@/lib/content/read-verified-managed-asset";
import { ContentServiceError } from "@/lib/content/content-service-errors";
import { PrismaStudentAssignmentQueryRepository } from "@/modules/assignments/infrastructure/persistence/prisma-student-assignment-query-repository";
import { authorizeAssignedHtml } from "@/modules/assignments/application/use-cases/authorize-assigned-html";
import { isStudentHtmlDevelopmentEnabled } from "./student-html-development";

export async function retrieveMyAssignedHtml(input: unknown) {
  const state = await getCurrentUserState();
  if (state.status !== "authenticated" || state.user.role !== "STUDENT" || !isStudentHtmlDevelopmentEnabled()) {
    throw new ContentServiceError("FORBIDDEN", "Student HTML access is not enabled.");
  }
  const parsed = completeResourceSchema.safeParse(input);
  if (!parsed.success) throw new ContentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  const { assignmentId, resourceId } = parsed.data;
  const repository = new PrismaStudentAssignmentQueryRepository();
  const { assetId, teacherId } = await authorizeAssignedHtml(repository, state.user.id, assignmentId, resourceId);
  const asset = await prisma.managedAsset.findFirst({
    where: { id: assetId, ownerType: "TEACHER", ownerId: teacherId, status: "READY", resourceType: "INTERACTIVE_HTML", contentType: "text/html", storageProvider: "local" },
  });
  if (!asset) throw new ContentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  const verified = await readVerifiedManagedAsset(asset);
  // Recheck after filesystem I/O, before releasing bytes.
  const current = await authorizeAssignedHtml(repository, state.user.id, assignmentId, resourceId);
  if (current.assetId !== assetId || current.teacherId !== teacherId) {
    throw new ContentServiceError("NOT_FOUND", "Assigned HTML is unavailable.");
  }
  return verified;
}
