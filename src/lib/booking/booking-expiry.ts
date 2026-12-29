import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { BOOKING_POLICY } from "./booking-policy";

function dueBy(now: Date) {
  return new Date(now.getTime() + BOOKING_POLICY.current.teacherConfirmationNoticeHours * 60 * 60_000);
}

/** Caller must hold the teacher row lock used by all booking mutations. */
export async function expirePendingBookingRequestsInTransaction(
  transaction: Prisma.TransactionClient,
  teacherId: string,
  now: Date,
) {
  const where = {
    status: "REQUESTED" as const,
    lesson: { teacherId, status: "PUBLISHED" as const, startsAt: { lte: dueBy(now) } },
  };
  const candidates = await transaction.lessonBooking.findMany({
    where,
    select: { id: true, lessonId: true },
  });
  if (!candidates.length) return { expired: 0, released: 0 };

  const expired = await transaction.lessonBooking.updateMany({
    where: { ...where, id: { in: candidates.map(({ id }) => id) } },
    data: { status: "CANCELLED", expiredAt: now, cancelledAt: now },
  });
  const released = await transaction.lesson.updateMany({
    where: {
      id: { in: [...new Set(candidates.map(({ lessonId }) => lessonId))] },
      teacherId,
      status: "PUBLISHED",
      createdFromStudentBooking: true,
      bookings: { none: { status: { in: ["REQUESTED", "CONFIRMED"] } } },
    },
    data: { status: "CANCELLED", cancelledAt: now, revision: { increment: 1 } },
  });
  return { expired: expired.count, released: released.count };
}

export async function expirePendingBookingRequestsForTeacher(teacherId: string) {
  // Avoid taking a teacher lock on routine reads if nothing is due.
  const due = await prisma.lessonBooking.findFirst({
    where: { status: "REQUESTED", lesson: { teacherId, status: "PUBLISHED", startsAt: { lte: dueBy(new Date()) } } },
    select: { id: true },
  });
  if (!due) return { expired: 0, released: 0 };
  return prisma.$transaction(async transaction => {
    await transaction.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${teacherId} FOR UPDATE`;
    return expirePendingBookingRequestsInTransaction(transaction, teacherId, new Date());
  });
}

/** Idempotent one-shot job; run periodically from the deployment scheduler. */
export async function expireAllPendingBookingRequests() {
  const teachers = await prisma.lesson.findMany({
    where: { status: "PUBLISHED", startsAt: { lte: dueBy(new Date()) }, bookings: { some: { status: "REQUESTED" } } },
    distinct: ["teacherId"],
    select: { teacherId: true },
  });
  const total = { expired: 0, released: 0 };
  for (const { teacherId } of teachers) {
    const result = await expirePendingBookingRequestsForTeacher(teacherId);
    total.expired += result.expired;
    total.released += result.released;
  }
  return total;
}
