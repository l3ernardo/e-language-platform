import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  transaction: vi.fn(),
  bookingFindFirst: vi.fn(),
  bookingUpdate: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({ requireTeacher: mocks.requireTeacher }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));

import { updateLessonAttendance } from "@/lib/booking/attendance-service";

const tx = { lessonBooking: { findFirst: mocks.bookingFindFirst, update: mocks.bookingUpdate } };
const bookingId = "550e8400-e29b-41d4-a716-446655440001";

describe("lesson attendance service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireTeacher.mockResolvedValue({ id: "teacher-1" });
    mocks.bookingFindFirst.mockResolvedValue({ id: "booking-1" });
    mocks.bookingUpdate.mockResolvedValue({ id: "booking-1" });
    mocks.transaction.mockImplementation((callback: (client: typeof tx) => unknown) => Promise.resolve(callback(tx)));
  });

  it.each(["NOT_RECORDED", "ATTENDED", "MISSED"] as const)("records %s for a completed booking owned by the current teacher", async (status) => {
    const result = await updateLessonAttendance({ bookingId, status });
    expect(result).toEqual({ success: true, status });
    expect(mocks.bookingFindFirst).toHaveBeenCalledWith({
      where: { id: bookingId, status: "CONFIRMED", lesson: { teacherId: "teacher-1", kind: "INDIVIDUAL", endsAt: { lt: expect.any(Date) } } },
      select: { id: true },
    });
    expect(mocks.bookingUpdate).toHaveBeenCalledWith({ where: { id: "booking-1" }, data: { attendanceStatus: status } });
  });

  it("rejects invalid attendance values", async () => {
    const result = await updateLessonAttendance({ bookingId, status: "LATE" });
    expect(result).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.bookingFindFirst).not.toHaveBeenCalled();
  });

  it("does not update bookings outside the teacher's completed individual lessons", async () => {
    mocks.bookingFindFirst.mockResolvedValue(null);
    const result = await updateLessonAttendance({ bookingId, status: "ATTENDED" });
    expect(result).toMatchObject({ success: false, reason: "NOT_FOUND" });
    expect(mocks.bookingUpdate).not.toHaveBeenCalled();
  });
});
