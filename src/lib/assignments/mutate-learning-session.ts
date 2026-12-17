import { z } from "zod";
import { getCurrentUserState } from "@/lib/auth-authorization";
import { isStudentHtmlDevelopmentEnabled } from "./student-html-development";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import { runStudentAssignmentTransaction } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";
import { LEARNING_SESSION_TIMEOUT_MS, isLearningSessionExpired } from "./learning-session-policy";

const inputSchema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("start"), assignmentId: z.string().uuid(), resourceId: z.string().uuid(), sessionId: z.string().uuid() }).strict(),
  z.object({ operation: z.enum(["heartbeat", "end", "complete"]), assignmentId: z.string().uuid(), resourceId: z.string().uuid(), sessionId: z.string().uuid() }).strict(),
]);

export async function mutateLearningSession(input: unknown) {
  const state = await getCurrentUserState();
  if (state.status !== "authenticated" || state.user.role !== "STUDENT" || !isStudentHtmlDevelopmentEnabled()) {
    throw new AssignmentServiceError("FORBIDDEN", "Learning sessions are unavailable.");
  }
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) throw new AssignmentServiceError("INVALID_INPUT", "Invalid session request.");
  const { operation, assignmentId, resourceId, sessionId } = parsed.data;
  return runStudentAssignmentTransaction(state.user.id, async tx => {
    await tx.$queryRaw`SELECT "id" FROM "Student" WHERE "userId" = ${state.user.id} FOR UPDATE`;
    const student = await tx.student.findFirst({ where: { userId: state.user.id, status: "ACTIVE" }, select: { id: true, teacherId: true } });
    if (!student) throw new AssignmentServiceError("FORBIDDEN", "Learning sessions are unavailable.");
    await tx.$queryRaw`SELECT "id" FROM "StudentCapsuleAssignment" WHERE "id" = ${assignmentId} AND "studentId" = ${student.id} FOR UPDATE`;
    const assignment = await tx.studentCapsuleAssignment.findFirst({
      where: { id: assignmentId, studentId: student.id, status: "ACTIVE", startedAt: { not: null } },
      select: { assignedByTeacherId: true, capsuleVersionId: true, capsuleVersion: { select: { status: true, capsule: { select: { ownerType: true, ownerId: true } }, resources: { where: { id: resourceId, type: "INTERACTIVE_HTML", source: "FILE", text: null, url: null, asset: { is: { status: "READY", ownerType: "TEACHER", resourceType: "INTERACTIVE_HTML", contentType: "text/html", storageProvider: "local" } } }, select: { id: true, asset: { select: { ownerId: true } } } } } } },
    });
    if (!assignment || assignment.assignedByTeacherId !== student.teacherId || assignment.capsuleVersion.status !== "PUBLISHED" || assignment.capsuleVersion.capsule.ownerType !== "TEACHER" || assignment.capsuleVersion.capsule.ownerId !== assignment.assignedByTeacherId || assignment.capsuleVersion.resources[0]?.asset?.ownerId !== assignment.assignedByTeacherId) {
      throw new AssignmentServiceError("NOT_FOUND", "Learning session is unavailable.");
    }
    await tx.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${assignment.assignedByTeacherId} FOR SHARE`;
    const teacher = await tx.user.findUnique({ where: { id: assignment.assignedByTeacherId }, select: { role: true, banned: true, banExpires: true } });
    const now = new Date();
    if (!teacher || teacher.role !== "TEACHER" || (teacher.banned && (!teacher.banExpires || teacher.banExpires >= now))) {
      throw new AssignmentServiceError("FORBIDDEN", "Learning sessions are unavailable.");
    }
    const scope = { assignmentId, resourceId, capsuleVersionId: assignment.capsuleVersionId };
    // Expire abandoned sessions lazily; lastSeenAt is the last confirmed contact, not measured study time.
    await tx.$executeRaw`UPDATE "StudentLearningSession" SET "endedAt" = "lastSeenAt", "endReason" = 'EXPIRED' WHERE "assignmentId" = ${assignmentId} AND "resourceId" = ${resourceId} AND "endedAt" IS NULL AND "lastSeenAt" <= ${new Date(now.getTime() - LEARNING_SESSION_TIMEOUT_MS)}`;
    const existing = await tx.studentLearningSession.findFirst({ where: { id: sessionId, ...scope } });
    if (operation === "start") {
      if (existing) return { sessionId, active: existing.endedAt === null };
      await tx.studentLearningSession.create({ data: { id: sessionId, ...scope, startedAt: now, lastSeenAt: now } });
      return { sessionId, active: true };
    }
    if (!existing) throw new AssignmentServiceError("NOT_FOUND", "Learning session is unavailable.");
    if (operation === "complete") {
      // A retry after a successful write is idempotent, even if the session has subsequently ended.
      const retained = await tx.studentResourceCompletion.findUnique({
        where: { assignmentId_resourceId: { assignmentId, resourceId } },
        select: { completedAt: true },
      });
      if (retained) return { sessionId, active: existing.endedAt === null, completed: true };
      if (existing.endedAt || isLearningSessionExpired(existing.lastSeenAt, now)) {
        throw new AssignmentServiceError("INVALID_STATUS", "The learning session has expired. Reopen the activity.");
      }
      const completedAt = new Date(Math.max(now.getTime(), existing.lastSeenAt.getTime()));
      // The student and assignment locks serialize concurrent completion requests.
      await tx.studentResourceCompletion.create({ data: { ...scope, completedAt } });
      await tx.studentLearningSession.update({ where: { id: sessionId }, data: { lastSeenAt: completedAt } });
      return { sessionId, active: true, completed: true };
    }
    if (existing.endedAt || isLearningSessionExpired(existing.lastSeenAt, now)) return { sessionId, active: false };
    const observedAt = new Date(Math.max(now.getTime(), existing.lastSeenAt.getTime()));
    await tx.studentLearningSession.update({ where: { id: sessionId }, data: operation === "end" ? { endedAt: observedAt, endReason: "LEFT" } : { lastSeenAt: observedAt } });
    return { sessionId, active: operation !== "end" };
  });
}
