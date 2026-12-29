import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { expirePendingBookingRequestsInTransaction } from "@/lib/booking/booking-expiry";

const now = new Date("2027-02-11T19:00:00.000Z");
function mockTransaction(candidates: { id: string; lessonId: string }[]) {
  const findMany = vi.fn().mockResolvedValue(candidates);
  const updateMany = vi.fn().mockResolvedValue({ count: candidates.length });
  const release = vi.fn().mockResolvedValue({ count: 1 });
  const transaction = { lessonBooking: { findMany, updateMany }, lesson: { updateMany: release } } as unknown as Prisma.TransactionClient;
  return { transaction, findMany, updateMany, release };
}

describe("booking expiration sweep", () => {
  it("expires only pending requests within the cutoff and releases only empty student-created reservations", async () => {
    const { transaction, findMany, updateMany, release } = mockTransaction([{ id: "b1", lessonId: "l1" }, { id: "b2", lessonId: "l1" }]);
    expect(await expirePendingBookingRequestsInTransaction(transaction, "teacher", now)).toEqual({ expired: 2, released: 1 });
    const where = { status: "REQUESTED", lesson: { teacherId: "teacher", status: "PUBLISHED", startsAt: { lte: new Date("2027-02-11T22:00:00.000Z") } } };
    expect(findMany).toHaveBeenCalledWith({ where, select: { id: true, lessonId: true } });
    expect(updateMany).toHaveBeenCalledWith({ where: { ...where, id: { in: ["b1", "b2"] } }, data: { status: "CANCELLED", expiredAt: now, cancelledAt: now } });
    expect(release).toHaveBeenCalledWith({
      where: { id: { in: ["l1"] }, teacherId: "teacher", status: "PUBLISHED", createdFromStudentBooking: true, bookings: { none: { status: { in: ["REQUESTED", "CONFIRMED"] } } } },
      data: { status: "CANCELLED", cancelledAt: now, revision: { increment: 1 } },
    });
  });

  it("does not mutate anything on a repeat sweep with no pending requests", async () => {
    const { transaction, updateMany, release } = mockTransaction([]);
    expect(await expirePendingBookingRequestsInTransaction(transaction, "teacher", now)).toEqual({ expired: 0, released: 0 });
    expect(updateMany).not.toHaveBeenCalled();
    expect(release).not.toHaveBeenCalled();
  });
});
